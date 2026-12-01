"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    Bell, Globe, ChevronDown, Search, LogOut,
    Building2, Check, Settings, Eye, EyeOff, X, Lock, KeyRound, CheckCircle2, AlertCircle, Printer,
    Trash2, AlertTriangle, ShieldAlert, Menu, LayoutGrid, CreditCard, UtensilsCrossed, Tv, Smartphone,
    Bike, Warehouse, CalendarCheck, Package, ShoppingBag, BarChart3, Users, DollarSign, QrCode, Star
} from "lucide-react";
import { useLang } from "@/lib/LangContext";
import { useFrontendStore } from "@/lib/frontend/store";
import { mockBranches } from "@/lib/mockData";
import clsx from "clsx";
import Eviko3DLogo from "@/components/ui/Eviko3DLogo";

const languages = [
    { code: "uz", label: "O'zbekcha", flag: "🇺🇿" },
    { code: "ru", label: "Русский", flag: "🇷🇺" },
    { code: "en", label: "English", flag: "🇬🇧" },
] as const;

type AppNotification = {
    id: number;
    type: "alert" | "info" | "warning" | "success";
    title: string;
    desc: string;
    time: string;
};

// ─── MAIN HEADER ──────────────────────────────────────────────────────────────
export default function Header({ onMobileMenuOpen }: { onMobileMenuOpen?: () => void }) {
    const { lang, setLang } = useLang();
    const { user } = useFrontendStore();
    const [showLang, setShowLang] = useState(false);
    const [showNotif, setShowNotif] = useState(false);
    const [showModules, setShowModules] = useState(false);
    const [selectedBranch, setSelectedBranch] = useState(mockBranches[0]);
    const [showBranch, setShowBranch] = useState(false);
    const [notifications, setNotifications] = useState<AppNotification[]>([]);

    const settings = user?.tenant?.settings || {};
    const useMultiBranch = settings.useMultiBranch ?? false;

    useEffect(() => {
        let mounted = true;
        const fetchNotifs = async () => {
            try {
                const res = await fetch("/api/eviko/notifications");
                if (res.ok) {
                    const data = await res.json();
                    if (mounted && data.notifications) setNotifications(data.notifications);
                }
            } catch {}
        };
        fetchNotifs();
        const interval = setInterval(fetchNotifs, 120000); // 2 daqiqada yangilanadi
        return () => { mounted = false; clearInterval(interval); };
    }, [user?.id]); // showNotif olib tashlandi — har ochilganda re-subscribe bo'lmas uchun


    return (
        <>
            <header className="h-16 flex items-center justify-between px-4 md:px-6 bg-surface-card border-b border-surface-border flex-shrink-0 relative shadow-sm">
                {/* Center: Logo (Absolute) with 3D Animated Icon */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center">
                    <Eviko3DLogo size="sm" />
                </div>
                {/* Left: Hamburger (mobile) + Branch selector + Search */}
                <div className="flex items-center gap-2 md:gap-4">
                    {/* Mobile hamburger */}
                    <button
                        onClick={onMobileMenuOpen}
                        className="md:hidden p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-surface-elevated transition-all"
                        aria-label="Menyu"
                    >
                        <Menu size={20} />
                    </button>
                    {/* Branch selector */}
                    {useMultiBranch && (
                        <div className="relative">
                            <button
                                onClick={() => { setShowBranch(!showBranch); setShowLang(false); setShowNotif(false); }}
                                className="flex items-center gap-2 bg-surface-elevated px-3 py-2 rounded-xl border border-surface-border hover:border-brand-500/50 transition-all text-sm text-slate-200"
                            >
                                <Building2 size={15} className="text-brand-400" />
                                <span className="max-w-[140px] truncate">{selectedBranch.name}</span>
                                <ChevronDown size={14} className="text-slate-400" />
                            </button>
                            {showBranch && (
                                <div className="absolute top-full mt-2 left-0 w-56 glass-card shadow-card py-1 z-50 animate-fade-in">
                                    {mockBranches.map(b => (
                                        <button
                                            key={b.id}
                                            onClick={() => { setSelectedBranch(b); setShowBranch(false); }}
                                            className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-slate-200 hover:bg-surface-elevated transition-colors"
                                        >
                                            <span>{b.name}</span>
                                            {selectedBranch.id === b.id && <Check size={14} className="text-brand-400" />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Search */}
                    <div className="relative hidden md:flex items-center">
                        <Search size={15} className="absolute left-3 text-slate-500" />
                        <input
                            type="text"
                            placeholder="Qidirish..."
                            className="bg-surface-elevated border border-surface-border rounded-xl pl-9 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500/50 w-56 transition-all"
                        />
                    </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2">

                    {/* Barcha modullar (App Launcher Grid) */}
                    <div className="relative">
                        <button
                            onClick={() => { setShowModules(!showModules); setShowLang(false); setShowNotif(false); setShowBranch(false); }}
                            className={clsx(
                                "p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-surface-elevated transition-all border border-surface-border",
                                showModules && "bg-surface-elevated text-blue-600 border-blue-300"
                            )}
                            title="Barcha bo'limlar va modullar"
                        >
                            <LayoutGrid size={18} />
                        </button>
                        {showModules && (
                            <div className="absolute top-full mt-2 right-0 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/90 p-3 z-50 animate-fade-in">
                                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                                    <p className="text-xs font-black text-slate-800 uppercase tracking-wider">
                                        EVIKO Bo'limlari
                                    </p>
                                    <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                                        Tezkor o'tish
                                    </span>
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    <Link
                                        href="/eviko/qr-menu"
                                        onClick={() => setShowModules(false)}
                                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-rose-50/70 hover:bg-rose-100/70 text-rose-700 border border-rose-100 transition-all text-center group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                            <QrCode size={16} />
                                        </div>
                                        <span className="text-[11px] font-bold leading-tight">QR Menyu</span>
                                    </Link>

                                    <Link
                                        href="/kds"
                                        onClick={() => setShowModules(false)}
                                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 text-amber-700 border border-amber-100 transition-all text-center group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                            <UtensilsCrossed size={16} />
                                        </div>
                                        <span className="text-[11px] font-bold leading-tight">KDS Oshxona</span>
                                    </Link>

                                    <Link
                                        href="/tv"
                                        onClick={() => setShowModules(false)}
                                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-purple-50/70 hover:bg-purple-100/70 text-purple-700 border border-purple-100 transition-all text-center group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                            <Tv size={16} />
                                        </div>
                                        <span className="text-[11px] font-bold leading-tight">TV Monitor</span>
                                    </Link>

                                    <Link
                                        href="/mobile/waiter"
                                        onClick={() => setShowModules(false)}
                                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-700 border border-emerald-100 transition-all text-center group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                            <Smartphone size={16} />
                                        </div>
                                        <span className="text-[11px] font-bold leading-tight">Ofitsiant</span>
                                    </Link>

                                    <Link
                                        href="/eviko/feedback"
                                        onClick={() => setShowModules(false)}
                                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 text-amber-700 border border-amber-100 transition-all text-center group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                            <Star size={16} />
                                        </div>
                                        <span className="text-[11px] font-bold leading-tight">Fikrlar</span>
                                    </Link>

                                    <Link
                                        href="/eviko/yetkazish"
                                        onClick={() => setShowModules(false)}
                                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-cyan-50/70 hover:bg-cyan-100/70 text-cyan-700 border border-cyan-100 transition-all text-center group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-cyan-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                            <Bike size={16} />
                                        </div>
                                        <span className="text-[11px] font-bold leading-tight">Dostavka</span>
                                    </Link>

                                    <Link
                                        href="/eviko/ombor/qoldiqlar"
                                        onClick={() => setShowModules(false)}
                                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-all text-center group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-slate-700 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                            <Warehouse size={16} />
                                        </div>
                                        <span className="text-[11px] font-bold leading-tight">Ombor</span>
                                    </Link>

                                    <Link
                                        href="/eviko/reports"
                                        onClick={() => setShowModules(false)}
                                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-rose-50/70 hover:bg-rose-100/70 text-rose-700 border border-rose-100 transition-all text-center group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                            <BarChart3 size={16} />
                                        </div>
                                        <span className="text-[11px] font-bold leading-tight">Hisobotlar</span>
                                    </Link>

                                    <Link
                                        href="/settings"
                                        onClick={() => setShowModules(false)}
                                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-all text-center group"
                                    >
                                        <div className="w-8 h-8 rounded-lg bg-slate-600 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                            <Settings size={16} />
                                        </div>
                                        <span className="text-[11px] font-bold leading-tight">Sozlamalar</span>
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Language */}
                    <div className="relative">
                        <button
                            onClick={() => { setShowLang(!showLang); setShowNotif(false); setShowBranch(false); }}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-surface-elevated transition-all text-sm border border-surface-border"
                        >
                            <Globe size={15} />
                            <span>{languages.find(l => l.code === lang)?.flag}</span>
                            <span className="uppercase text-xs font-medium">{lang}</span>
                        </button>
                        {showLang && (
                            <div className="absolute top-full mt-2 right-0 w-44 glass-card shadow-card py-1 z-50 animate-fade-in">
                                {languages.map(l => (
                                    <button
                                        key={l.code}
                                        onClick={() => { setLang(l.code); setShowLang(false); }}
                                        className={clsx(
                                            "w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-surface-elevated transition-colors",
                                            lang === l.code ? "text-brand-400" : "text-slate-200"
                                        )}
                                    >
                                        <span>{l.flag} {l.label}</span>
                                        {lang === l.code && <Check size={14} />}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Notifications */}
                    <div className="relative">
                        <button
                            onClick={() => { setShowNotif(!showNotif); setShowLang(false); setShowBranch(false); }}
                            className="relative p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-surface-elevated transition-all"
                        >
                            <Bell size={18} />
                            {notifications.length > 0 && (
                                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-danger"></span>
                            )}
                        </button>
                        {showNotif && (
                            <div className="absolute top-full mt-2 right-0 w-80 glass-card shadow-card py-2 z-50 animate-fade-in max-h-96 overflow-y-auto">
                                <p className="px-4 pb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-surface-border">
                                    Bildirishnomalar
                                </p>
                                {notifications.length === 0 ? (
                                    <div className="py-8 text-center text-slate-400 text-sm">Bildirishnomalar yo'q 🎉</div>
                                ) : (
                                    notifications.map(n => (
                                        <div key={n.id} className="px-4 py-3 hover:bg-surface-elevated transition-colors cursor-pointer border-b border-surface-border last:border-0 opacity-90 blur-0">
                                            <div className="flex items-start justify-between">
                                                <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                                                    {n.type === 'alert' && <AlertCircle size={14} className="text-danger flex-shrink-0" />}
                                                    {n.type === 'info' && <Bell size={14} className="text-brand-500 flex-shrink-0" />}
                                                    {n.title}
                                                </p>
                                                {n.time && <p className="text-[10px] whitespace-nowrap text-slate-400 font-semibold">{n.time === "Doimiy" ? n.time : `${n.time} oldin`}</p>}
                                            </div>
                                            <p className="text-[11px] font-semibold text-slate-500 mt-0.5 leading-snug">{n.desc}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>

                </div>
            </header>
        </>
    );
}
