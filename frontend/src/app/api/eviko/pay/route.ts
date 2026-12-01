export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/backend/auth";
import { prisma } from "@/lib/backend/db";
import { jwtVerify } from "jose";
import { JWT_SECRET } from "@/lib/backend/jwt";
import { adjustWarehouseStock } from "@/lib/backend/warehouseService";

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

interface CartItem {
    name: string;
    qty: number;
    price: number;
}

const METHOD_MAP: Record<string, string> = {
    cash: "Naqd pul",
    card: "Plastik karta",
    qr:   "QR kod",
};

// To'lov usulini aniqlashtirish yordamchisi
function isDebtPayment(method: string): boolean {
    const m = (method || "").toLowerCase();
    return m.includes("qarz") || m.includes("nasiya") || m.includes("debt");
}

function isCashPayment(method: string): boolean {
    const m = (method || "").toLowerCase();
    return m.includes("naqd") || m === "cash";
}

function isOnlinePayment(method: string): boolean {
    const m = (method || "").toLowerCase();
    return m.includes("click") || m.includes("payme") || m.includes("uzum") || m.includes("qr");
}

function isCardPayment(method: string): boolean {
    const m = (method || "").toLowerCase();
    return m.includes("karta") || m.includes("card") || m.includes("plastik") || m.includes("terminal") || isOnlinePayment(m);
}

// Kassa harakati kategoriyasini aniqlash
function getKassaCategory(method: string, isDebt: boolean): string {
    if (isDebt) return "Qarzga sotuv";
    if (isCashPayment(method)) return "Sotuv tushumi (Naqd)";
    if (isOnlinePayment(method)) return "Sotuv tushumi (Online)";
    if (isCardPayment(method)) return "Sotuv tushumi (Karta)";
    return "Sotuv tushumi";
}

