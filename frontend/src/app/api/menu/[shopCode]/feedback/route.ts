export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";

// Remove 4-byte UTF-8 emojis that crash Windows Postgres with WIN1251 collation
function sanitizeText(str: string): string {
    return str.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, "").trim();
}

export async function POST(
    request: NextRequest,
    { params }: { params: { shopCode: string } }
) {
    try {
        const { shopCode } = params;
        if (!shopCode) {
            return NextResponse.json({ error: "Do'kon kodi ko'rsatilmadi" }, { status: 400 });
        }

        const tenant = await prisma.tenant.findUnique({
            where: { shopCode: shopCode.toUpperCase() },
            select: { id: true, shopName: true },
        });

        if (!tenant) {
            return NextResponse.json({ error: "Muassasa topilmadi" }, { status: 404 });
        }

        const body = await request.json();
        const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating) || 5)));
        const comment = sanitizeText(body.comment || "");
        const customerName = sanitizeText(body.customerName || body.name || "Mehmon");
        const phone = sanitizeText(body.phone || "");
        const tableNumber = sanitizeText(body.tableNumber || body.table || "");

        if (!comment && rating === 0) {
            return NextResponse.json({ error: "Iltimos, fikringiz yoki bahoingizni kiriting" }, { status: 400 });
        }

        const payload = {
            id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            rating,
            comment: comment || "Baholandi",
            customerName: customerName || "Mehmon",
            phone: phone || "",
            tableNumber: tableNumber || "",
            status: "new",
            createdAt: new Date().toISOString(),
        };

        const audit = await prisma.auditLog.create({
            data: {
                tenantId: tenant.id,
                user: customerName ? `${customerName}${tableNumber ? ` (Stol #${tableNumber})` : ""}` : (tableNumber ? `Stol #${tableNumber}` : "Mehmon"),
                action: `${rating} yulduz`,
                type: "CUSTOMER_FEEDBACK",
                detail: JSON.stringify(payload),
            },
        });

        return NextResponse.json({
            success: true,
            feedbackId: audit.id,
            message: "Fikringiz muvaffaqiyatli qabul qilindi. Tashakkur!",
        });
    } catch (error: any) {
        console.error("Public customer feedback submission error:", error);
        return NextResponse.json({ error: "Fikrni yuborishda server xatosi yuz berdi" }, { status: 500 });
    }
}

