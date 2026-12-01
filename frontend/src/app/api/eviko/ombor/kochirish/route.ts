export const dynamic = 'force-dynamic';
import { NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";
import { getSession } from "@/lib/backend/auth";
import { transferWarehouseStock } from "@/lib/backend/warehouseService";

export async function GET(req: Request) {
    try {
        const session = await getSession();
        if (!session?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const transfers = await prisma.inventoryTransfer.findMany({
            where: { tenantId: session.tenantId },
            orderBy: { createdAt: "desc" },
            include: { product: { select: { id: true, name: true, unit: true, costPrice: true, image: true } } }
        });

        // Group by documentId (fall back to id)
        const docsMap = new Map<string, any>();
        for (const r of transfers) {
            const docKey = r.documentId || r.id;
            if (!docsMap.has(docKey)) {
                docsMap.set(docKey, {
                    id: docKey,
                    documentId: docKey,
                    date: r.date,
                    fromWarehouse: r.fromWarehouse,
                    toWarehouse: r.toWarehouse,
                    employee: r.employee,
                    status: r.status,
                    notes: r.notes,
                    createdAt: r.createdAt,
                    items: [],
                    totalQuantity: 0,
                });
            }
            const doc = docsMap.get(docKey);
            doc.items.push(r);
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
        const { date, fromWarehouse, toWarehouse, employee, notes } = body;
        const documentId = body.documentId || (Math.random().toString(36).slice(2, 14) + Date.now().toString(36));

        if (fromWarehouse === toWarehouse) {
            return NextResponse.json({ error: "Chiqaruvchi va qabul qiluvchi ombor bir xil bo'lishi mumkin emas" }, { status: 400 });
        }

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

            if (pId && qty > 0) {
                try {
                    await transferWarehouseStock({
                        tenantId: session.tenantId,
                        fromWarehouse: fromWarehouse || "Asosiy Ombor",
                        toWarehouse: toWarehouse || "Oshxona Ombori",
                        itemId: pId,
                        itemType: pType,
                        quantity: qty,
                        unit: pUnit
                    });
                } catch (err) {
                    console.error("Transfer stock error:", err);
                }
            }

            const transfer = await prisma.inventoryTransfer.create({
                data: {
                    tenantId: session.tenantId,
                    date: new Date(date || Date.now()),
                    productId: isIngredient ? null : pId,
                    ingredientId: isIngredient ? pId : null,
                    itemType: pType,
                    productName: pName,
                    quantity: qty,
                    unit: pUnit,
                    fromWarehouse: fromWarehouse || "Asosiy Ombor",
                    toWarehouse: toWarehouse || "Oshxona Ombori",
                    employee: employee || session.userId || "Noma'lum",
                    status: "completed",
                    notes: notes || null,
                    documentId
                }
            });

            createdItems.push(transfer);
        }

        await prisma.auditLog.create({
            data: {
                tenantId: session.tenantId,
                user: session.userId,
                action: "INVENTORY_TRANSFER_CREATED",
                detail: `${createdItems.length} ta mahsulot ko'chirildi: ${fromWarehouse} -> ${toWarehouse}. Hujjat: ${documentId}`,
                type: "create"
            }
        });

        return NextResponse.json({ success: true, count: createdItems.length, documentId, items: createdItems });
    } catch (e: any) {
        console.error("Transfer POST error:", e);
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

        const rows = await prisma.inventoryTransfer.findMany({ where: whereClause });
        if (!rows.length) return NextResponse.json({ error: "Ko'chirish hujjati topilmadi" }, { status: 404 });

        // Ko'chirishni bekor qilish: toWarehouse -> fromWarehouse ga qaytarish
        for (const row of rows) {
            const itemId = row.ingredientId || row.productId;
            const itemType = row.itemType || (row.ingredientId ? "xomashyo" : "mahsulot");
            const qty = Number(row.quantity || 0);

            if (itemId && qty > 0) {
                try {
                    await transferWarehouseStock({
                        tenantId: session.tenantId,
                        fromWarehouse: row.toWarehouse,
                        toWarehouse: row.fromWarehouse,
                        itemId,
                        itemType,
                        quantity: qty,
                        unit: row.unit
                    });
                } catch (err) {
                    console.error("Transfer rollback error:", err);
                }
            }
        }

        await prisma.inventoryTransfer.deleteMany({ where: whereClause });

        await prisma.auditLog.create({
            data: {
                tenantId: session.tenantId,
                user: session.userId,
                action: "INVENTORY_TRANSFER_DELETED",
                detail: `Ko'chirish hujjati bekor qilindi (${rows.length} ta mahsulot orqaga qaytarildi)`,
                type: "delete"
            }
        });

        return NextResponse.json({ success: true, deleted: rows.length });
    } catch (e: any) {
        console.error("Transfer DELETE error:", e);
        return NextResponse.json({ error: e.message || "Xatolik" }, { status: 500 });
    }
}
