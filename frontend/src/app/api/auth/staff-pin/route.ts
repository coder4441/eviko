export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";
import { verifyPassword, getSession } from "@/lib/backend/auth";
import { jwtVerify, SignJWT } from "jose";
import { JWT_SECRET } from "@/lib/backend/jwt";

async function getCallerTenantId(request: NextRequest): Promise<string | null> {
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
    // Lokal monoblok serveri (bitta tenant bo'lsa)
    try {
        const singleTenant = await prisma.tenant.findFirst();
        if (singleTenant) return singleTenant.id;
    } catch {}
    return null;
}

export async function POST(request: NextRequest) {
    try {
        // Faqat autentifikatsiya qilingan so'rovlar (JWT yoki cookie session)
        const callerTenantId = await getCallerTenantId(request);
        if (!callerTenantId) {
            return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
        }

        const { staffId, password, forceLogout } = await request.json();

        if (!staffId || !password) {
            return NextResponse.json(
                { success: false, error: "Xodim va parol kiritilishi shart" },
                { status: 400 }
            );
        }

        const staff = await prisma.staff.findUnique({
            where: { id: staffId },
        });

        // Xodim chaqiruvchi tenant ga tegishligini tekshirish
        if (staff && staff.tenantId !== callerTenantId) {
            return NextResponse.json({ success: false, error: "Xodim topilmadi" }, { status: 404 });
        }

        if (!staff) {
            return NextResponse.json({ success: false, error: "Xodim topilmadi" }, { status: 404 });
        }

        if (staff.status !== "active") {
            return NextResponse.json({ success: false, error: "Xodim nofaol" }, { status: 403 });
        }

        const passwordValid = await verifyPassword(password, staff.passwordHash);

        if (!passwordValid) {
            return NextResponse.json({ success: false, error: "Parol noto'g'ri" }, { status: 401 });
        }

        // Extract printerIp stored in phone field JSON (used by all roles)
        let printerIp = "";
        let autoPrintReceipt = true;
        try { 
            const ph: any = typeof staff.phone === "string" && staff.phone.startsWith("{") 
                ? JSON.parse(staff.phone) 
                : (staff.phone || {});
            printerIp = ph.printerIp || "";
            autoPrintReceipt = ph.autoPrintReceipt !== false;
        } catch {}

        let serviceFeePct = 0;
        let meta: any = {};
        try {
            const rawMeta = staff.staffMeta;
            meta = typeof rawMeta === "string" ? JSON.parse(rawMeta) : (rawMeta ? { ...(rawMeta as any) } : {});
            if (meta.serviceFeePct !== undefined) serviceFeePct = meta.serviceFeePct;
        } catch { meta = {}; }

        let sessionToken = undefined;
        if (staff.role === "Manablog") {
            if (meta.sessionToken && !forceLogout) {
                return NextResponse.json({
                    success: false,
                    requireForce: true,
                    error: "Ushbu manablog boshqa kompyuterda ishlayapti. Rostdan ham undan chiqib ketib, bu yerda kirishni xohlaysizmi?"
                });
            }
            sessionToken = require("crypto").randomBytes(16).toString("hex");
            meta.sessionToken = sessionToken;
            await prisma.staff.update({
                where: { id: staff.id },
                data: { staffMeta: meta }
            });
        }

        let token = "";
        try {
            token = await new SignJWT({
                staffId: staff.id,
                tenantId: staff.tenantId,
                role: staff.role,
                name: staff.name,
            })
                .setProtectedHeader({ alg: "HS256" })
                .setIssuedAt()
                .setExpirationTime("30d")
                .sign(JWT_SECRET);
        } catch {}

        const safeStaff = {
            id: staff.id,
            name: staff.name,
            role: staff.role,
            branch: staff.branch,
            username: staff.username,
            permissions: staff.permissions || [],
            printerIp,
            autoPrintReceipt,
            serviceFeePct,
            sessionToken,
            token,
        };

        return NextResponse.json({
            success: true,
            staff: safeStaff,
        });

    } catch (error) {
        console.error("Staff PIN login error:", error);
        return NextResponse.json({ success: false, error: "Server xatoligi" }, { status: 500 });
    }
}
