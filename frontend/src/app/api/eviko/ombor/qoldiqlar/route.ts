export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";
import { getSession } from "@/lib/backend/auth";
import { jwtVerify } from "jose";
import { JWT_SECRET } from "@/lib/backend/jwt";

async function getAuthTenantId(request: NextRequest): Promise<string | null> {
    try {
        const session = await getSession();
        if (session?.tenantId) return session.tenantId;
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

export async function GET(req: NextRequest) {
    try {
        const tenantId = await getAuthTenantId(req);
        if (!tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { searchParams } = new URL(req.url);
        const warehouse = searchParams.get("warehouse"); // "all" yoki aniq ombor nomi
        const filterType = searchParams.get("type"); // "all", "xomashyo", "polfabrikat", "mahsulot"

        // 1. Xomashyo va Polfabrikatlarni olish
        const ingredients = await prisma.ubtIngredient.findMany({
            where: { tenantId },
            orderBy: { name: "asc" }
        });

        // 2. Mahsulot va taomlarni olish
        const products = await prisma.product.findMany({
            where: { tenantId },
            orderBy: { name: "asc" }
        });

        // 3. Omborlar bo'yicha alohida qoldiqlarni olish
        const warehouseStocks = await prisma.warehouseStock.findMany({
            where: {
                tenantId,
                ...(warehouse && warehouse !== "all" ? { warehouseName: warehouse } : {})
            }
        });

        // Map: itemId -> warehouse stocks
        const wStockMap = new Map<string, Record<string, number>>();
        for (const ws of warehouseStocks) {
            if (!wStockMap.has(ws.itemId)) {
                wStockMap.set(ws.itemId, {});
            }
            wStockMap.get(ws.itemId)![ws.warehouseName] = Number(ws.stock || 0);
        }

        const items: any[] = [];

        // Xomashyo / Polfabrikatlarni qo'shish
        for (const ing of ingredients) {
            const type = ing.type === "polfabrikat" ? "polfabrikat" : "xomashyo";
            if (filterType && filterType !== "all" && filterType !== type) continue;

            const wStocks = wStockMap.get(ing.id) || {};
            // Agar aniq ombor so'ralgan bo'lsa, o'sha ombordagi qoldiq, aks holda umumiy stock
            let displayStock = Number(ing.stock || 0);
            if (warehouse && warehouse !== "all") {
                displayStock = wStocks[warehouse] !== undefined ? wStocks[warehouse] : displayStock;
            }

            const costPrice = Number(ing.price || 0);
            const minStock = Number(ing.minStock || 5);

            items.push({
                id: ing.id,
                name: ing.name,
                type,
                category: ing.categoryId || (type === "polfabrikat" ? "Yarim tayyor" : "Xomashyo"),
                stock: displayStock,
                globalStock: Number(ing.stock || 0),
                minStock,
                unit: ing.unit || "kg",
                costPrice,
                totalValue: displayStock * costPrice,
                warehouseStocks: wStocks,
                status: displayStock <= 0 ? "out" : displayStock <= minStock ? "low" : "normal"
            });
        }

        // Mahsulotlarni qo'shish
        for (const prod of products) {
            const type = "mahsulot";
            if (filterType && filterType !== "all" && filterType !== type) continue;

            const wStocks = wStockMap.get(prod.id) || {};
            let displayStock = Number(prod.stock || 0);
            if (warehouse && warehouse !== "all") {
                displayStock = wStocks[warehouse] !== undefined ? wStocks[warehouse] : displayStock;
            }

            const costPrice = Number(prod.costPrice || 0);
            const minStock = Number(prod.minStock || 5);

            items.push({
                id: prod.id,
                name: prod.name,
                type,
                category: prod.category || "Mahsulotlar",
                stock: displayStock,
                globalStock: Number(prod.stock || 0),
                minStock,
                unit: prod.unit || "dona",
                costPrice,
                totalValue: displayStock * costPrice,
                warehouseStocks: wStocks,
                status: displayStock <= 0 ? "out" : displayStock <= minStock ? "low" : "normal"
            });
        }

        // Umumiy hisob-kitoblar (metrikalar)
        const totalValue = items.reduce((sum, item) => sum + (item.totalValue || 0), 0);
        const lowStockCount = items.filter(i => i.status === "low").length;
        const outOfStockCount = items.filter(i => i.status === "out").length;

        return NextResponse.json({
            items,
            metrics: {
                totalItems: items.length,
                totalValue,
                lowStockCount,
                outOfStockCount
            }
        });
    } catch (e: any) {
        console.error("Qoldiqlar API error:", e);
        return NextResponse.json({ error: e.message || "Xatolik" }, { status: 500 });
    }
}
