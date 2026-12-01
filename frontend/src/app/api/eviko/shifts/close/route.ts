export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/backend/auth";
import { prisma } from "@/lib/backend/db";
import { jwtVerify } from "jose";
import { JWT_SECRET } from "@/lib/backend/jwt";

async function getAuth(request: NextRequest) {
    try {
        const session = await getSession();
        if (session?.tenantId) return { tenantId: session.tenantId, staffName: (session as any).name || null };
    } catch {}
    const authHeader = request.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
        try {
            const { payload } = await jwtVerify(authHeader.slice(7), JWT_SECRET);
            if (payload.tenantId) return { tenantId: String(payload.tenantId), staffName: payload.name ? String(payload.name) : null };
        } catch {}
    }
    return null;
}

export async function POST(request: NextRequest) {
    try {
        const auth = await getAuth(request);
        if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { shiftId, actualCash } = await request.json();

        // Find open shift
        const shift = await prisma.cashShift.findFirst({
            where: { tenantId: auth.tenantId, status: "OPEN" }
        });
        if (!shift) {
            return NextResponse.json({ error: "Ochiq smena topilmadi" }, { status: 404 });
        }

        const now = new Date();
        const startTime = shift.startTime;
        const endTime = now;

        // Calculate totals from KassiHarakat within shift window
        const kassiRecords = await prisma.kassiHarakat.findMany({
            where: {
                tenantId: auth.tenantId,
                date: { gte: startTime, lte: endTime },
                type: { in: ["income", "kirim"] }
            }
        });

        const expenseRecords = await prisma.kassiHarakat.findMany({
            where: {
                tenantId: auth.tenantId,
                date: { gte: startTime, lte: endTime },
                type: { in: ["expense", "chiqim"] }
            }
        });

        let cashTotal = 0;
        let cardTotal = 0;
        let mixedTotal = 0;
        let onlineTotal = 0;
        let debtTotal = 0;
        let salesTotal = 0;

        for (const r of kassiRecords) {
            salesTotal += r.amount;
            const m = (r.paymentMethod || "").toLowerCase().trim();
            const cat = (r.category || "").toLowerCase();

            if (m.includes("qarz") || m.includes("nasiya") || cat.includes("qarz")) {
                debtTotal += r.amount;
            } else if (m.includes("karta") || m.includes("card") || m.includes("plastik") || m.includes("terminal")) {
                cardTotal += r.amount;
            } else if (m.includes("click") || m.includes("payme") || m.includes("uzum") || m.includes("qr") || m.includes("app")) {
                onlineTotal += r.amount;
                cardTotal += r.amount;
            } else if (m.includes("aralash") || m.includes("mixed")) {
                mixedTotal += r.amount;
            } else if (m.includes("naqd") || m.includes("cash")) {
                cashTotal += r.amount;
            } else {
                // Noma'lum to'lov usullarini naqd pulga qo'shib yuborilmaydi (kamomad keltirib chiqarmaslik uchun)
                cardTotal += r.amount;
            }
        }

        let cashExpenses = 0;
        let otherExpenses = 0;
        for (const e of expenseRecords) {
            const m = (e.paymentMethod || "").toLowerCase();
            if (m.includes("karta") || m.includes("card") || m.includes("bank") || m.includes("click")) {
                otherExpenses += e.amount;
            } else {
                cashExpenses += e.amount;
            }
        }
        const expensesTotal = cashExpenses + otherExpenses;
        const expectedCash = Math.round(shift.initialCash + cashTotal - cashExpenses);
        const actualCashNum = Math.round(parseFloat(actualCash) || 0);
        const difference = actualCashNum - expectedCash;

        const updatedShift = await prisma.cashShift.update({
            where: { id: shift.id },
            data: {
                status: "CLOSED",
                endTime,
                salesTotal,
                cardTotal,
                mixedTotal,
                expensesTotal,
                expectedCash,
                actualCash: actualCashNum,
                difference,
            }
        });

        return NextResponse.json({ shift: updatedShift });
    } catch (error) {
        return NextResponse.json({ error: (error as any).message }, { status: 500 });
    }
}
