export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import os from "os";

export async function GET() {
    try {
        const interfaces = os.networkInterfaces();
        const ips: string[] = [];
        const details: Array<{ name: string; address: string }> = [];

        for (const [name, ifaceList] of Object.entries(interfaces)) {
            if (!ifaceList) continue;
            for (const iface of ifaceList) {
                if (iface.family === "IPv4" && !iface.internal) {
                    details.push({ name, address: iface.address });
                    if (!ips.includes(iface.address)) {
                        ips.push(iface.address);
                    }
                }
            }
        }
        const primaryIp = ips.length > 0 ? ips[0] : "127.0.0.1";
        return NextResponse.json({
            ok: true,
            ips, // string[]
            details,
            primaryIp,
            port: 3000,
            waiterUrl: `http://${primaryIp}:3000/mobile/waiter`,
            posUrl: `http://${primaryIp}:3000/eviko-pos`,
        });
    } catch (e: any) {
        return NextResponse.json({ ok: false, error: e?.message }, { status: 500 });
    }
}

