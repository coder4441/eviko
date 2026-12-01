"use client";

import { useState, useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import { QRCodeSVG } from "qrcode.react";
import {
    QrCode, Copy, Check, ExternalLink, Printer, LayoutGrid,
    Palette, Phone, Instagram, Send, Image as ImageIcon, Save, X, RefreshCw, Upload, Trash2,
    Wifi, Layers, Sparkles
} from "lucide-react";

interface MenuSettings {
    logoUrl: string;
    phone: string;
    instagram: string;
    telegram: string;
    themeColor: string;
    wifiName?: string;
    wifiPassword?: string;
}

const PRESET_COLORS = [
    { label: "Qizil / Bordo (Rasm kabi)", value: "#881337" },
    { label: "Klassik To'q Qizil",        value: "#991b1b" },
    { label: "Yorqin Qizil",              value: "#dc2626" },
    { label: "Olov To'q Sariq",           value: "#c2410c" },
    { label: "Oltin Qahrabo",             value: "#b45309" },
    { label: "Zumrad Yashil",             value: "#14532d" },
    { label: "Chuqur Safir Ko'k",         value: "#1e3a8a" },
    { label: "Qirollik Binafshasi",       value: "#581c87" },
    { label: "Shokolad Jigarrang",        value: "#451a03" },
    { label: "Premium Qora",              value: "#0f172a" },
];

function darkenColor(hex: string, percent: number = 20): string {
    let cleanHex = (hex || "#881337").replace("#", "");
    if (cleanHex.length === 3) {
        cleanHex = cleanHex.split("").map(c => c + c).join("");
    }
    const num = parseInt(cleanHex, 16);
    if (isNaN(num)) return hex;
    const r = Math.max(0, Math.min(255, (num >> 16) - Math.round(255 * (percent / 100))));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) - Math.round(255 * (percent / 100))));
    const b = Math.max(0, Math.min(255, (num & 0x0000FF) - Math.round(255 * (percent / 100))));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function ExactA6Card({
    shopName,
    shopCode,
    logoUrl,
    tableNum,
    themeColor,
    baseUrl,
    phone,
    instagram,
    telegram,
    wifiName,
    wifiPassword,
    isPrint = false,
}: {
    shopName: string;
    shopCode: string;
    logoUrl?: string;
    tableNum: string;
    themeColor: string;
    baseUrl: string;
    phone?: string;
    instagram?: string;
    telegram?: string;
    wifiName?: string;
    wifiPassword?: string;
    isPrint?: boolean;
}) {
    const targetUrl = tableNum === "all" || !tableNum
        ? `${baseUrl}/menu/${shopCode}`
        : `${baseUrl}/menu/${shopCode}?table=${encodeURIComponent(tableNum)}`;

    const isSingleTable = tableNum && tableNum !== "all";
    const displayTable = isSingleTable ? tableNum : "1";

    const words = (shopName || "Samarqand Restaurant").trim().split(" ");
    const mainTitle = words.length > 1 ? words.slice(0, -1).join(" ") : words[0];
    const subTitle = words.length > 1 ? words[words.length - 1] : "RESTAURANT";

    const topGradient = `linear-gradient(180deg, ${themeColor} 0%, ${darkenColor(themeColor, 18)} 100%)`;

    return (
        <div
            className={`overflow-hidden flex flex-col justify-between ${
                isPrint
                    ? "a6-card-print w-[105mm] h-[148mm] bg-[#fcfbf9] border border-gray-300 shadow-none"
                    : "w-full max-w-[330px] rounded-[24px] shadow-2xl border-4 border-slate-200/90 bg-[#fcfbf9] transition-all"
            }`}
            style={{
                aspectRatio: isPrint ? undefined : "105 / 148",
                boxSizing: "border-box",
            }}
        >
            {/* TOP HEADER */}
            <div
                className="relative px-4 pt-3.5 pb-3 flex items-center justify-between text-white"
                style={{ background: topGradient }}
            >
                {/* Gold accent line */}
                <div
                    className="absolute bottom-0 left-0 right-0 h-[3px]"
                    style={{ background: "linear-gradient(90deg, #c5a059 0%, #fef08a 50%, #c5a059 100%)" }}
                />

                <div className="flex flex-col items-center justify-center flex-1 pr-3">
                    {logoUrl ? (
                        <img
                            src={logoUrl}
                            alt="Logo"
                            className="w-10 h-10 object-contain rounded-full bg-white/95 p-1 border-2 border-amber-300 shadow-sm mb-0.5"
                        />
                    ) : (
                        <div className="relative mb-0.5 flex flex-col items-center">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 p-[1.5px] shadow-sm">
                                <div className="w-full h-full rounded-full bg-[#7a1228] flex items-center justify-center border border-amber-200/40">
                                    <span className="font-serif font-black text-amber-200 text-sm tracking-wider">
                                        {shopName.charAt(0) || "S"}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    <h2 className="text-[17px] font-serif font-extrabold tracking-tight text-white leading-tight drop-shadow-sm text-center">
                        {mainTitle}
                    </h2>
                    <p className="text-[9px] font-sans font-bold tracking-[0.18em] uppercase text-amber-200/95 leading-none mt-0.5">
                        {subTitle}
                    </p>
                </div>

                {/* STOL 12 BADGE */}
                <div className="shrink-0 pl-1">
                    <div className="rounded-b-2xl px-4 pt-2.5 pb-2 text-center bg-[#fdfbf7] shadow-md border-2 border-[#d4af37] border-t-0 flex flex-col items-center justify-center min-w-[76px]">
                        <span
                            className="text-[11px] font-black tracking-widest uppercase block"
                            style={{ color: themeColor }}
                        >
                            STOL
                        </span>
                        <span
                            className="text-[34px] font-black leading-none block mt-0.5"
                            style={{
                                color: themeColor,
                                fontFamily: "system-ui, -apple-system, sans-serif",
                            }}
                        >
                            {displayTable}
                        </span>
                    </div>
                </div>
            </div>

            {/* MIDDLE (QR CODE) */}
            <div className="flex-1 flex flex-col items-center justify-center px-6 py-2.5">
                <div className="bg-white p-3.5 rounded-[22px] shadow-[0_8px_24px_rgba(0,0,0,0.08)] border border-stone-200/70 flex items-center justify-center">
                    <QRCodeSVG
                        value={targetUrl}
                        size={isPrint ? 146 : 156}
                        level="H"
                        includeMargin={false}
                    />
                </div>

                <div className="mt-2.5 text-center">
                    <p className="text-[13px] font-bold text-stone-800 leading-tight">
                        Kamerani yo'naltiring
                    </p>
                    <p className="text-[13px] font-bold text-stone-800 leading-tight">
                        va menyuni ko'ring
                    </p>
                </div>
            </div>

            {/* BOTTOM FOOTER */}
            <div className="px-5 pb-3 pt-1">
                <div className="w-full h-[1px] bg-stone-300/80 mb-2" />

                <div className="flex items-center justify-between text-[10px] font-bold text-stone-700">
                    <div className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-stone-800" />
                        <span>{phone || "+998 77 293 10 14"}</span>
                    </div>

                    <div className="flex items-center gap-1">
                        <Instagram className="w-3 h-3 text-stone-800" />
                        <span>{instagram ? instagram.replace("@", "") : "evikopos.uz"}</span>
                    </div>

                    <div className="flex items-center gap-1">
                        <Send className="w-3 h-3 text-stone-800" />
                        <span>{telegram ? telegram.replace("@", "") : "eviko_bot"}</span>
                    </div>

                    <div className="flex items-center gap-1 text-stone-800">
                        <Wifi className="w-3.5 h-3.5 text-stone-800" />
                    </div>
                </div>

                {wifiName && (
                    <div className="text-[9px] text-center text-stone-500 font-medium pt-1">
                        Wi-Fi: <b className="text-stone-800">{wifiName}</b> {wifiPassword ? `(Parol: ${wifiPassword})` : ""}
                    </div>
                )}
            </div>
        </div>
    );
}

export default function QRMenuSettings() {
    const store = useStore();

    const [selectedTable, setSelectedTable] = useState<string>("12");
    const [copied, setCopied] = useState(false);
    const [baseUrl, setBaseUrl] = useState("");
    const [shopCode, setShopCode] = useState("...");
    const [shopName, setShopName] = useState("Samarqand Restaurant");
    const [designModalOpen, setDesignModalOpen] = useState(false);
    const [savingSettings, setSavingSettings] = useState(false);
    const [printMode, setPrintMode] = useState<"single" | "all">("single");

    const [settings, setSettings] = useState<MenuSettings>({
        logoUrl: "",
        phone: "+998 77 293 10 14",
        instagram: "evikopos.uz",
        telegram: "eviko_bot",
        themeColor: "#881337",
        wifiName: "",
        wifiPassword: "",
    });

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (typeof window !== "undefined") setBaseUrl(window.location.origin);
        store.fetchSmartTables();
        fetch("/api/menu/settings")
            .then(r => r.json())
            .then(data => {
                if (data.tenant) {
                    setShopCode(data.tenant.shopCode || "EV-1234");
                    if (data.tenant.shopName) setShopName(data.tenant.shopName);
                }
                if (data.tenant?.settings || data.settings) {
                    const s = data.tenant?.settings || data.settings;
                    setSettings({
                        logoUrl:      s.logoUrl      || "",
                        phone:        s.phone        || "+998 77 293 10 14",
                        instagram:    s.instagram    || "evikopos.uz",
                        telegram:     s.telegram     || "eviko_bot",
                        themeColor:   s.themeColor   || "#881337",
                        wifiName:     s.wifiName     || "",
                        wifiPassword: s.wifiPassword || "",
                    });
                }
            })
            .catch(() => {
                if (typeof window !== "undefined") {
                    const s = localStorage.getItem("smart-active-shop");
                    if (s) setShopCode(s);
                }
            });
    }, []);

    const targetUrl = selectedTable === "all"
        ? `${baseUrl}/menu/${shopCode}`
        : `${baseUrl}/menu/${shopCode}?table=${encodeURIComponent(selectedTable)}`;

    const handleCopy = () => {
        navigator.clipboard.writeText(targetUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handlePrintSingle = () => {
        setPrintMode("single");
        setTimeout(() => window.print(), 100);
    };

    const handlePrintAll = () => {
        if (store.smartTables.length === 0) {
            alert("Stollar topilmadi! Avval 'Zal & Stol' bo'limida stollarni qo'shing.");
            return;
        }
        setPrintMode("all");
        setTimeout(() => window.print(), 100);
    };

    const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 3 * 1024 * 1024) { alert("Rasm hajmi juda katta (max 3MB)!"); return; }
        const reader = new FileReader();
        reader.onload = ev => {
            const b64 = ev.target?.result as string;
            if (b64) setSettings(p => ({ ...p, logoUrl: b64 }));
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveLogo = () => {
        setSettings(p => ({ ...p, logoUrl: "" }));
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleSaveSettings = async () => {
        setSavingSettings(true);
        try {
            const res = await fetch("/api/menu/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(settings)
            });
            const data = await res.json();
            if (res.ok) {
                if (data.tenant?.shopCode) setShopCode(data.tenant.shopCode);
                if (data.tenant?.shopName) setShopName(data.tenant.shopName);
                setDesignModalOpen(false);
                alert("✅ QR Menyu sozlamalari muvaffaqiyatli saqlandi!");
            } else {
                alert(data.error || "Saqlashda xatolik");
            }
        } catch {
            alert("Ulanishda xatolik");
        } finally {
            setSavingSettings(false);
        }
    };

    const tc = settings.themeColor || "#881337";

    return (
        <div className="space-y-6">

            <style jsx global>{`
                @media print {
                    body * {
                        visibility: hidden !important;
                    }
                    #print-area, #print-area * {
                        visibility: visible !important;
                    }
                    #print-area {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 105mm !important;
                        margin: 0 !important;
                        padding: 0 !important;
                    }
                    @page {
                        size: 105mm 148mm;
                        margin: 0mm;
                    }
                    .a6-card-print {
                        width: 105mm !important;
                        height: 148mm !important;
                        max-height: 148mm !important;
                        page-break-after: always !important;
                        break-after: page !important;
                        margin: 0 auto !important;
                        box-sizing: border-box !important;
                        overflow: hidden !important;
                    }
                }
            `}</style>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-200">
                <div>
                    <h2 className="text-xl font-black text-gray-800 flex items-center gap-2.5">
                        <QrCode className="w-5 h-5" style={{ color: tc }} />
                        QR Menyu (A6 Teybltent Standart)
                    </h2>
                    <p className="text-gray-500 text-xs mt-0.5">
                        Stollar uchun uzoqdan ko'rinadigan katta raqamli zamonaviy menyu kartochkasi.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleSaveSettings}
                        disabled={savingSettings}
                        className="px-4 py-2 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition hover:opacity-90"
                        style={{ background: tc }}
                    >
                        {savingSettings ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        Saqlash
                    </button>
                    <button
                        onClick={() => setDesignModalOpen(true)}
                        className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition"
                    >
                        <Palette className="w-3.5 h-3.5" />
                        Logo & Aloqa
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-6 space-y-5">
                    {/* Rang tanlash */}
                    <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-gray-700 uppercase tracking-wider">
                                🎨 Tepadagi Menyu Rangi
                            </span>
                            <span className="text-xs font-mono font-bold text-gray-600">{tc}</span>
                        </div>
                        <div className="grid grid-cols-5 gap-2">
                            {PRESET_COLORS.map(c => {
                                const isSelected = tc.toLowerCase() === c.value.toLowerCase();
                                return (
                                    <button
                                        key={c.value}
                                        type="button"
                                        onClick={() => setSettings(p => ({ ...p, themeColor: c.value }))}
                                        className="h-8 rounded-xl border-2 transition-all flex items-center justify-center hover:scale-105"
                                        style={{
                                            backgroundColor: c.value,
                                            borderColor: isSelected ? "#0f172a" : "transparent",
                                            boxShadow: isSelected ? "0 0 0 2px white, 0 0 0 3px " + c.value : "none",
                                        }}
                                        title={c.label}
                                    >
                                        {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                            <input
                                type="color"
                                value={tc}
                                onChange={e => setSettings(p => ({ ...p, themeColor: e.target.value }))}
                                className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                            />
                            <input
                                type="text"
                                value={tc}
                                onChange={e => {
                                    const v = e.target.value;
                                    if (/^#[0-9a-fA-F]{0,6}$/.test(v)) setSettings(p => ({ ...p, themeColor: v }));
                                }}
                                className="flex-1 bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-gray-800"
                                placeholder="#881337"
                            />
                        </div>
                    </div>

                    {/* Stol tanlash va print */}
                    <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
                        <label className="block text-xs font-bold text-gray-700">Stolni tanlang:</label>
                        <select
                            value={selectedTable}
                            onChange={(e) => setSelectedTable(e.target.value)}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800 font-bold focus:outline-none"
                        >
                            {store.smartTables.length === 0 ? (
                                <>
                                    <option value="12">Stol № 12</option>
                                    <option value="1">Stol № 1</option>
                                    <option value="2">Stol № 2</option>
                                </>
                            ) : (
                                store.smartTables.map((t) => {
                                    const n = t.name.replace(/^Stol\s*/i, "");
                                    return (
                                        <option key={t.id} value={n}>
                                            Stol № {n} ({t.zone || "Asosiy zal"})
                                        </option>
                                    );
                                })
                            )}
                        </select>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            <button
                                onClick={handlePrintSingle}
                                className="py-2.5 px-3 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition hover:opacity-90"
                                style={{ background: tc }}
                            >
                                <Printer className="w-3.5 h-3.5" />
                                № {selectedTable}-Stolni Chop Etish
                            </button>
                            <button
                                onClick={handlePrintAll}
                                className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition"
                            >
                                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                                Barcha Stollarni ({store.smartTables.length || 0} ta)
                            </button>
                        </div>
                    </div>

                    {/* Wi-Fi */}
                    <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-3.5 space-y-2">
                        <span className="text-[11px] font-bold text-blue-900 flex items-center gap-1">
                            <Wifi className="w-3 h-3 text-blue-600" /> Wi-Fi ma'lumoti
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                            <input
                                type="text"
                                placeholder="Wi-Fi Nomi"
                                value={settings.wifiName || ""}
                                onChange={e => setSettings(p => ({ ...p, wifiName: e.target.value }))}
                                className="bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800"
                            />
                            <input
                                type="text"
                                placeholder="Wi-Fi Paroli"
                                value={settings.wifiPassword || ""}
                                onChange={e => setSettings(p => ({ ...p, wifiPassword: e.target.value }))}
                                className="bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800"
                            />
                        </div>
                    </div>
                </div>

                {/* Live Preview */}
                <div className="lg:col-span-6 flex flex-col items-center">
                    <ExactA6Card
                        shopName={shopName}
                        shopCode={shopCode}
                        logoUrl={settings.logoUrl}
                        tableNum={selectedTable}
                        themeColor={tc}
                        baseUrl={baseUrl}
                        phone={settings.phone}
                        instagram={settings.instagram}
                        telegram={settings.telegram}
                        wifiName={settings.wifiName}
                        wifiPassword={settings.wifiPassword}
                        isPrint={false}
                    />
                </div>
            </div>

            {/* Print Area */}
            <div id="print-area" className="hidden">
                {printMode === "single" ? (
                    <ExactA6Card
                        shopName={shopName}
                        shopCode={shopCode}
                        logoUrl={settings.logoUrl}
                        tableNum={selectedTable}
                        themeColor={tc}
                        baseUrl={baseUrl}
                        phone={settings.phone}
                        instagram={settings.instagram}
                        telegram={settings.telegram}
                        wifiName={settings.wifiName}
                        wifiPassword={settings.wifiPassword}
                        isPrint={true}
                    />
                ) : (
                    store.smartTables.map((t) => {
                        const num = t.name.replace(/^Stol\s*/i, "");
                        return (
                            <ExactA6Card
                                key={t.id}
                                shopName={shopName}
                                shopCode={shopCode}
                                logoUrl={settings.logoUrl}
                                tableNum={num}
                                themeColor={tc}
                                baseUrl={baseUrl}
                                phone={settings.phone}
                                instagram={settings.instagram}
                                telegram={settings.telegram}
                                wifiName={settings.wifiName}
                                wifiPassword={settings.wifiPassword}
                                isPrint={true}
                            />
                        );
                    })
                )}
            </div>

            {/* Modal */}
            {designModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                            <h3 className="font-black text-gray-800">Logo & Aloqa Ma'lumotlari</h3>
                            <button onClick={() => setDesignModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase">Logotip (PNG / JPG)</label>
                            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoFileUpload} className="hidden" />
                            <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
                                {settings.logoUrl ? (
                                    <img src={settings.logoUrl} alt="Logo" className="w-12 h-12 object-contain bg-white rounded-lg p-1 border" />
                                ) : (
                                    <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center text-gray-400">
                                        <ImageIcon className="w-6 h-6" />
                                    </div>
                                )}
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold"
                                >
                                    Rasm tanlash
                                </button>
                                {settings.logoUrl && (
                                    <button type="button" onClick={handleRemoveLogo} className="text-red-500 text-xs font-bold p-1">
                                        O'chirish
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2 pt-2">
                            <label className="block text-xs font-bold text-gray-700 uppercase">Aloqa ma'lumotlari</label>
                            <input
                                type="text"
                                placeholder="Telefon raqam (+998 77 293 10 14)"
                                value={settings.phone}
                                onChange={e => setSettings({ ...settings, phone: e.target.value })}
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800"
                            />
                            <input
                                type="text"
                                placeholder="Instagram (evikopos.uz)"
                                value={settings.instagram}
                                onChange={e => setSettings({ ...settings, instagram: e.target.value })}
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800"
                            />
                            <input
                                type="text"
                                placeholder="Telegram (eviko_bot)"
                                value={settings.telegram}
                                onChange={e => setSettings({ ...settings, telegram: e.target.value })}
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-800"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                            <button onClick={() => setDesignModalOpen(false)} className="px-4 py-2 bg-gray-100 text-xs font-bold rounded-xl text-gray-600">
                                Bekor qilish
                            </button>
                            <button
                                onClick={handleSaveSettings}
                                disabled={savingSettings}
                                className="px-4 py-2 text-white text-xs font-bold rounded-xl"
                                style={{ background: tc }}
                            >
                                {savingSettings ? "Saqlanmoqda..." : "Saqlash"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
