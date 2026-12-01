export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";
import { getSession } from "@/lib/backend/auth";
import { adjustWarehouseStock } from "@/lib/backend/warehouseService";

export async function GET(req: Request) {
    try {
        const session = await getSession();
        if (!session?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const expenditures = await prisma.inventoryExpenditure.findMany({
            where: { tenantId: session.tenantId },
            orderBy: { createdAt: "desc" },
            include: { product: { select: { id: true, name: true, unit: true, costPrice: true, image: true } } }
        });

        // Group by documentId (fall back to id if no documentId)
        const docsMap = new Map<string, any>();
        for (const r of expenditures) {
            const docKey = r.documentId || r.id;
            if (!docsMap.has(docKey)) {
                docsMap.set(docKey, {
                    id: docKey,
                    documentId: docKey,
                    date: r.date,
                    reason: r.reason,
                    fromWarehouse: r.fromWarehouse,
                    employee: r.employee,
                    notes: r.notes,
                    createdAt: r.createdAt,
                    items: [],
                    totalCost: 0,
                    totalQuantity: 0,
                });
            }
            const doc = docsMap.get(docKey);
            doc.items.push(r);
            doc.totalCost += Number(r.totalCost || 0);
            doc.totalQuantity += Number(r.quantity || 0);
        }

        return NextResponse.json(Array.from(docsMap.values()));
    } catch (e: any) {
        return NextResponse.json({ error: e.message || "Xatolik" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const session = await getSession();
        if (!session?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = await req.json();
        const { date, reason, fromWarehouse, employee, notes } = body;
        const documentId = body.documentId || (Math.random().toString(36).slice(2, 14) + Date.now().toString(36));

        // items massiv yoki yakka mahsulot bo'lishi mumkin
        const rawItems = Array.isArray(body.items) && body.items.length > 0
            ? body.items
            : [{
                productId: body.productId,
                productName: body.productName,
                quantity: body.quantity,
                unit: body.unit,
                productType: body.productType
            }];

        const createdItems: any[] = [];

        for (const item of rawItems) {
            const qty = Number(item.quantity) || 0;
            if (qty <= 0) continue;

            const pId = item.productId;
            let pName = item.productName || "NOMA'LUM";
            let pUnit = item.unit || "dona";
            const pType = item.productType || "mahsulot";
            const isIngredient = pType === "xomashyo" || pType === "polfabrikat";

            let itemCost = 0;

            if (pId) {
                try {
                    // Ombor va global zaxiradan ayirish
                    const stockRes = await adjustWarehouseStock({
                        tenantId: session.tenantId,
                        warehouseName: fromWarehouse || "Asosiy Ombor",
                        itemId: pId,
                        itemType: pType,
                        changeQty: -qty,
                        unit: pUnit
                    });
                    if (stockRes.itemName) pName = stockRes.itemName;
                    if (stockRes.itemUnit) pUnit = stockRes.itemUnit;

                    // Tannarxni aniqlash
                    if (isIngredient) {
                        const ing = await prisma.ubtIngredient.findFirst({ where: { id: pId, tenantId: session.tenantId } });
                        itemCost = Number(ing?.price || 0);
                    } else {
                        const pr = await prisma.product.findUnique({ where: { id: pId } });
                        itemCost = Number(pr?.costPrice || 0);
                    }
                } catch (stockErr) {
                    console.error("Chiqim adjustWarehouseStock error:", stockErr);
                }
            }

            const totalCost = qty * itemCost;

            const expenditure = await prisma.inventoryExpenditure.create({
                data: {
                    tenantId: session.tenantId,
                    date: new Date(date || Date.now()),
                    productId: isIngredient ? null : pId,
                    ingredientId: isIngredient ? pId : null,
                    itemType: pType,
                    productName: pName,
                    quantity: qty,
                    unit: pUnit,
                    reason: reason || "Boshqa",
                    fromWarehouse: fromWarehouse || "Asosiy Ombor",
                    employee: employee || session.userId || "Noma'lum",
                    notes: notes || null,
                    documentId,
                    totalCost
                }
            });

            createdItems.push(expenditure);
        }

        await prisma.auditLog.create({
            data: {
                tenantId: session.tenantId,
                user: session.userId,
                action: "INVENTORY_EXPENDITURE_CREATED",
                detail: `${createdItems.length} ta mahsulot chiqim qilindi. Sabab: ${reason}. Hujjat: ${documentId}`,
                type: "create"
            }
        });

        return NextResponse.json({ success: true, count: createdItems.length, documentId, items: createdItems });
    } catch (e: any) {
        console.error("Chiqim POST error:", e);
        return NextResponse.json({ error: e.message || "Xatolik" }, { status: 500 });
    }
}

export async function DELETE(req: Request) {
    try {
        const session = await getSession();
        if (!session?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = await req.json();
        const { id, documentId } = body;

        const whereClause: any = { tenantId: session.tenantId };
        if (id) whereClause.id = id;
        else if (documentId) whereClause.documentId = documentId;
        else return NextResponse.json({ error: "id yoki documentId talab qilinadi" }, { status: 400 });

        const rows = await prisma.inventoryExpenditure.findMany({ where: whereClause });
        if (!rows.length) return NextResponse.json({ error: "Chiqim hujjati topilmadi" }, { status: 404 });

        // Chiqimni bekor qilish: stock ga qaytarib qo'shish (+)
        for (const row of rows) {
            const itemId = row.ingredientId || row.productId;
            const itemType = row.itemType || (row.ingredientId ? "xomashyo" : "mahsulot");
            const qty = Number(row.quantity || 0);

            if (itemId && qty > 0) {
                try {
                    await adjustWarehouseStock({
                        tenantId: session.tenantId,
                        warehouseName: row.fromWarehouse,
                        itemId,
                        itemType,
                        changeQty: qty, // orqaga qaytarish
                        unit: row.unit
                    });
                } catch (err) {
                    console.error("Chiqim delete rollback error:", err);
                }
            }
        }

        await prisma.inventoryExpenditure.deleteMany({ where: whereClause });

        await prisma.auditLog.create({
            data: {
                tenantId: session.tenantId,
                user: session.userId,
                action: "INVENTORY_EXPENDITURE_DELETED",
                detail: `Chiqim bekor qilindi (${rows.length} ta mahsulot zaxiraga qaytarildi)`,
                type: "delete"
            }
        });

        return NextResponse.json({ success: true, deleted: rows.length });
    } catch (e: any) {
        console.error("Chiqim DELETE error:", e);
        return NextResponse.json({ error: e.message || "Xatolik" }, { status: 500 });
    }
}
