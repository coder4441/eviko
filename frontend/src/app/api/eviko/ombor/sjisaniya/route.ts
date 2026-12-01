export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";
import { getSession } from "@/lib/backend/auth";
import { adjustWarehouseStock } from "@/lib/backend/warehouseService";

export async function GET(req: Request) {
    try {
        const session = await getSession();
        if (!session?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const items = await prisma.inventoryWriteoff.findMany({
            where: { tenantId: session.tenantId },
            orderBy: { createdAt: "desc" },
            include: { product: { select: { id: true, name: true, unit: true, costPrice: true, image: true } } }
        });

        // Group by documentId (fall back to id)
        const docsMap = new Map<string, any>();
        for (const r of items) {
            const docKey = r.documentId || r.id;
            if (!docsMap.has(docKey)) {
                docsMap.set(docKey, {
                    id: docKey,
                    documentId: docKey,
                    date: r.date,
                    reason: r.reason,
                    approvedBy: r.approvedBy,
                    fromWarehouse: r.fromWarehouse || "Asosiy Ombor",
                    status: r.status,
                    createdAt: r.createdAt,
                    items: [],
                    totalLoss: 0,
                    totalQuantity: 0,
                });
            }
            const doc = docsMap.get(docKey);
            doc.items.push(r);
            doc.totalLoss += Number(r.totalLoss || 0);
            doc.totalQuantity += Number(r.quantity || 0);
        }

        return NextResponse.json(Array.from(docsMap.values()));
    } catch (e: any) {
        return NextResponse.json({ error: e.message || "Xatolik yuz berdi" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const session = await getSession();
        if (!session?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = await req.json();
        const { date, reason, approvedBy, fromWarehouse, notes } = body;
        const documentId = body.documentId || (Math.random().toString(36).slice(2, 14) + Date.now().toString(36));
        const warehouse = fromWarehouse || "Asosiy Ombor";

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
        let grandTotalLoss = 0;

        for (const item of rawItems) {
            const qty = Number(item.quantity) || 0;
            if (qty <= 0) continue;

            const pId = item.productId;
            let pName = item.productName || "NOMA'LUM";
            let pUnit = item.unit || "dona";
            const pType = item.productType || "mahsulot";
            const isIngredient = pType === "xomashyo" || pType === "polfabrikat";

            let itemCost = 0;

            if (pId && qty > 0) {
                try {
                    const stockRes = await adjustWarehouseStock({
                        tenantId: session.tenantId,
                        warehouseName: warehouse,
                        itemId: pId,
                        itemType: pType,
                        changeQty: -qty,
                        unit: pUnit
                    });
                    if (stockRes.itemName) pName = stockRes.itemName;
                    if (stockRes.itemUnit) pUnit = stockRes.itemUnit;

                    if (isIngredient) {
                        const ing = await prisma.ubtIngredient.findFirst({ where: { id: pId, tenantId: session.tenantId } });
                        itemCost = Number(ing?.price || 0);
                    } else {
                        const pr = await prisma.product.findUnique({ where: { id: pId } });
                        itemCost = Number(pr?.costPrice || 0);
                    }
                } catch (err) {
                    console.error("Sjisaniya adjustWarehouseStock error:", err);
                }
            }

            const totalLoss = qty * itemCost;
            grandTotalLoss += totalLoss;

            const writeoff = await prisma.inventoryWriteoff.create({
                data: {
                    tenantId: session.tenantId,
                    date: new Date(date || Date.now()),
                    productId: isIngredient ? null : pId,
                    ingredientId: isIngredient ? pId : null,
                    itemType: pType,
                    productName: pName,
                    quantity: qty,
                    unit: pUnit,
                    reason: reason || "Buzilgan / Muddat o'tgan",
                    totalLoss: totalLoss,
                    approvedBy: approvedBy || session.userId || "Kirituvchi",
                    fromWarehouse: warehouse,
                    documentId,
                    status: "approved"
                }
            });

            createdItems.push(writeoff);
        }

        await prisma.auditLog.create({
            data: {
                tenantId: session.tenantId,
                user: session.userId,
                action: "INVENTORY_WRITEOFF_CREATED",
                detail: `${createdItems.length} ta mahsulot hisobdan chiqarildi: ${warehouse}. Zarar: ${grandTotalLoss.toLocaleString()} so'm. Hujjat: ${documentId}`,
                type: "create"
            }
        });

        return NextResponse.json({ success: true, count: createdItems.length, documentId, items: createdItems, totalLoss: grandTotalLoss });
    } catch (e: any) {
        console.error("Sjisaniya POST error:", e);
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

        const rows = await prisma.inventoryWriteoff.findMany({ where: whereClause });
        if (!rows.length) return NextResponse.json({ error: "Hisobdan chiqarish hujjati topilmadi" }, { status: 404 });

        // Chiqitni bekor qilish: stock ga qaytarib qo'shish
        for (const item of rows) {
            const itemId = item.ingredientId || item.productId;
            const itemType = item.itemType || (item.ingredientId ? "xomashyo" : "mahsulot");
            const qty = Number(item.quantity || 0);

            if (itemId && qty > 0) {
                try {
                    await adjustWarehouseStock({
                        tenantId: session.tenantId,
                        warehouseName: item.fromWarehouse || "Asosiy Ombor",
                        itemId,
                        itemType,
                        changeQty: qty, // qaytarib qo'shish
                        unit: item.unit
                    });
                } catch (err) {
                    console.error("Sjisaniya rollback error:", err);
                }
            }
        }

        await prisma.inventoryWriteoff.deleteMany({ where: whereClause });

        await prisma.auditLog.create({
            data: {
                tenantId: session.tenantId,
                user: session.userId,
                action: "INVENTORY_WRITEOFF_DELETED",
                detail: `Sjisaniya bekor qilindi (${rows.length} ta mahsulot zaxiraga qaytarildi)`,
                type: "delete"
            }
        });

        return NextResponse.json({ success: true, deleted: rows.length });
    } catch (e: any) {
        console.error("Sjisaniya DELETE error:", e);
        return NextResponse.json({ error: e.message || "Xatolik" }, { status: 500 });
    }
}
