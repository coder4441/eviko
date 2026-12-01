export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";
import { getSession } from "@/lib/backend/auth";
import { getBusinessDayBounds } from "@/lib/backend/dateUtils";

export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const url = new URL(req.url);
        const tf = url.searchParams.get("timeframe") || "all";
        const fromParam = url.searchParams.get("from");
        const toParam = url.searchParams.get("to");

        let dayRefreshTime = "00:00";
        try {
            const t = await prisma.tenant.findUnique({ where: { id: session.tenantId }, select: { settings: true } });
            if (t?.settings) {
                const parsed = JSON.parse(t.settings as string);
                if (parsed.dayRefreshTime) dayRefreshTime = parsed.dayRefreshTime;
            }
        } catch {}

        const now = new Date();
        const base = getBusinessDayBounds(now, dayRefreshTime, true);
        let dateFilter: any = {};

        if (fromParam && toParam) {
            const from = new Date(fromParam); from.setHours(0, 0, 0, 0);
            const to = new Date(toParam); to.setHours(23, 59, 59, 999);
            dateFilter = { gte: from, lte: to };
        } else if (tf === "today") {
            dateFilter = { gte: base.start, lte: base.end };
        } else if (tf === "week") {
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
        
        const filterClause = Object.keys(dateFilter).length > 0 ? dateFilter : undefined;

        // 1. Real Customer Sales Returns
        const salesReturns = await (prisma as any).salesReturn.findMany({
            where: { tenantId: session.tenantId, ...(filterClause ? { createdAt: filterClause } : {}) },
            include: {
                transaction: {
                    select: {
                        id: true,
                        method: true,
                        amount: true,
                        customer: { select: { name: true, phone: true } },
                    }
                },
                items: true,
            },
            orderBy: { createdAt: "desc" }
        });

        // 2. Cart Cancellations / Legacy Expenditures
        const cartCancellations = await prisma.inventoryExpenditure.findMany({
            where: {
                tenantId: session.tenantId,
                reason: { in: ["return", "order_cancellation", "damaged_return"] },
                ...(filterClause ? { createdAt: filterClause } : {})
            },
            include: { product: true },
            orderBy: { createdAt: 'desc' }
        });

        // Backward compatibility: format salesReturns into flat format for reports table if needed
        const formattedReturns = (salesReturns as any[]).flatMap((sr: any) =>
            (sr.items || []).map((item: any) => ({
                id: item.id,
                returnNumber: sr.returnNumber,
                transactionId: sr.transactionId,
                date: sr.createdAt,
                productName: item.name,
                quantity: item.quantity,
                amount: item.total,
                refundMethod: sr.refundMethod,
                reason: sr.reason || "Mijozdan qaytaruv",
                employee: sr.staffName || "Kassir",
                customerName: sr.transaction?.customer?.name || "Oddiy mijoz",
                restocked: item.restock,
            }))
        );

        return NextResponse.json({
            salesReturns,
            cartCancellations,
            returns: formattedReturns.length > 0 ? formattedReturns : cartCancellations.map((c: any) => ({
                id: c.id,
                date: c.createdAt,
                productName: c.productName,
                quantity: c.quantity,
                amount: c.totalCost || (c.quantity * (c.product?.sellingPrice || 0)),
                reason: c.reason === "order_cancellation" ? "Savatdan bekor qilingan" : "Qaytarilgan",
                employee: c.employee || "Noma'lum",
                customerName: "-",
                restocked: false,
            })),
            totalSalesRefunded: (salesReturns as any[]).reduce((s: number, r: any) => s + (r.totalAmount || 0), 0),
        });
    } catch (e: any) {
        console.error("[GET /api/eviko/reports-returns]", e);
        return NextResponse.json({ error: "Server error", details: e.message }, { status: 500 });
    }
}
