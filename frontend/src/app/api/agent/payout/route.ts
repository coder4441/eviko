export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/backend/db";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { agentCode, amount, cardNumber, cardHolder, phone } = body;

        if (!agentCode || !amount || !cardNumber) {
            return NextResponse.json({ error: "Barcha maydonlarni to'ldiring!" }, { status: 400 });
        }

        // Verify agent exists
        const agent = await prisma.platformUser.findFirst({
            where: { agentCode }
        });

        if (!agent) {
            return NextResponse.json({ error: "Agent topilmadi!" }, { status: 404 });
        }

        // Log payout request
        console.log(`[PAYOUT REQUEST] Agent: ${agent.name} (${agentCode}), Amount: ${amount} UZS, Card: ${cardNumber}, Holder: ${cardHolder}`);

        return NextResponse.json({
            success: true,
            message: "So'rov muvaffaqiyatli qabul qilindi. Tez orada adminlar tomonidan kartangizga o'tkazib beriladi.",
            payout: {
                id: "PO-" + Math.floor(100000 + Math.random() * 900000),
                agentCode,
                amount,
                cardNumber: cardNumber.slice(0, 4) + " **** **** " + cardNumber.slice(-4),
                cardHolder,
                status: "processing",
                createdAt: new Date().toISOString()
            }
        });
    } catch (error: any) {
        console.error("Payout request error:", error);
        return NextResponse.json({ error: error.message || "Server xatosi" }, { status: 500 });
    }
}
