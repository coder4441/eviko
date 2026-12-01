export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";
import { getSession } from "@/lib/backend/auth";
import { adjustWarehouseStock } from "@/lib/backend/warehouseService";

export async function GET(req: Request) {
    try {
        const session = await getSession();
        if (!session?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const items = await prisma.inventoryCount.findMany({
            where: { tenantId: session.tenantId },
            orderBy: { createdAt: "desc" },
            include: { product: { select: { id: true, name: true, unit: true, costPrice: true, image: true } } }
        });

        return NextResponse.json(items);
    } catch (e: any) {
        return NextResponse.json({ error: e.message || "Xatolik yuz berdi" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const session = await getSession();
        if (!session?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = await req.json();
        const { date, warehouse, employee, notes } = body;
        const documentId = body.documentId || (Math.random().toString(36).slice(2, 14) + Date.now().toString(36));
        const warehouseName = warehouse || "Asosiy Ombor";

        // Massiv yoki yakka mahsulot
        const rawItems = Array.isArray(body.items) && body.items.length > 0
            ? body.items
            : [{
                productId: body.productId,
                productName: body.productName,
                systemStock: body.systemStock,
                actualStock: body.actualStock,
                unit: body.unit,
                productType: body.productType
            }];

        const createdCounts: any[] = [];

        for (const item of rawItems) {
            const pId = item.productId;
            let pName = item.productName || "NOMA'LUM";
            let pUnit = item.unit || "dona";
            const actual = Number(item.actualStock);
            const system = Number(item.systemStock || 0);
            const diff = actual - system;
            const pType = item.productType || "mahsulot";
            const isIngredient = pType === "xomashyo" || pType === "polfabrikat";

            if (pId && !isNaN(actual)) {
                try {
                    // Qoldiqni to'g'ridan-to'g'ri haqiqiy sanalgan miqdorga o'rnatish
                    const stockRes = await adjustWarehouseStock({
                        tenantId: session.tenantId,
                        warehouseName,
                        itemId: pId,
                        itemType: pType,
                        changeQty: actual,
                        isExactSet: true,
                        unit: pUnit
                    });
                    if (stockRes.itemName) pName = stockRes.itemName;
                    if (stockRes.itemUnit) pUnit = stockRes.itemUnit;
                } catch (stockErr) {
                    console.error("Inventarizatsiya adjustWarehouseStock error:", stockErr);
                }
            }

            const countDoc = await prisma.inventoryCount.create({
                data: {
                    tenantId: session.tenantId,
                    date: new Date(date || Date.now()),
                    warehouse: warehouseName,
                    productId: isIngredient ? null : pId,
                    ingredientId: isIngredient ? pId : null,
                    itemType: pType,
                    productName: pName,
                    systemStock: system,
                    actualStock: actual,
                    difference: diff,
                    unit: pUnit,
                    employee: employee || session.userId || "Noma'lum",
                    documentId,
                    status: "completed"
                }
            });

            createdCounts.push(countDoc);
        }

        await prisma.auditLog.create({
            data: {
                tenantId: session.tenantId,
                user: session.userId,
                action: "INVENTORY_COUNT_CREATED",
                detail: `Inventarizatsiya o'tkazildi (${warehouseName}). ${createdCounts.length} ta mahsulot. Hujjat: ${documentId}`,
                type: "update"
            }
        });

        return NextResponse.json({ success: true, count: createdCounts.length, documentId, items: createdCounts });
    } catch (e: any) {
        console.error("Inventarizatsiya POST error:", e);
        return NextResponse.json({ error: e.message || "Xatolik" }, { status: 500 });
    }
}
