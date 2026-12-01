"use client";

import React, { useState, useEffect, useCallback } from "react";
import { UtensilsCrossed, Camera, Wifi, Settings, User, Lock, AlertCircle, RefreshCw, CheckCircle2, ChevronRight, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { getMasterCache, saveMasterCache } from "@/lib/offlineStorage";
import WaiterQrScanner from "./WaiterQrScanner";

interface StaffMember {
    id: string;
    name: string;
    role: string;
    branch?: string;
    username?: string;
}

interface WaiterLoginViewProps {
    onLoginSuccess: (staff: any) => void;
}

export default function WaiterLoginView({ onLoginSuccess }: WaiterLoginViewProps) {
    const store = useStore();
    const [staffList, setStaffList] = useState<StaffMember[]>([]);
    const [loadingStaff, setLoadingStaff] = useState(true);
    const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
    const [pin, setPin] = useState("");
    const [pinLoading, setPinLoading] = useState(false);
    const [pinError, setPinError] = useState("");
    const [showScanner, setShowScanner] = useState(false);
    const [showIpModal, setShowIpModal] = useState(false);
    const [customIp, setCustomIp] = useState("");
    const [currentHost, setCurrentHost] = useState("");
    const [serverConnected, setServerConnected] = useState<boolean | null>(null);

    // Hozirgi kassa server manzilini aniqlash
    useEffect(() => {
        if (typeof window !== "undefined") {
            const host = window.location.host;
            setCurrentHost(host);
            setCustomIp(host);

            // Server bilan aloqani tekshirish
            fetch(`/api/ping?_t=${Date.now()}`, { signal: AbortSignal.timeout(3000) })
                .then(r => setServerConnected(r.ok))
                .catch(() => setServerConnected(false));
        }
    }, []);

    // Ofitsiantlar ro'yxatini yuklash
    const loadStaffList = useCallback(async () => {
        setLoadingStaff(true);
        // 1. Avval keshdan darhol ko'rsatish
        try {
            const cached = await getMasterCache<StaffMember[]>("staff_list");
            if (cached && cached.length > 0) {
                const waiters = cached.filter(s => s.role === "Ofitsiant" || s.role === "Kassir");
                if (waiters.length > 0) setStaffList(waiters);
            }
        } catch {}

        // 2. Serverdan yangilash
        try {
            const res = await fetch("/api/staff", { signal: AbortSignal.timeout(3500) });
            if (res.ok) {
                const data = await res.json();
                const waiters = (data.staff || []).filter(
                    (s: StaffMember) => s.role === "Ofitsiant" || s.role === "Kassir"
                );
                if (waiters.length > 0) {
                    setStaffList(waiters);
                    saveMasterCache("staff_list", data.staff).catch(() => {});
                    setServerConnected(true);
                }
            } else {
                setServerConnected(false);
            }
        } catch (e) {
            console.warn("[WaiterLoginView] Staff fetch error:", e);
            setServerConnected(false);
        } finally {
            setLoadingStaff(false);
        }
    }, []);

    useEffect(() => {
        loadStaffList();
    }, [loadStaffList]);

    // QR kod skaner qilinganda
    const handleQrScan = (decodedText: string) => {
        setShowScanner(false);
        if (!decodedText) return;

        try {
            // Matn URL shaklida bo'lsa (masalan: http://172.20.10.5:3000/mobile/waiter)
            let targetUrl = decodedText.trim();
            if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
                targetUrl = `http://${targetUrl}`;
            }

            const parsed = new URL(targetUrl);
            const scannedHost = parsed.host; // e.g. "172.20.10.5:3000"

            if (typeof window !== "undefined") {
                const currentOrigin = window.location.origin;
                const scannedOrigin = parsed.origin;

                if (currentOrigin !== scannedOrigin) {
                    // Agar ofitsiant telefoni hozir boshqa manzilda bo'lsa, monoblok manziliga o'tadi
                    localStorage.setItem("waiter_last_hub", scannedOrigin);
                    window.location.href = `${scannedOrigin}/mobile/waiter`;
                    return;
                }
            }

            // Manzil bir xil bo'lsa, qayta yuklaymiz
            loadStaffList();
            alert(`✅ Kassa bilan muvaffaqiyatli ulandi (${scannedHost})!`);
        } catch (err: any) {
            console.error("[QR Parse Err]", err);
            alert("QR kod noto'g'ri: " + decodedText);
        }
    };

    // IP ni qo'lda kiritish
    const handleConnectIp = () => {
        if (!customIp.trim()) return;
        let clean = customIp.trim();
        if (!clean.startsWith("http://") && !clean.startsWith("https://")) {
            clean = `http://${clean}`;
        }
        try {
            const parsed = new URL(clean);
            if (typeof window !== "undefined") {
                if (window.location.origin !== parsed.origin) {
                    window.location.href = `${parsed.origin}/mobile/waiter`;
                    return;
                }
            }
            setShowIpModal(false);
            loadStaffList();
        } catch {
            alert("IP manzil noto'g'ri kiritildi. Masalan: 172.20.10.5:3000");
        }
    };

    // PIN kodni tekshirish
    const handlePinSubmit = async (val?: string) => {
        const pinToTest = val || pin;
        if (!selectedStaff || !pinToTest.trim()) return;

        setPinLoading(true);
        setPinError("");

        try {
            const res = await fetch("/api/auth/staff-pin", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ staffId: selectedStaff.id, password: pinToTest }),
                signal: AbortSignal.timeout(3000),
            });
            const data = await res.json();

            if (data.success && data.staff) {
                // PIN ni oflayn keshga saqlash
                try {
                    const pins = await getMasterCache<Record<string, string>>("staff_pins") || {};
                    pins[selectedStaff.id] = pinToTest.trim();
                    saveMasterCache("staff_pins", pins).catch(() => {});
                } catch {}

                store.setKassirSession(data.staff);
                onLoginSuccess(data.staff);
            } else {
                setPinError(data.error || "PIN kod noto'g'ri");
                setPin("");
            }
        } catch {
            // Oflayn PIN tekshirish
            try {
                const pins = await getMasterCache<Record<string, string>>("staff_pins") || {};
                const savedPin = pins[selectedStaff.id];
                if (savedPin && savedPin === pinToTest.trim()) {
                    const offlineStaff = {
                        id: selectedStaff.id,
                        name: selectedStaff.name,
                        role: selectedStaff.role,
                        branch: selectedStaff.branch || "Asosiy",
                        permissions: ["zal", "delivery", "takeaway"],
                        token: "OFFLINE_WAITER_TOKEN",
                    };
                    store.setKassirSession(offlineStaff);
                    onLoginSuccess(offlineStaff);
                    return;
                }
            } catch {}
            setPinError("Tarmoq xatosi yoki oflayn PIN mos kelmadi");
            setPin("");
        } finally {
            setPinLoading(false);
        }
    };

    const handlePinKey = (k: string) => {
        if (pinLoading) return;
        setPinError("");
        if (k === "C") {
            setPin("");
        } else if (k === "del") {
            setPin(p => p.slice(0, -1));
        } else if (pin.length < 6) {
            const next = pin + k;
            setPin(next);
            if (next.length === 4) {
                handlePinSubmit(next);
            }
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white flex flex-col justify-between p-4 max-w-md mx-auto relative select-none">
            {/* ── TOP BAR: Connection & QR Scanner Trigger ── */}
            <div className="flex items-center justify-between pt-2 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shadow-inner">
                        <UtensilsCrossed size={20} />
                    </div>
                    <div>
                        <h1 className="font-black text-base tracking-tight flex items-center gap-1.5">
                            EVIKO <span className="text-blue-400">Waiter</span>
                        </h1>
                        {/* Server IP Badge */}
                        <div
                            onClick={() => setShowIpModal(true)}
                            className="flex items-center gap-1.5 text-[11px] font-mono cursor-pointer transition-opacity hover:opacity-80"
                        >
                            <span className={`w-2 h-2 rounded-full ${serverConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
                            <span className="text-slate-300 font-bold truncate max-w-[150px]">{currentHost || "Kassa ulanmagan"}</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-1.5">
                    {/* QR Scan Button */}
                    <button
                        onClick={() => setShowScanner(true)}
                        className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-500 active:scale-95 rounded-xl font-bold text-xs text-white shadow-md shadow-blue-600/30 transition-all border border-blue-400/40"
                        title="Monoblok QR kodini skanerlash"
                    >
                        <Camera size={15} />
                        <span>Skaner</span>
                    </button>

                    {/* IP Settings */}
                    <button
                        onClick={() => setShowIpModal(true)}
                        className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-slate-300 transition-all"
                        title="Kassa IP sozlamalari"
                    >
                        <Settings size={15} />
                    </button>
                </div>
            </div>

            {/* ── CENTER: Staff Selection or PIN Keypad ── */}
            <div className="flex-1 flex flex-col justify-center py-6">
                {!selectedStaff ? (
                    <div>
                        <div className="text-center mb-6">
                            <h2 className="text-xl font-black text-white tracking-tight">Xodimingizni tanlang</h2>
                            <p className="text-xs text-slate-400 mt-1">Buyurtma olish uchun ismingiz ustiga bosing</p>
                        </div>

                        {loadingStaff ? (
                            <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-400">
                                <RefreshCw size={26} className="animate-spin text-blue-400" />
                                <p className="text-xs font-semibold">Ofitsiantlar yuklanmoqda...</p>
                            </div>
                        ) : staffList.length === 0 ? (
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center">
                                <AlertCircle size={32} className="mx-auto text-amber-400 mb-2" />
                                <p className="text-sm font-bold text-white mb-1">Ofitsiantlar topilmadi</p>
                                <p className="text-xs text-slate-400 mb-4">
                                    Kassa kompyuteriga ulanganingizni tekshiring yoki QR kodni skanerlang.
                                </p>
                                <button
                                    onClick={() => setShowScanner(true)}
                                    className="w-full py-3 bg-blue-600 rounded-xl font-bold text-xs text-white flex items-center justify-center gap-2"
                                >
                                    <Camera size={16} /> Kassani QR orqali ulash
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-3 max-h-[55vh] overflow-y-auto pr-1">
                                {staffList.map((s, idx) => {
                                    const colors = [
                                        "from-blue-600 to-indigo-700",
                                        "from-emerald-600 to-teal-700",
                                        "from-violet-600 to-purple-700",
                                        "from-amber-600 to-orange-700",
                                    ];
                                    const grad = colors[idx % colors.length];

                                    return (
                                        <button
                                            key={s.id}
                                            onClick={() => {
                                                setSelectedStaff(s);
                                                setPin("");
                                                setPinError("");
                                            }}
                                            className="relative flex flex-col items-center justify-center p-4 rounded-2xl bg-white/5 hover:bg-white/10 active:scale-95 border border-white/10 hover:border-blue-400/50 transition-all text-center group shadow-md"
                                        >
                                            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${grad} flex items-center justify-center font-black text-xl text-white shadow-lg mb-2.5`}>
                                                {s.name.charAt(0).toUpperCase()}
                                            </div>
                                            <p className="font-black text-sm text-white line-clamp-1 group-hover:text-blue-300">
                                                {s.name}
                                            </p>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                                                {s.role}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                ) : (
                    /* ── PIN KEYPAD ── */
                    <div className="flex flex-col items-center max-w-xs mx-auto w-full animate-in fade-in zoom-in-95 duration-150">
                        <button
                            onClick={() => { setSelectedStaff(null); setPin(""); setPinError(""); }}
                            className="self-start text-xs text-blue-400 font-bold mb-3 flex items-center gap-1 active:opacity-70"
                        >
                            ← Boshqa xodim
                        </button>

                        <div className="text-center mb-4">
                            <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center font-black text-2xl text-white shadow-xl mx-auto mb-2 border border-blue-400/40">
                                {selectedStaff.name.charAt(0).toUpperCase()}
                            </div>
                            <h3 className="font-black text-lg text-white">{selectedStaff.name}</h3>
                            <p className="text-xs text-slate-400">PIN kodingizni kiriting</p>
                        </div>

                        {/* PIN dots */}
                        <div className="flex items-center gap-3 my-3">
                            {[0, 1, 2, 3].map(i => (
                                <div
                                    key={i}
                                    className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-150 ${
                                        pin.length > i
                                            ? "bg-blue-400 border-blue-400 scale-110 shadow-[0_0_12px_rgba(96,165,250,0.8)]"
                                            : "border-slate-600 bg-transparent"
                                    }`}
                                />
                            ))}
                        </div>

                        {pinError && (
                            <p className="text-xs font-bold text-red-400 mb-2 animate-bounce">{pinError}</p>
                        )}

                        {/* Keypad */}
                        <div className="grid grid-cols-3 gap-2.5 w-full mt-2">
                            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "del"].map(k => (
                                <button
                                    key={k}
                                    onClick={() => handlePinKey(k)}
                                    disabled={pinLoading}
                                    className={`h-14 rounded-2xl font-black text-lg flex items-center justify-center transition-all active:scale-90 ${
                                        k === "C"
                                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/30 text-sm"
                                            : k === "del"
                                            ? "bg-slate-800 text-slate-300 border border-slate-700 text-sm"
                                            : "bg-white/10 hover:bg-white/15 text-white border border-white/10 shadow-sm"
                                    }`}
                                >
                                    {k === "del" ? "⌫" : k}
                                </button>
                            ))}
                        </div>

                        {pinLoading && (
                            <div className="mt-3 flex items-center gap-2 text-xs font-bold text-blue-400">
                                <RefreshCw size={14} className="animate-spin" />
                                <span>Tekshirilmoqda...</span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* ── FOOTER: Wi-Fi Help ── */}
            <div className="pt-3 border-t border-white/10 text-center">
                <p className="text-[11px] text-slate-500">
                    Kassa va telefoningiz <strong>bir xil Wi-Fi tarmog&apos;ida</strong> bo&apos;lishi kerak.
                </p>
            </div>

            {/* ── QR SCANNER MODAL ── */}
            {showScanner && (
                <WaiterQrScanner
                    onScan={handleQrScan}
                    onClose={() => setShowScanner(false)}
                />
            )}

            {/* ── MANUAL IP MODAL ── */}
            {showIpModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowIpModal(false)}>
                    <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-3xl p-5 shadow-2xl" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-black text-base text-white flex items-center gap-2">
                                <Settings size={18} className="text-blue-400" /> Kassa IP Manzili
                            </h3>
                            <button onClick={() => setShowIpModal(false)} className="text-slate-400 hover:text-white">
                                <X size={18} />
                            </button>
                        </div>

                        <p className="text-xs text-slate-400 mb-3">
                            Monoblokning lokal Wi-Fi IP manzilini kiriting (masalan: <code>172.20.10.5:3000</code>):
                        </p>

                        <input
                            type="text"
                            value={customIp}
                            onChange={e => setCustomIp(e.target.value)}
                            placeholder="172.20.10.5:3000"
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm font-mono text-white mb-4 outline-none focus:border-blue-500"
                        />

                        <div className="flex gap-2">
                            <button
                                onClick={() => { setShowIpModal(false); setShowScanner(true); }}
                                className="flex-1 py-3 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 flex items-center justify-center gap-1.5"
                            >
                                <Camera size={14} /> QR Skaner
                            </button>
                            <button
                                onClick={handleConnectIp}
                                className="flex-1 py-3 rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-500 shadow-md shadow-blue-600/30"
                            >
                                Ulanish
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

