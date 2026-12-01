export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";

export async function GET(
    request: NextRequest,
    { params }: { params: { shopCode: string } }
) {
    try {
        const { shopCode } = params;
        const { searchParams } = new URL(request.url);
        const rawTable = (searchParams.get("table") || searchParams.get("stol") || "").trim();

        if (!shopCode) {
            return NextResponse.json({ error: "Do'kon kodi ko'rsatilmadi" }, { status: 400 });
        }

        const tenant = await prisma.tenant.findUnique({
            where: { shopCode: shopCode.toUpperCase() },
            select: {
                id: true,
                shopCode: true,
                shopName: true,
                phone: true,
                address: true,
                settings: true,
            },
        });

        if (!tenant) {
            return NextResponse.json({ error: "Muassasa topilmadi" }, { status: 404 });
        }

        let parsedSettings: any = {};
        try {
            if (tenant.settings) {
                parsedSettings = typeof tenant.settings === "string" ? JSON.parse(tenant.settings) : tenant.settings;
            }
        } catch {}

        // Fetch all tables for this tenant
        const allTables = await prisma.smartTable.findMany({
            where: { tenantId: tenant.id },
            orderBy: { tableNumber: "asc" },
        });

        if (!rawTable) {
            return NextResponse.json({
                hasOrder: false,
                requiresTableSelection: true,
                availableTables: allTables.map(t => ({ id: t.id, number: t.tableNumber, section: t.section })),
                restaurant: {
                    name: tenant.shopName,
                    phone: parsedSettings.phone || tenant.phone || "",
                    address: tenant.address || "",
                    logoUrl: parsedSettings.logoUrl || "",
                },
                message: "Stol raqami ko'rsatilmadi",
            });
        }

        // Match table flexibly
        const cleanRaw = rawTable.toLowerCase().replace(/[^0-9a-z]/g, "");
        const rawDigits = rawTable.replace(/[^0-9]/g, "");

        let targetTable = allTables.find(t => t.tableNumber.trim().toLowerCase() === rawTable.toLowerCase());
        if (!targetTable && rawDigits) {
            targetTable = allTables.find(t => t.tableNumber.replace(/[^0-9]/g, "") === rawDigits);
        }
        if (!targetTable) {
            targetTable = allTables.find(t => {
                const cleanT = t.tableNumber.toLowerCase().replace(/[^0-9a-z]/g, "");
                return cleanT.includes(cleanRaw) || cleanRaw.includes(cleanT);
            });
        }

        if (!targetTable) {
            return NextResponse.json({
                hasOrder: false,
                tableNotFound: true,
                restaurant: {
                    name: tenant.shopName,
                    phone: parsedSettings.phone || tenant.phone || "",
                    address: tenant.address || "",
                    logoUrl: parsedSettings.logoUrl || "",
                },
                message: `"${rawTable}" raqamli stol topilmadi`,
                availableTables: allTables.map(t => ({ id: t.id, number: t.tableNumber, section: t.section })),
            });
        }

        // Find active KDS cart orders for this table
        const kdsOrders = await prisma.kDSOrder.findMany({
            where: {
                tenantId: tenant.id,
                tableId: targetTable.id,
                status: { not: "served" },
                priority: "cart",
            },
            orderBy: { createdAt: "desc" },
        });

        const allItems: any[] = [];
        let waiterName = targetTable.waiter || "";
        let firstOrderTime: string | null = null;

        for (const ord of kdsOrders) {
            if (!firstOrderTime) {
                firstOrderTime = ord.createdAt.toISOString();
            }
            try {
                const parsed = JSON.parse(ord.description);
                if (parsed.waiterName && !waiterName) {
                    waiterName = parsed.waiterName;
                }
                const items = Array.isArray(parsed) ? parsed : (parsed.items ?? []);
                if (Array.isArray(items)) {
                    for (const it of items) {
                        allItems.push(it);
                    }
                }
            } catch {}
        }

        // Check targetTable.order if kdsOrders had nothing
        if (allItems.length === 0 && targetTable.order) {
            try {
                const parsedOrder = JSON.parse(targetTable.order);
                const items = Array.isArray(parsedOrder) ? parsedOrder : (parsedOrder.items ?? []);
                if (Array.isArray(items)) {
                    for (const it of items) allItems.push(it);
                }
                if (parsedOrder.waiterName && !waiterName) {
                    waiterName = parsedOrder.waiterName;
                }
            } catch {}
        }

        // Deduplicate and aggregate items
        const aggregated: Record<string, { id: string; name: string; price: number; qty: number; unit: string; total: number }> = {};

        for (const entry of allItems) {
            const rawItem = entry.item || entry;
            const id = rawItem.id || entry.id || entry.name;
            const name = rawItem.name || entry.name || "Taom";
            const price = Number(rawItem.price ?? entry.price ?? 0);
            const qty = Number(entry.qty ?? 1);
            const unit = rawItem.unit || entry.unit || "ta";

            const key = `${id}-${price}`;
            if (aggregated[key]) {
                aggregated[key].qty += qty;
                aggregated[key].total = aggregated[key].qty * price;
            } else {
                aggregated[key] = {
                    id: String(id),
                    name: String(name),
                    price,
                    qty,
                    unit,
                    total: price * qty,
                };
            }
        }

        const finalItems = Object.values(aggregated).filter(it => it.qty > 0);
        const subtotal = finalItems.reduce((acc, it) => acc + it.total, 0);

        // Determine service fee %
        let serviceFeePct = 0;
        if (parsedSettings?.smartSettings?.serviceFee !== undefined) {
            serviceFeePct = Number(parsedSettings.smartSettings.serviceFee) || 0;
        }

        // Check zone override if available
        const zones = parsedSettings?.smartSettings?.zones || [];
        const matchedZone = zones.find((z: any) =>
            z.name === targetTable.section ||
            z.tables?.some((tbl: any) => tbl.dbId === targetTable.id || tbl.name === targetTable.tableNumber)
        );
        if (matchedZone && matchedZone.serviceFee !== undefined && matchedZone.serviceFee !== null && Number(matchedZone.serviceFee) > 0) {
            serviceFeePct = Number(matchedZone.serviceFee);
        }

        const serviceFeeAmount = Math.round(subtotal * (serviceFeePct / 100));
        const grandTotal = subtotal + serviceFeeAmount;

        const hasActiveOrder = finalItems.length > 0;

        return NextResponse.json({
            hasOrder: hasActiveOrder,
            restaurant: {
                name: tenant.shopName,
                phone: parsedSettings.phone || tenant.phone || "",
                address: tenant.address || "",
                logoUrl: parsedSettings.logoUrl || "",
            },
            table: {
                id: targetTable.id,
                number: targetTable.tableNumber,
                section: targetTable.section,
                waiter: waiterName || "Biriktirilmagan",
                openedAt: targetTable.since || firstOrderTime || null,
                status: targetTable.status,
            },
            items: finalItems,
            subtotal,
            serviceFeePct,
            serviceFeeAmount,
            grandTotal,
            orderTime: targetTable.since || firstOrderTime || new Date().toISOString(),
            receiptNumber: `CHK-${targetTable.tableNumber}-${Date.now().toString().slice(-6)}`,
            message: hasActiveOrder ? "Faol buyurtma topildi" : "Ushbu stolda hali faol buyurtma mavjud emas.",
        });
    } catch (error: any) {
        console.error("Public table bill fetch error:", error);
        return NextResponse.json({ error: "Serverda hisobni yuklashda xatolik yuz berdi" }, { status: 500 });
    }
}

