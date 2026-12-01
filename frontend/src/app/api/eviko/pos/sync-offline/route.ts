export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/backend/auth";
import { prisma } from "@/lib/backend/db";
import { jwtVerify } from "jose";
import { JWT_SECRET } from "@/lib/backend/jwt";

async function getAuthTenantId(request: NextRequest): Promise<string | null> {
    try {
        const session = await getSession();
        if (session?.tenantId) return session.tenantId;
    } catch {}
    const authHeader = request.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
        const token = authHeader.slice(7);
        try {
            const { payload } = await jwtVerify(token, JWT_SECRET);
            if (payload.tenantId) return payload.tenantId as string;
        } catch {}
    }
    return null;
}

const METHOD_MAP: Record<string, string> = {
    cash: "Naqd pul",
    card: "Plastik karta",
    qr:   "QR kod",
    mixed: "Aralash",
};

export async function POST(request: NextRequest) {
    try {
        const tenantId = await getAuthTenantId(request);
        if (!tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await request.json();
        const orders = body?.orders;

        if (!Array.isArray(orders) || orders.length === 0) {
            return NextResponse.json({ ok: true, syncedOrderIds: [], message: "Hech qanday zakaz yuborilmadi" });
        }

        const syncedOrderIds: string[] = [];

        // Kunlik buyurtma raqamini aniqlash
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        let currentMaxOrder = (await prisma.transaction.findFirst({
            where: { tenantId, createdAt: { gte: startOfDay } },
            orderBy: { dailyOrderNumber: 'desc' },
            select: { dailyOrderNumber: true }
        }))?.dailyOrderNumber || 0;

        // Default mijozni olish (agar customerId berilmagan bo'lsa)
        let defaultCustomer = await prisma.customer.findFirst({
            where: { tenantId },
            orderBy: { createdAt: 'asc' },
            select: { id: true }
        });

        for (const order of orders) {
            if (!order || !order.id) continue;

            const offlineId = String(order.id);

            // 1. Idempotentlik tekshiruvi: ushbu offlineId bilan transaction avval kiritilganmi?
            const existingTx = await prisma.transaction.findFirst({
                where: {
                    tenantId,
                    notes: { contains: offlineId }
                },
                select: { id: true }
            });

            if (existingTx) {
                syncedOrderIds.push(offlineId);
                continue;
            }

            const items = Array.isArray(order.items) ? order.items : [];
            if (items.length === 0) {
                syncedOrderIds.push(offlineId);
                continue;
            }

            const rawTotal = Number(order.total || 0);
            const extraFee = Number(order.extraFeeAmount || 0);
            const serviceFeeRate = Number(order.serviceFee || 0);
            const grandTotal = extraFee > 0
                ? Math.round(rawTotal + extraFee)
                : Math.round(rawTotal * (1 + serviceFeeRate));

            const paymentMethod = order.paymentMethod || "cash";
            const methodName = order.payments && order.payments.length > 0
                ? "Aralash"
                : (METHOD_MAP[paymentMethod] || paymentMethod);

            const customerId = order.customerId || defaultCustomer?.id || null;
            const tableLabel = order.tableName || (order.tableId ? `Stol #${order.tableId}` : null);
            const waiterName = order.waiterName || "Offline Kassir";

            currentMaxOrder += 1;
            const txDate = order.createdAt ? new Date(order.createdAt) : new Date();

            // 2. Tranzaksiya yaratish
            const noteContent = `[OFFLINE:${offlineId}] ${tableLabel ? 'Stol: ' + tableLabel : 'POS Savdo'}`;

            const transaction = await prisma.transaction.create({
                data: {
                    tenantId,
                    amount: grandTotal,
                    method: methodName,
                    status: "completed",
                    queueStatus: "PREPARING",
                    dailyOrderNumber: currentMaxOrder,
                    kassirName: waiterName,
                    notes: noteContent,
                    customerId: customerId,
                    createdAt: txDate,
                }
            });

            // 3. Mijoz balansini yangilash
            if (customerId) {
                try {
                    await prisma.customer.update({
                        where: { id: customerId },
                        data: {
                            totalPurchases: { increment: grandTotal },
                            lastVisit: txDate,
                            bonusPoints: { increment: Math.floor(grandTotal * 0.01) }
                        }
                    });
                } catch (e) {
                    console.warn("[sync-offline] Customer update xatosi:", e);
                }
            }

            // 4. Kassa Harakati (Moliya)
            try {
                if (order.payments && order.payments.length > 0) {
                    for (const p of order.payments) {
                        if (p.amount > 0) {
                            await prisma.kassiHarakat.create({
                                data: {
                                    tenantId,
                                    type: "income",
                                    category: "Sotuv tushumi (Offline)",
                                    amount: p.amount,
                                    description: `Offline Sotuv ${tableLabel ? '(' + tableLabel + ')' : ''}. Check: ${transaction.id.slice(-6)}`,
                                    paymentMethod: METHOD_MAP[p.method] || p.method,
                                    date: txDate,
                                    createdBy: waiterName,
                                }
                            });
                        }
                    }
                } else {
                    await prisma.kassiHarakat.create({
                        data: {
                            tenantId,
                            type: "income",
                            category: "Sotuv tushumi (Offline)",
                            amount: grandTotal,
                            description: `Offline Sotuv ${tableLabel ? '(' + tableLabel + ')' : ''}. Check: ${transaction.id.slice(-6)}`,
                            paymentMethod: methodName,
                            date: txDate,
                            createdBy: waiterName,
                        }
                    });
                }
            } catch (e) {
                console.warn("[sync-offline] KassiHarakat create xatosi:", e);
            }

            // 5. TransactionItems va Ombor kamayishi
            for (const item of items) {
                const itemPrice = Number(item.price || 0);
                const itemQty = Number(item.qty || 1);
                const itemTotal = itemPrice * itemQty;

                try {
                    await prisma.transactionItem.create({
                        data: {
                            transactionId: transaction.id,
                            name: item.name || "Mahsulot",
                            quantity: itemQty,
                            price: itemPrice,
                            discount: 0,
                            total: itemTotal,
                        }
                    });

                    // Ombor qoldig'ini kamaytirish
                    const product = await prisma.product.findFirst({
                        where: { tenantId, name: item.name },
                        select: { id: true, stock: true, unit: true, name: true }
                    });

                    if (product && product.stock > 0) {
                        const newStock = Math.max(0, product.stock - itemQty);
                        await prisma.product.update({
                            where: { id: product.id },
                            data: { stock: newStock }
                        });

                        await prisma.inventoryExpenditure.create({
                            data: {
                                tenantId,
                                date: txDate,
                                productId: product.id,
                                productName: product.name,
                                quantity: itemQty,
                                unit: product.unit || "dona",
                                reason: "sale",
                                fromWarehouse: "Asosiy Ombor",
                                employee: waiterName,
                                notes: `Offline Sotuv (${tableLabel || "Kassa"}): ${transaction.id.slice(-6)}`,
                            }
                        });
                    }
                } catch (e) {
                    console.warn("[sync-offline] Item/Ombor xatosi:", e);
                }
            }

            // 6. Agar stol band qilingan bo'lsa, stol holatini bo'shatish
            if (order.tableId) {
                try {
                    await prisma.smartTable.update({
                        where: { id: order.tableId, tenantId },
                        data: {
                            status: "free",
                            amount: 0,
                            waiter: null,
                            since: null,
                        }
                    });
                } catch {
                    // Stol topilmasa e'tiborsiz qoldiriladi
                }
            }

            syncedOrderIds.push(offlineId);
        }

        return NextResponse.json({
            ok: true,
            syncedOrderIds,
            totalProcessed: syncedOrderIds.length,
        });

    } catch (error: any) {
        console.error("[sync-offline API xatosi]:", error);
        return NextResponse.json({ error: error?.message || "Server xatosi" }, { status: 500 });
    }
}
