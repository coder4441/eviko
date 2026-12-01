import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Joriy versiya va yuklab olish manzili
const CURRENT_VERSION = "2.2.0";
const DOWNLOAD_BASE = process.env.NEXT_PUBLIC_APP_URL || "https://eviko.uz";

export async function GET() {
    return NextResponse.json({
        version: CURRENT_VERSION,
        downloadUrl: `${DOWNLOAD_BASE}/downloads/EVIKO-POS-Setup.exe`,
        releaseNotes: [
            "Yangi Offline Rejim: internet o'chsa ham savdo va chek chiqarish to'xtamaydi",
            "Avtomatik fon sinxronizatsiyasi: internet qaytishi bilan cheklar bulutga yuklanadi",
            "To'g'ridan-to'g'ri LAN/USB termal printer drayveri integratsiyasi",
            "Tezkor kesh va oq ekran (crash) himoyasi",
        ],
        minVersion: "2.0.0",
        forceUpdate: false, // Eskisi ham to'liq ishlashda davom etadi
        publishedAt: "2026-10-20T12:00:00Z",
    });
}
