export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";
import { getSession } from "@/lib/backend/auth";
import { jwtVerify } from "jose";
import { JWT_SECRET } from "@/lib/backend/jwt";

async function resolveAuth(request: NextRequest): Promise<{ tenantId: string } | null> {
    try {
        const session = await getSession();
        if (session?.tenantId) return { tenantId: session.tenantId };
    } catch {}
    const auth = request.headers.get("Authorization");
    if (auth?.startsWith("Bearer ")) {
        try {
            const { payload } = await jwtVerify(auth.slice(7), JWT_SECRET);
            if (payload.tenantId) return { tenantId: payload.tenantId as string };
        } catch {}
    }
    return null;
}

// ─── GET /api/eviko/feedback ──────────────────────────────────────────────────
export async function GET(request: NextRequest) {
    try {
        const auth = await resolveAuth(request);
        if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const logs = await prisma.auditLog.findMany({
            where: {
                tenantId: auth.tenantId,
                type: "CUSTOMER_FEEDBACK",
            },
            orderBy: { createdAt: "desc" },
            take: 200,
        });

        const feedbacks = logs.map(l => {
            let detailObj: any = {};
            try {
                detailObj = JSON.parse(l.detail);
            } catch {}
            return {
                id: l.id,
                rating: Number(detailObj.rating || l.action.replace(/[^0-9]/g, "") || 5),
                comment: detailObj.comment || l.detail || "",
                customerName: detailObj.customerName || l.user || "Mehmon",
                phone: detailObj.phone || "",
                tableNumber: detailObj.tableNumber || "",
                status: detailObj.status || "new",
                createdAt: l.createdAt.toISOString(),
            };
        });

        const total = feedbacks.length;
        const totalRatingSum = feedbacks.reduce((acc, f) => acc + f.rating, 0);
        const average = total > 0 ? Number((totalRatingSum / total).toFixed(1)) : 5.0;

        const ratingCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        let newCount = 0;
        for (const f of feedbacks) {
            const r = Math.max(1, Math.min(5, f.rating));
            ratingCounts[r] = (ratingCounts[r] || 0) + 1;
            if (f.status === "new") newCount++;
        }

        return NextResponse.json({
            feedbacks,
            stats: {
                total,
                average,
                ratingCounts,
                newCount,
            },
        });
    } catch (error: any) {
        console.error("Admin feedback fetch error:", error);
        return NextResponse.json({ error: "Fikrlarni yuklashda xatolik" }, { status: 500 });
    }
}

// ─── PATCH /api/eviko/feedback ─────────────────────────────────────────────────
export async function PATCH(request: NextRequest) {
    try {
        const auth = await resolveAuth(request);
        if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = await request.json();
        const { id, status } = body;
        if (!id) return NextResponse.json({ error: "ID kiritilmadi" }, { status: 400 });

        const existing = await prisma.auditLog.findUnique({
            where: { id },
        });

        if (!existing || existing.tenantId !== auth.tenantId) {
            return NextResponse.json({ error: "Fikr topilmadi" }, { status: 404 });
        }

        let parsed: any = {};
        try { parsed = JSON.parse(existing.detail); } catch {}
        parsed.status = status || "reviewed";

        const updated = await prisma.auditLog.update({
            where: { id },
            data: { detail: JSON.stringify(parsed) },
        });

        return NextResponse.json({ success: true, feedback: updated });
    } catch (error: any) {
        console.error("Admin feedback update error:", error);
        return NextResponse.json({ error: "Fikrni yangilashda xatolik" }, { status: 500 });
    }
}

// ─── DELETE /api/eviko/feedback ────────────────────────────────────────────────
export async function DELETE(request: NextRequest) {
    try {
        const auth = await resolveAuth(request);
        if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const { searchParams } = new URL(request.url);
        let id = searchParams.get("id");
        if (!id) {
            try {
                const body = await request.json();
                id = body.id;
            } catch {}
        }

        if (!id) return NextResponse.json({ error: "ID kiritilmadi" }, { status: 400 });

        const existing = await prisma.auditLog.findUnique({
            where: { id },
        });

        if (!existing || existing.tenantId !== auth.tenantId) {
            return NextResponse.json({ error: "Fikr topilmadi" }, { status: 404 });
        }

        await prisma.auditLog.delete({ where: { id } });

        return NextResponse.json({ success: true, message: "Fikr o'chirildi" });
    } catch (error: any) {
        console.error("Admin feedback delete error:", error);
        return NextResponse.json({ error: "Fikrni o'chirishda xatolik" }, { status: 500 });
    }
}