export async function POST(request: NextRequest) {
    try {
        const tenantId = await getAuthTenantId(request);
        if (!tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { tableId, items, paymentMethod, total, waiterName, tableLabel, serviceFee, customerId, extraFeeAmount, payments, isDebt: bodyIsDebt } =
            await request.json();

        if (!items || items.length === 0) {
            return NextResponse.json({ error: "Buyurtma bo'sh" }, { status: 400 });
        }

        // ──────────────────────────────────────────────────────────────────────
        // CONFIRM (pending) — tasdiqlab, stol "band" bo'lsin
        // ──────────────────────────────────────────────────────────────────────
        if (paymentMethod === "pending") {
            if (tableId) {
                const runningTotal = Math.round(total || 0);
                const currentTable = await prisma.smartTable.findUnique({
                    where: { id: tableId, tenantId },
                    select: { amount: true, since: true },
                });
                const prevAmount = Number(currentTable?.amount ?? 0);
                await prisma.smartTable.update({
                    where: { id: tableId, tenantId },
                    data: {
                        status: "occupied",
                        amount: prevAmount + runningTotal,
                        waiter: waiterName || null,
                        since: currentTable?.since || new Date().toISOString(),
                    },
                });
            }
            return NextResponse.json({ success: true, action: "confirmed" });
        }

        // ──────────────────────────────────────────────────────────────────────
        // PAYMENT — to'lov, stol "free" bo'lsin + Transaction yaratilsin
        // ──────────────────────────────────────────────────────────────────────
        const grandTotal = extraFeeAmount !== undefined && extraFeeAmount !== null
            ? Math.round((total || 0) + Number(extraFeeAmount))
            : Math.round((total || 0) * (1 + (serviceFee ?? 0)));

        const isDebt = Boolean(bodyIsDebt)
            || isDebtPayment(paymentMethod)
            || (Array.isArray(payments) && payments.some((p: any) => p.isDebt || isDebtPayment(p.method)));

        // Aralash to'lovda to'lov usuli nomi
        const methodName = payments && payments.length > 0 ? "Aralash" : (METHOD_MAP[paymentMethod] || paymentMethod);

        // Faqat qarzga yopilganda mijoz tanlanishi majburiy
        if (isDebt && !customerId) {
            return NextResponse.json({ error: "Qarzga yopish uchun ro'yxatdan mijoz tanlashingiz shart!" }, { status: 400 });
        }

        // Calculate daily order number
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const lastTx = await prisma.transaction.findFirst({
            where: {
                tenantId,
                createdAt: { gte: startOfDay }
            },
            orderBy: { dailyOrderNumber: 'desc' }
        });
        const nextOrderNumber = (lastTx?.dailyOrderNumber || 0) + 1;

        // 1. Tranzaksiya yaratish — qarz bo'lsa method aniq "qarz" sifatida saqlanadi
        const txMethod = isDebt ? "qarz" : methodName;

        const transaction = await prisma.transaction.create({
            data: {
                tenantId,
                amount: grandTotal,
                method: txMethod,
                status: "completed",
                queueStatus: "PREPARING",
                dailyOrderNumber: nextOrderNumber,
                kassirName: waiterName || null,
                notes: tableLabel ? `EVIKO - ${tableLabel}` : "EVIKO",
                customerId: customerId || null,
            },
        });

        // 1.a Mijoz statistikasini yangilash
        if (customerId) {
            try {
                await prisma.customer.update({
                    where: { id: customerId },
                    data: {
                        totalPurchases: { increment: grandTotal },
                        lastVisit: new Date(),
                        // Qarz bo'lsa bonus berilmaydi — pul kassaga tushmagan
                        bonusPoints: isDebt ? undefined : { increment: Math.floor(grandTotal * 0.01) },
                    },
                });
            } catch {}
        }

        // 1.b Kassa Harakati (Moliya) — qarz bo'lsa kirim YOQ, faqat yozuv
        if (!isDebt) {
            // Haqiqiy pul tushgan — kassa kirimiga yozamiz
            if (payments && payments.length > 0) {
                for (const p of payments) {
                    const pIsDebt = p.isDebt || isDebtPayment(p.method);
                    if (p.amount > 0 && !pIsDebt) {
                        await prisma.kassiHarakat.create({
                            data: {
                                tenantId,
                                type: "income",
                                category: getKassaCategory(p.method, false),
                                amount: p.amount,
                                description: `Sotuv ${tableLabel ? '(Stol: ' + tableLabel + ')' : '(POS Terminal)'}. Check: ${transaction.id.slice(-6)}`,
                                paymentMethod: METHOD_MAP[p.method] || p.method,
                                date: new Date(),
                                createdBy: waiterName || "System",
                            }
                        });
                    } else if (p.amount > 0 && pIsDebt) {
                        // Aralash to'lovda qarz qismi — alohida "Qarzga sotuv" yozuvi
                        await prisma.kassiHarakat.create({
                            data: {
                                tenantId,
                                type: "income",
                                category: "Qarzga sotuv",
                                amount: p.amount,
                                description: `Qarzga sotuv ${tableLabel ? '(Stol: ' + tableLabel + ')' : ''}. Check: ${transaction.id.slice(-6)}. Mijoz: ${customerId || 'noma\'lum'}`,
                                paymentMethod: p.method,
                                date: new Date(),
                                createdBy: waiterName || "System",
                            }
                        });
                    }
                }
            } else {
                await prisma.kassiHarakat.create({
                    data: {
                        tenantId,
                        type: "income",
                        category: getKassaCategory(methodName, false),
                        amount: grandTotal,
                        description: `Sotuv ${tableLabel ? '(Stol: ' + tableLabel + ')' : '(POS Terminal)'}. Check: ${transaction.id.slice(-6)}`,
                        paymentMethod: methodName,
                        date: new Date(),
                        createdBy: waiterName || "System",
                    }
                });
            }
        } else {
            // Qarzga sotuv — kassaga pul tushmagan, faqat qarz yozuvi
            await prisma.kassiHarakat.create({
                data: {
                    tenantId,
                    type: "income",
                    category: "Qarzga sotuv",
                    amount: grandTotal,
                    description: `Qarzga sotuv ${tableLabel ? '(Stol: ' + tableLabel + ')' : '(POS Terminal)'}. Check: ${transaction.id.slice(-6)}. Mijoz: ${customerId}`,
                    paymentMethod: "qarz",
                    date: new Date(),
                    createdBy: waiterName || "System",
                }
            });
        }

        // 2. Create TransactionItems + 🔴 KALKULYATSIYA: Deduct ingredients from stock
        for (const item of items as CartItem[]) {
            const itemTotal = item.price * item.qty;
            await prisma.transactionItem.create({
                data: {
                    transactionId: transaction.id,
                    name: item.name,
                    quantity: item.qty,
                    price: item.price,
                    discount: 0,
                    total: itemTotal,
                },
            });

            // 🔴 KALKULYATSIYA — Find product and its recipes, then deduct stock
            try {
                const product = await prisma.product.findFirst({
                    where: { tenantId, name: item.name }
                });

                if (product) {
                    // Deduct the product's own stock if it's a trackable item (mahsulot)
                    if (product.stock > 0) {
                        try {
                            await adjustWarehouseStock({
                                tenantId,
                                warehouseName: "Asosiy Ombor",
                                itemId: product.id,
                                itemType: "mahsulot",
                                changeQty: -item.qty,
                                unit: product.unit || "dona"
                            });

                            // Log as expenditure
                            await prisma.inventoryExpenditure.create({
                                data: {
                                    tenantId,
                                    date: new Date(),
                                    productId: product.id,
                                    itemType: "mahsulot",
                                    productName: product.name,
                                    quantity: item.qty,
                                    unit: product.unit || "dona",
                                    reason: "sale",
                                    fromWarehouse: "Asosiy Ombor",
                                    employee: waiterName || "POS",
                                    notes: `Sotuv (${tableLabel || "Kassa"}): ${transaction.id.slice(-6)}`,
                                    totalCost: item.qty * (Number(product.costPrice) || 0)
                                },
                            });
                        } catch (prodErr) {
                            console.error("[POS] Product stock deduct error:", prodErr);
                        }
                    }

                    // 🟢 QOZONLI TAOM vs ODDIY RETSEPT KALKULYATSIYASI
                    const isBatch = product.sku === "batch_cooked";
                    if (isBatch) {
                        // 🍲 Qozonli taom: Xomashyo pishirish vaqtida (Ishlab chiqarish aktida) yechib bo'lingan!
                        // Kassada faqat qozondagi porsiya qoldig'i kamaytiriladi, xomashyo qayta yechilmaydi.
                        try {
                            const batchSettings = await prisma.platformSettings.findUnique({
                                where: { key: `qozon_batches_${tenantId}` }
                            });
                            if (batchSettings?.value) {
                                const batches = JSON.parse(batchSettings.value);
                                const activeBatch = batches.find((b: any) => b.dishId === product.id && b.status === "active" && b.portionsRemaining > 0);
                                if (activeBatch) {
                                    activeBatch.portionsSold = (activeBatch.portionsSold || 0) + item.qty;
                                    activeBatch.portionsRemaining = Math.max(0, activeBatch.portionsRemaining - item.qty);
                                    await prisma.platformSettings.update({
                                        where: { key: `qozon_batches_${tenantId}` },
                                        data: { value: JSON.stringify(batches) }
                                    });
                                }
                            }
                        } catch (batchErr) {
                            console.error("[Qozon] Batch stock deduction error:", batchErr);
                        }
                    } else {
                        // 🍳 Buyurtmaga asosan tayyorlanadigan taom: Har bir chekda Brutto bo'yicha xomashyo yechiladi
                        const autoCalc = Number(product.autoCalculate) !== 0;
                        if (autoCalc && product.recipes) {
                            let parsedRecipes: { xomashyoId: string; amount?: number; brutto?: number }[] = [];
                            try { parsedRecipes = JSON.parse(product.recipes); } catch {}

                            for (const recipe of parsedRecipes) {
                                const rawAmount = recipe.brutto ?? recipe.amount ?? 0;
                                if (!recipe.xomashyoId || !rawAmount) continue;
                                const totalDeduct = rawAmount * item.qty;
                                try {
                                    // Mavjud zaxirani tekshirish
                                    const ing = await prisma.ubtIngredient.findFirst({
                                        where: { id: recipe.xomashyoId, tenantId }
                                    });
                                    if (ing) {
                                        await adjustWarehouseStock({
                                            tenantId,
                                            warehouseName: "Oshxona Ombori",
                                            itemId: ing.id,
                                            itemType: ing.type || "xomashyo",
                                            changeQty: -totalDeduct,
                                            unit: ing.unit || "kg"
                                        });

                                        // Xomashyo ishlatilganligi haqida hisobot (Chiqim)
                                        await prisma.inventoryExpenditure.create({
                                            data: {
                                                tenantId,
                                                date: new Date(),
                                                productId: null,
                                                ingredientId: ing.id,
                                                itemType: ing.type || "xomashyo",
                                                productName: ing.name,
                                                quantity: Math.round(totalDeduct * 1000) / 1000,
                                                unit: ing.unit || "kg",
                                                reason: "sale",
                                                fromWarehouse: "Oshxona Ombori",
                                                employee: waiterName || "POS",
                                                notes: `Retsept (Brutto): ${product.name} (Sotuv: ${transaction.id.slice(-6)})`,
                                                totalCost: Math.round(totalDeduct * (Number(ing.price) || 0))
                                            },
                                        });
                                    }
                                } catch (ingErr) {
                                    console.error("[Retsept] Ingredient stock deduction error:", ingErr);
                                }
                            }
                        }
                    }
                }
            } catch (ingredientErr) {
                // Don't fail the payment if ingredient deduction fails
                console.error("[Kalkulyatsiya] Ingredient deduction error:", ingredientErr);
            }
        }

        // 3. Mark KDS orders as served
        if (tableId) {
            // Table order: mark ALL KDS orders for this table as served
            await prisma.kDSOrder.updateMany({
                where: { tenantId, tableId, status: { not: "served" } },
                data: { status: "served", completedAt: new Date() },
            });
        } else {
            // Kassa (cashier) mode: no tableId — clean up any stale cart orders
            // that contain the items being paid for, to prevent product-edit blocks
            const itemNames = new Set((items as CartItem[]).map(i => i.name));
            const staleCarts = await prisma.kDSOrder.findMany({
                where: { tenantId, status: "pending", priority: "cart" },
                select: { id: true, description: true },
            });
            const staleIds: string[] = [];
            for (const cart of staleCarts) {
                try {
                    const parsed: any[] = JSON.parse(cart.description);
                    const hasItem = parsed.some((ci: any) =>
                        itemNames.has(ci.item?.name ?? ci.name ?? "")
                    );
                    if (hasItem) staleIds.push(cart.id);
                } catch {}
            }
            if (staleIds.length > 0) {
                await prisma.kDSOrder.updateMany({
                    where: { id: { in: staleIds } },
                    data: { status: "served", completedAt: new Date() },
                });
            }
        }

        // 4. Free the table
        if (tableId) {
            await prisma.smartTable.update({
                where: { id: tableId, tenantId },
                data: { status: "free", amount: 0, order: null, since: null, waiter: null },
            });
        }

        return NextResponse.json({
            success: true,
            transactionId: transaction.id,
            amount: grandTotal,
        });
    } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        console.error("[pay]", msg);
        return NextResponse.json({ error: "To'lov amalga oshirishda xatolik yuz berdi" }, { status: 500 });
    }
}
