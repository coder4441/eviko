export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";
import { getSession } from "@/lib/backend/auth";
import { jwtVerify } from "jose";
import { JWT_SECRET } from "@/lib/backend/jwt";
import { adjustWarehouseStock } from "@/lib/backend/warehouseService";

async function getAuthTenantId(request: NextRequest): Promise<string | null> {
    try {
        const cookieSession = await getSession();
        if (cookieSession?.tenantId) return cookieSession.tenantId;
    } catch {}

    const authHeader = request.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
        try {
            const { payload } = await jwtVerify(authHeader.slice(7), JWT_SECRET);
            if (payload.tenantId) return payload.tenantId as string;
        } catch {}
    }
    return null;
}

export async function GET(request: NextRequest) {
    try {
        const tenantId = await getAuthTenantId(request);
        if (!tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // 1. Fetch all products (batch-cooked or having recipes)
        const products = await prisma.product.findMany({
            where: { tenantId },
            select: {
                id: true,
                name: true,
                category: true,
                sellingPrice: true,
                costPrice: true,
                stock: true,
                unit: true,
                image: true,
                sku: true,
                recipes: true,
                inStock: true
            },
            orderBy: { name: 'asc' }
        });

        const batchDishes = products.filter(p => p.sku === "batch_cooked" || Boolean(p.recipes));

        // 2. Fetch raw ingredients
        const ingredients = await prisma.ubtIngredient.findMany({
            where: { tenantId },
            select: { id: true, name: true, unit: true, stock: true, price: true, type: true },
            orderBy: { name: 'asc' }
        });

        // 3. Fetch batches from PlatformSettings
        let batches: any[] = [];
        try {
            const setting = await prisma.platformSettings.findUnique({
                where: { key: `qozon_batches_${tenantId}` }
            });
            if (setting?.value) {
                batches = JSON.parse(setting.value);
            }
        } catch (e) {
            batches = [];
        }

        // 4. Calculate stats
        const activeBatches = batches.filter(b => b.status === "active");
        const closedBatches = batches.filter(b => b.status === "closed");

        const todayStr = new Date().toISOString().slice(0, 10);
        const todayBatches = batches.filter(b => b.cookedAt && b.cookedAt.slice(0, 10) === todayStr);

        const stats = {
            activePotsCount: activeBatches.length,
            totalPortionsRemaining: activeBatches.reduce((sum, b) => sum + (b.portionsRemaining || 0), 0),
            todayCookedPortions: todayBatches.reduce((sum, b) => sum + (b.portionsCooked || 0), 0),
            todaySoldPortions: todayBatches.reduce((sum, b) => sum + (b.portionsSold || 0), 0),
            todayCookedCost: todayBatches.reduce((sum, b) => sum + (b.totalCost || 0), 0)
        };

        return NextResponse.json({
            dishes: batchDishes,
            allProducts: products,
            ingredients,
            batches,
            stats
        });
    } catch (error: any) {
        console.error("Ishlab chiqarish GET error:", error);
        return NextResponse.json({ error: String(error) }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const tenantId = await getAuthTenantId(request);
        if (!tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await request.json();
        const { action } = body;

        // Fetch current batches
        let batches: any[] = [];
        try {
            const setting = await prisma.platformSettings.findUnique({
                where: { key: `qozon_batches_${tenantId}` }
            });
            if (setting?.value) batches = JSON.parse(setting.value);
        } catch {}

        // ── 1. CREATE BATCH (Pishirish Akty) ─────────────────────────────────
        if (action === "create_batch") {
            const { dishId, portions, chefName, warehouse, notes, customIngredients } = body;
            const portionCount = Number(portions);
            if (!dishId || portionCount <= 0) {
                return NextResponse.json({ error: "Taom va porsiya miqdori kiritilishi shart" }, { status: 400 });
            }

            const dish = await prisma.product.findUnique({
                where: { id: dishId, tenantId }
            });
            if (!dish) {
                return NextResponse.json({ error: "Taom topilmadi" }, { status: 404 });
            }

            // Parse recipes
            let parsedRecipes: any[] = [];
            try {
                if (dish.recipes) parsedRecipes = JSON.parse(dish.recipes);
            } catch {}

            // Map custom ingredient amounts if provided by chef
            const customMap = new Map<string, number>();
            if (Array.isArray(customIngredients)) {
                for (const ci of customIngredients) {
                    if (ci?.id && Number(ci.actualBrutto) > 0) {
                        customMap.set(ci.id, Number(ci.actualBrutto));
                    }
                }
            }

            const ingredientsUsed: any[] = [];
            let totalBatchCost = 0;

            // Deduct ingredients / polfabrikat based on custom actual brutto OR standard brutto * portionCount
            for (const r of parsedRecipes) {
                const rawWeight = r.brutto ?? r.amount ?? 0;
                if (!r.xomashyoId) continue;

                const neededBrutto = customMap.has(r.xomashyoId)
                    ? (customMap.get(r.xomashyoId) || 0)
                    : (rawWeight * portionCount);

                if (neededBrutto <= 0) continue;

                const ing = await prisma.ubtIngredient.findFirst({
                    where: { id: r.xomashyoId, tenantId }
                });

                if (ing) {
                    const ingCost = Math.round(neededBrutto * (ing.price || 0));
                    totalBatchCost += ingCost;

                    ingredientsUsed.push({
                        id: ing.id,
                        name: ing.name,
                        unit: ing.unit,
                        type: ing.type || (r as any).ingredientType || "xomashyo",
                        bruttoPerPortion: rawWeight,
                        lossPercent: r.lossPercent || 0,
                        nettoPerPortion: r.netto || (rawWeight * (1 - (r.lossPercent || 0) / 100)),
                        totalBrutto: Math.round(neededBrutto * 1000) / 1000,
                        unitPrice: ing.price,
                        cost: ingCost
                    });

                    // Deduct from warehouse stock using adjustWarehouseStock
                    try {
                        await adjustWarehouseStock({
                            tenantId,
                            warehouseName: warehouse || "Asosiy Ombor",
                            itemId: ing.id,
                            itemType: ing.type || (r as any).ingredientType || "xomashyo",
                            changeQty: -neededBrutto,
                            unit: ing.unit || "kg"
                        });
                    } catch (adjErr) {
                        console.error("[IshlabChiqarish] adjustWarehouseStock error:", adjErr);
                    }

                    // Record warehouse expenditure
                    const isPolfabrikat = ing.type === "polfabrikat" || (r as any).ingredientType === "polfabrikat";
                    await prisma.inventoryExpenditure.create({
                        data: {
                            tenantId,
                            date: new Date(),
                            productId: null,
                            ingredientId: ing.id,
                            itemType: isPolfabrikat ? "polfabrikat" : "xomashyo",
                            productName: ing.name,
                            quantity: Math.round(neededBrutto * 1000) / 1000,
                            unit: ing.unit || "kg",
                            reason: "ishlab_chiqarish",
                            fromWarehouse: warehouse || "Asosiy Ombor",
                            employee: chefName || "Oshpaz",
                            notes: `Pishirish akty: ${dish.name} (${portionCount} porsiya). ${isPolfabrikat ? '[Polfabrikat]' : '[Xomashyo]'}: ${ing.name} (${Math.round(neededBrutto * 1000) / 1000} ${ing.unit})`,
                            totalCost: ingCost
                        }
                    });
                }
            }

            // If dish costPrice exists and is higher, calculate from dish costPrice
            if (totalBatchCost === 0 && dish.costPrice) {
                totalBatchCost = dish.costPrice * portionCount;
            }
            const costPerPortion = portionCount > 0 ? Math.round(totalBatchCost / portionCount) : (dish.costPrice || 0);

            // Increment dish stock in kitchen warehouse
            try {
                await adjustWarehouseStock({
                    tenantId,
                    warehouseName: "Oshxona Ombori",
                    itemId: dish.id,
                    itemType: "taom",
                    changeQty: portionCount,
                    unit: dish.unit || "porsiya"
                });
            } catch (dErr) {
                console.error("[IshlabChiqarish] dish stock increment error:", dErr);
            }

            // ensure sku is marked as batch_cooked
            await prisma.product.update({
                where: { id: dish.id },
                data: { sku: "batch_cooked" }
            });

            // Create new batch object
            const now = new Date();
            const dateStr = now.toLocaleDateString("ru-RU", { day: '2-digit', month: '2-digit' }).replace('.', '');
            const randomCode = Math.floor(100 + Math.random() * 900);
            const batchNumber = `QZ-${dateStr}-${randomCode}`;

            const newBatch = {
                id: `batch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                batchNumber,
                dishId: dish.id,
                dishName: dish.name,
                portionsCooked: portionCount,
                portionsSold: 0,
                portionsRemaining: portionCount,
                chefName: chefName || "Bosh oshpaz",
                warehouse: warehouse || "Asosiy Ombor",
                cookedAt: now.toISOString(),
                status: "active",
                costPerPortion,
                totalCost: totalBatchCost,
                notes: notes || "",
                ingredientsUsed
            };

            // Save to ProductionBatch table
            try {
                await prisma.productionBatch.create({
                    data: {
                        tenantId,
                        batchNumber,
                        dishId: dish.id,
                        dishName: dish.name,
                        portionsCooked: portionCount,
                        portionsSold: 0,
                        portionsRemaining: portionCount,
                        chefName: chefName || "Bosh oshpaz",
                        warehouse: warehouse || "Asosiy Ombor",
                        cookedAt: now,
                        status: "active",
                        costPerPortion,
                        totalCost: totalBatchCost,
                        notes: notes || "",
                        ingredientsUsed: ingredientsUsed as any
                    }
                });
            } catch (pbErr) {
                console.error("[IshlabChiqarish] ProductionBatch model save error:", pbErr);
            }

            batches.unshift(newBatch);

            // Save to PlatformSettings for backward compatibility
            await prisma.platformSettings.upsert({
                where: { key: `qozon_batches_${tenantId}` },
                update: { value: JSON.stringify(batches) },
                create: { key: `qozon_batches_${tenantId}`, value: JSON.stringify(batches) }
            });

            return NextResponse.json({ success: true, batch: newBatch });
        }

        // ── 2. CLOSE BATCH (Qozonni Yopish / Smena Yakuni) ───────────────────
        if (action === "close_batch") {
            const { batchId, closeAction, closingNotes } = body;
            if (!batchId) return NextResponse.json({ error: "Partiya ID si kerak" }, { status: 400 });

            const targetIdx = batches.findIndex(b => b.id === batchId);
            if (targetIdx === -1) return NextResponse.json({ error: "Partiya topilmadi" }, { status: 404 });

            const batch = batches[targetIdx];
            const leftover = batch.portionsRemaining || 0;

            // Handle leftovers:
            if (leftover > 0 && (closeAction === "staff_meal" || closeAction === "spisaniye")) {
                const dish = await prisma.product.findUnique({
                    where: { id: batch.dishId, tenantId }
                });
                if (dish) {
                    await prisma.product.update({
                        where: { id: dish.id },
                        data: { stock: Math.max(0, (dish.stock || 0) - leftover) }
                    });
                }

                // Log expenditure for staff meal or write-off
                await prisma.inventoryExpenditure.create({
                    data: {
                        tenantId,
                        date: new Date(),
                        productId: batch.dishId,
                        productName: `${batch.dishName} (Qoldiq)`,
                        quantity: leftover,
                        unit: "porsiya",
                        reason: closeAction === "staff_meal" ? "staff_meal" : "spisaniye",
                        fromWarehouse: "Oshxona",
                        employee: batch.chefName || "Oshpaz",
                        notes: `Qozon yopildi (#${batch.batchNumber}): ${leftover} porsiya ${closeAction === "staff_meal" ? "xodimlar ovqatiga" : "chiqitga chiqarildi"}. ${closingNotes || ""}`
                    }
                });
            }

            // Mark batch closed
            batch.status = "closed";
            batch.closeAction = closeAction || "carried_forward";
            batch.closedAt = new Date().toISOString();
            batch.closingNotes = closingNotes || "";

            batches[targetIdx] = batch;

            await prisma.platformSettings.upsert({
                where: { key: `qozon_batches_${tenantId}` },
                update: { value: JSON.stringify(batches) },
                create: { key: `qozon_batches_${tenantId}`, value: JSON.stringify(batches) }
            });

            return NextResponse.json({ success: true, batch });
        }

        // ── 3. ADJUST PORTION (Tezkor porsiya to'g'rilash) ───────────────────
        if (action === "adjust_portion") {
            const { batchId, change, reason } = body;
            const targetIdx = batches.findIndex(b => b.id === batchId);
            if (targetIdx === -1) return NextResponse.json({ error: "Partiya topilmadi" }, { status: 404 });

            const batch = batches[targetIdx];
            const diff = Number(change);
            batch.portionsRemaining = Math.max(0, (batch.portionsRemaining || 0) + diff);
            if (diff < 0) {
                // If reduced manually (e.g. spilled or returned)
                batch.manualLoss = (batch.manualLoss || 0) + Math.abs(diff);
            }

            batches[targetIdx] = batch;

            await prisma.platformSettings.upsert({
                where: { key: `qozon_batches_${tenantId}` },
                update: { value: JSON.stringify(batches) },
                create: { key: `qozon_batches_${tenantId}`, value: JSON.stringify(batches) }
            });

            return NextResponse.json({ success: true, batch });
        }

        return NextResponse.json({ error: "Noma'lum amal" }, { status: 400 });
    } catch (error: any) {
        console.error("Ishlab chiqarish POST error:", error);
        return NextResponse.json({ error: String(error) }, { status: 500 });
    }
}
