export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";
import { getSession } from "@/lib/backend/auth";
import { jwtVerify } from "jose";
import { JWT_SECRET } from "@/lib/backend/jwt";
import { adjustWarehouseStock } from "@/lib/backend/warehouseService";
import { getBusinessDayBounds } from "@/lib/backend/dateUtils";

async function resolveAuth(request: NextRequest): Promise<{ tenantId: string; waiterName?: string; staffRole?: string } | null> {
    try {
        const session = await getSession();
        if (session?.tenantId) return { tenantId: session.tenantId, staffRole: (session as any).role };
    } catch {}
    const auth = request.headers.get("Authorization");
    if (auth?.startsWith("Bearer ")) {
        try {
            const { payload } = await jwtVerify(auth.slice(7), JWT_SECRET);
            if (payload.tenantId) return {
                tenantId: payload.tenantId as string,
                waiterName: payload.name as string | undefined,
                staffRole: payload.role as string | undefined,
            };
        } catch {}
    }
    return null;
}

// ─── GET /api/eviko/returns ──────────────────────────────────────────────────
// Returns list of all customer sales returns
export async function GET(req: NextRequest) {
    try {
        const auth = await resolveAuth(req);
        if (!auth?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const url = new URL(req.url);
        const tf = url.searchParams.get("timeframe") || "all";
        const fromParam = url.searchParams.get("from");
        const toParam = url.searchParams.get("to");
        const search = url.searchParams.get("search")?.toLowerCase().trim();

        let dateFilter: any = undefined;
        let dayRefreshTime = "00:00";

        try {
            const t = await prisma.tenant.findUnique({ where: { id: auth.tenantId }, select: { settings: true } });
            if (t?.settings) {
                const parsed = JSON.parse(t.settings as string);
                if (parsed.dayRefreshTime) dayRefreshTime = parsed.dayRefreshTime;
            }
        } catch {}

        if (fromParam && toParam) {
            const from = new Date(fromParam); from.setHours(0, 0, 0, 0);
            const to = new Date(toParam); to.setHours(23, 59, 59, 999);
            dateFilter = { gte: from, lte: to };
        } else if (tf && tf !== "all") {
            const base = getBusinessDayBounds(new Date(), dayRefreshTime, true);
            if (tf === "today") dateFilter = { gte: base.start, lte: base.end };
            else if (tf === "week") {
                const startStr = new Date(base.start);
                startStr.setDate(startStr.getDate() - 6);
                dateFilter = { gte: startStr, lte: base.end };
            } else if (tf === "month") {
                const startStr = new Date(base.start);
                startStr.setDate(1);
                dateFilter = { gte: startStr, lte: base.end };
            } else if (tf === "year") {
                const startStr = new Date(base.start);
                startStr.setMonth(0, 1);
                dateFilter = { gte: startStr, lte: base.end };
            }
        }

        const returns = await (prisma as any).salesReturn.findMany({
            where: {
                tenantId: auth.tenantId,
                ...(dateFilter ? { createdAt: dateFilter } : {}),
            },
            include: {
                transaction: {
                    include: {
                        customer: { select: { id: true, name: true, phone: true } },
                    }
                },
                items: true,
            },
            orderBy: { createdAt: "desc" },
            take: 200,
        });

        // Filter by search if provided
        let filtered: any[] = returns;
        if (search) {
            filtered = (returns as any[]).filter((r: any) =>
                (r.returnNumber && r.returnNumber.toLowerCase().includes(search)) ||
                (r.transaction?.id && r.transaction.id.toLowerCase().includes(search)) ||
                (r.transaction?.customer?.name && r.transaction.customer.name.toLowerCase().includes(search)) ||
                (r.staffName && r.staffName.toLowerCase().includes(search)) ||
                r.items.some((i: any) => i.name.toLowerCase().includes(search))
            );
        }

        const totalReturnedSum = (filtered as any[]).reduce((acc: number, r: any) => acc + (r.totalAmount || 0), 0);
        const totalItemsCount = (filtered as any[]).reduce((acc: number, r: any) => acc + (r.items || []).reduce((sum: number, item: any) => sum + item.quantity, 0), 0);

        return NextResponse.json({
            success: true,
            returns: filtered,
            stats: {
                count: filtered.length,
                totalAmount: totalReturnedSum,
                totalItemsCount,
            }
        });
    } catch (e: any) {
        console.error("[GET /api/eviko/returns]", e);
        return NextResponse.json({ error: "Server error", details: e.message }, { status: 500 });
    }
}

// ─── POST /api/eviko/returns ─────────────────────────────────────────────────
// Handles both:
// 1. Full Sales Return (if transactionId provided): checks, inventory, cash, customer debt/balance
// 2. Legacy active cart decrease/cancellation (if no transactionId)
export async function POST(req: NextRequest) {
    try {
        const auth = await resolveAuth(req);
        if (!auth?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = await req.json();

        // ─────────────────────────────────────────────────────────────────────
        // 1. FULL SALES RETURN (Mijozdan tovar qaytarib olish)
        // ─────────────────────────────────────────────────────────────────────
        if (body.transactionId) {
            const {
                transactionId,
                items, // Array<{ productId?: string; name: string; quantity: number; price: number; restock?: boolean }>
                refundMethod = "Naqd pul",
                reason = "Mijoz xohishi",
                notes = "",
                staffName,
            } = body;

            if (!Array.isArray(items) || items.length === 0) {
                return NextResponse.json({ error: "Qaytariladigan mahsulotlar tanlanmadi" }, { status: 400 });
            }

            // Fetch original transaction
            const tx: any = await prisma.transaction.findUnique({
                where: { id: transactionId, tenantId: auth.tenantId },
                include: {
                    items: true,
                    customer: true,
                }
            });

            if (!tx) {
                return NextResponse.json({ error: "Chek (savdo) topilmadi" }, { status: 404 });
            }

            if (tx.status === "refunded") {
                return NextResponse.json({ error: "Ushbu chek allaqachon to'liq qaytarilgan!" }, { status: 400 });
            }

            // Fetch existing returns for this transaction
            const existingReturns: any[] = await (prisma as any).salesReturn.findMany({
                where: { transactionId: tx.id, tenantId: auth.tenantId },
                include: { items: true }
            });

            // Calculate already returned quantities per item name / product
            const alreadyReturnedMap: Record<string, number> = {};
            for (const prevRet of existingReturns) {
                for (const item of (prevRet.items || [])) {
                    const key = item.productId || item.name;
                    alreadyReturnedMap[key] = (alreadyReturnedMap[key] || 0) + item.quantity;
                }
            }

            // Validate requested return items against original purchased items
            let calculatedTotal = 0;
            const validItemsToReturn: Array<{
                productId: string | null;
                name: string;
                quantity: number;
                price: number;
                total: number;
                restock: boolean;
            }> = [];

            for (const reqItem of items) {
                const q = Math.round(Number(reqItem.quantity));
                if (q <= 0) continue;

                // Match with transaction items
                const origItem = (tx.items || []).find(
                    (ti: any) => (reqItem.productId && ti.productId === reqItem.productId) || ti.name.toLowerCase() === reqItem.name.toLowerCase()
                );

                if (!origItem) {
                    return NextResponse.json({ error: `"${reqItem.name}" ushbu chekda topilmadi` }, { status: 400 });
                }

                const key = origItem.productId || origItem.name;
                const prevReturned = alreadyReturnedMap[key] || 0;
                const availableToReturn = origItem.quantity - prevReturned;

                if (q > availableToReturn) {
                    return NextResponse.json({
                        error: `"${origItem.name}" dan ko'pi bilan ${availableToReturn} ta qaytarish mumkin (so'ralgan: ${q})`
                    }, { status: 400 });
                }

                const itemPrice = Number(reqItem.price) || Number(origItem.price);
                const itemTotal = itemPrice * q;
                calculatedTotal += itemTotal;

                validItemsToReturn.push({
                    productId: origItem.productId || reqItem.productId || null,
                    name: origItem.name,
                    quantity: q,
                    price: itemPrice,
                    total: itemTotal,
                    restock: reqItem.restock !== false, // default true
                });
            }

            if (validItemsToReturn.length === 0) {
                return NextResponse.json({ error: "Qaytarish uchun yaroqli mahsulot miqdori topilmadi" }, { status: 400 });
            }

            // Generate Return Number: RET-YYYYMMDD-XXXX
            const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
            const todayReturnsCount = await (prisma as any).salesReturn.count({
                where: {
                    tenantId: auth.tenantId,
                    createdAt: {
                        gte: new Date(new Date().setHours(0, 0, 0, 0)),
                    }
                }
            });
            const returnNumber = `RET-${todayStr}-${String(todayReturnsCount + 1).padStart(3, "0")}`;

            // Create SalesReturn with items in DB
            const salesReturn = await (prisma as any).salesReturn.create({
                data: {
                    tenantId: auth.tenantId,
                    transactionId: tx.id,
                    returnNumber,
                    totalAmount: calculatedTotal,
                    refundMethod,
                    reason,
                    notes: notes || null,
                    staffName: staffName || auth.waiterName || "Kassir",
                    items: {
                        create: validItemsToReturn.map(i => ({
                            productId: i.productId,
                            name: i.name,
                            quantity: i.quantity,
                            price: i.price,
                            total: i.total,
                            restock: i.restock,
                        }))
                    }
                },
                include: { items: true }
            });

            // 1. ZAXIRA / OMBOR HARAKATLARI (Restock)
            for (const rItem of validItemsToReturn) {
                if (rItem.restock && rItem.productId) {
                    try {
                        const product = await prisma.product.findUnique({
                            where: { id: rItem.productId }
                        });

                        if (product) {
                            // Ombor zaxirasiga qaytarish (+)
                            await adjustWarehouseStock({
                                tenantId: auth.tenantId,
                                warehouseName: "Asosiy Ombor",
                                itemId: product.id,
                                itemType: product.type === "xomashyo" ? "xomashyo" : "mahsulot",
                                changeQty: rItem.quantity,
                                unit: product.unit || "dona",
                            });

                            // Rasmiy "Mijozdan qaytaruv" kirim hujjati yaratish
                            await prisma.inventoryReceipt.create({
                                data: {
                                    tenantId: auth.tenantId,
                                    date: new Date(),
                                    supplier: `Mijozdan qaytaruv (${tx.customer?.name || "Kassa"})`,
                                    productId: product.id,
                                    productName: product.name,
                                    quantity: rItem.quantity,
                                    unit: product.unit || "dona",
                                    costPrice: Number(product.costPrice) || 0,
                                    totalCost: rItem.quantity * (Number(product.costPrice) || 0),
                                    warehouse: "Asosiy Ombor",
                                    status: "accepted",
                                    notes: `Mijozdan qaytaruv (${returnNumber}) | Chek: #${tx.id.slice(-6).toUpperCase()}`,
                                    invoiceNo: returnNumber,
                                    currency: "UZS",
                                    itemType: "mahsulot",
                                }
                            });
                        }
                    } catch (stockErr) {
                        console.error("[SalesReturn] Restock error for", rItem.name, stockErr);
                    }
                } else if (!rItem.restock) {
                    // Yaroqsiz (brak) bo'lgani uchun spisanie / zarar sifatida qayd etiladi
                    try {
                        await prisma.inventoryExpenditure.create({
                            data: {
                                tenantId: auth.tenantId,
                                date: new Date(),
                                productId: rItem.productId || null,
                                productName: rItem.name,
                                quantity: rItem.quantity,
                                unit: "dona",
                                reason: "damaged_return",
                                fromWarehouse: "Asosiy Ombor",
                                employee: staffName || auth.waiterName || "Kassir",
                                notes: `Mijozdan yaroqsiz qaytaruv (Brak) [${returnNumber}] - Chek: #${tx.id.slice(-6).toUpperCase()}`,
                                totalCost: rItem.total,
                            }
                        });
                    } catch (writeoffErr) {
                        console.error("[SalesReturn] Damaged return log error:", writeoffErr);
                    }
                }
            }

            // 2. MOLIYA / KASSA HARAKATI (Pulni qaytarish)
            const isDebtDeduction = refundMethod.toLowerCase().includes("qarz") || refundMethod.toLowerCase().includes("nasiya");

            if (!isDebtDeduction && calculatedTotal > 0) {
                // Kassadan chiqim
                await prisma.kassiHarakat.create({
                    data: {
                        tenantId: auth.tenantId,
                        type: "expense",
                        category: "Mijozdan qaytaruv",
                        amount: calculatedTotal,
                        description: `Mijozga pul qaytarildi (${refundMethod}). Chek: #${tx.id.slice(-6).toUpperCase()} | ${returnNumber}`,
                        paymentMethod: refundMethod,
                        date: new Date(),
                        createdBy: staffName || auth.waiterName || "Kassir",
                    }
                });
            } else if (isDebtDeduction && calculatedTotal > 0) {
                // Nasiya kamayishi
                await prisma.kassiHarakat.create({
                    data: {
                        tenantId: auth.tenantId,
                        type: "expense",
                        category: "Qarzdan chegirish (Vozvrat)",
                        amount: calculatedTotal,
                        description: `Mijoz qarzidan chegirildi (Vozvrat: ${returnNumber}). Chek: #${tx.id.slice(-6).toUpperCase()}`,
                        paymentMethod: "Nasiya",
                        date: new Date(),
                        createdBy: staffName || auth.waiterName || "Kassir",
                    }
                });
            }

            // 3. MIJOZ BALANSI VA BONUSLARNI TO'G'IRLASH
            if (tx.customerId) {
                try {
                    const cust = await prisma.customer.findUnique({ where: { id: tx.customerId } });
                    if (cust) {
                        const newTotalPurchases = Math.max(0, (cust.totalPurchases || 0) - calculatedTotal);
                        const bonusDeduct = Math.floor(calculatedTotal * 0.01);
                        const newBonusPoints = Math.max(0, (cust.bonusPoints || 0) - bonusDeduct);

                        await prisma.customer.update({
                            where: { id: cust.id },
                            data: {
                                totalPurchases: newTotalPurchases,
                                bonusPoints: newBonusPoints,
                            }
                        });
                    }
                } catch (custErr) {
                    console.error("[SalesReturn] Customer update error:", custErr);
                }
            }

            // 4. TRANSACTION STATUSINI YANGILASH
            // Jami original miqdor vs jami qaytarilgan miqdor
            const totalOrigQty = (tx.items || []).reduce((s: number, ti: any) => s + (ti.quantity || 0), 0);
            const totalReturnedQtyNow = Object.values(alreadyReturnedMap).reduce((s, q) => s + q, 0)
                + validItemsToReturn.reduce((s, vi) => s + vi.quantity, 0);

            const isFullyRefunded = totalReturnedQtyNow >= totalOrigQty;
            const newStatus = isFullyRefunded ? "refunded" : "partially_refunded";

            const appendNote = ` | [VOZVRAT: ${returnNumber} - ${calculatedTotal.toLocaleString()} UZS (${refundMethod})]`;
            await prisma.transaction.update({
                where: { id: tx.id },
                data: {
                    status: newStatus,
                    notes: tx.notes ? `${tx.notes}${appendNote}` : appendNote.trim(),
                }
            });

            return NextResponse.json({
                success: true,
                message: "Mijozdan qaytaruv muvaffaqiyatli rasmiylashtirildi",
                salesReturn,
                status: newStatus,
                returnNumber,
                refundAmount: calculatedTotal,
            });
        }

        // ─────────────────────────────────────────────────────────────────────
        // 2. LEGACY CART CANCELLATION (Stol savatidan taom bekor qilinganda)
        // ─────────────────────────────────────────────────────────────────────
        const { productId, productName, quantity, unit, employee } = body;

        if (!productName || !quantity || quantity <= 0) {
            return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
        }

        const parsedQty = Math.round(Number(quantity));

        const exp = await prisma.inventoryExpenditure.create({
            data: {
                tenantId: auth.tenantId,
                productId: productId || null,
                productName,
                quantity: parsedQty,
                unit: unit || "ta",
                reason: "order_cancellation", // Aniqroq sabab: savatdan bekor qilingan
                fromWarehouse: "Asosiy Ombor",
                employee: employee || auth.waiterName || "Kassir",
                notes: "Stol buyurtmasidan bekor qilingan (Atmen)",
            }
        });

        return NextResponse.json({ success: true, returnRecord: exp });
    } catch (e: any) {
        console.error("[POST /api/eviko/returns]", e);
        return NextResponse.json({ error: "Server error", details: e.message }, { status: 500 });
    }
}
