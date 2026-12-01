"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
    Users, Building2, LogOut, LayoutDashboard, Copy, Check, 
    Sparkles, ShieldCheck, ChevronRight, Wallet, Plus, X, 
    Zap, Send, Share2, Phone 
} from "lucide-react";
import { useEffect, useState } from "react";
import { useSuperAdminStore } from "../../../lib/superAdminStore";
import Eviko3DLogo from "@/components/ui/Eviko3DLogo";

export default function AgentPortalLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { isAuthenticated, currentUser, logout } = useSuperAdminStore();
    const router = useRouter();
    const pathname = usePathname();
    const [mounted, setMounted] = useState(false);
    const [copiedRef, setCopiedRef] = useState(false);
    const [isFabOpen, setIsFabOpen] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted) return;
        if (!isAuthenticated || currentUser?.role !== "Agent") {
            router.replace("/super-admin/staff-login");
        }
    }, [mounted, isAuthenticated, currentUser, router]);

    if (!mounted || !isAuthenticated || currentUser?.role !== "Agent") {
        return null;
    }

    const handleLogout = () => {
        logout();
        router.push("/super-admin/staff-login");
    };

    const agentCode = currentUser?.agentCode || "O7444";
    const referralLink = `https://eviko.uz/login?ref=${agentCode}`;
    const pitchText = `Assalomu alaykum! EVIKO POS — O'zbekistondagi restoran, kafe va savdo nuqtalari uchun eng qulay va zamonaviy POS dasturi.\n\nSiz ham o'z biznesingizni avtomatlashtiring va 30 kun bepul sinab ko'ring!\n\nRo'yxatdan o'tish uchun havola:\n${referralLink}`;

    const handleCopyReferral = () => {
        navigator.clipboard.writeText(referralLink);
        setCopiedRef(true);
        setTimeout(() => setCopiedRef(false), 2000);
    };

    const navItems = [
        { href: "/agent-portal", label: "Asosiy", icon: LayoutDashboard },
        { href: "/agent-portal/leads", label: "Voronka", icon: Users },
        { href: "/agent-portal/tenants", label: "Do'konlar", icon: Building2 },
        { href: "/agent-portal/finance", label: "Moliya", icon: Wallet },
    ];

    return (
        <div className="agent-portal-dark min-h-screen text-slate-100 flex flex-col md:flex-row font-sans selection:bg-sky-500 selection:text-white" style={{ background: 'linear-gradient(135deg, #061329 0%, #0a1e3f 50%, #081730 100%)', color: '#f1f5f9' }}>
            {/* Desktop Sidebar */}
            <aside className="w-72 bg-[#091d38]/95 backdrop-blur-xl border-r border-[#173860] hidden md:flex flex-col flex-shrink-0 z-30 sticky top-0 h-screen">
                {/* Brand */}
                <div className="p-5 border-b border-[#173860]">
                    <Eviko3DLogo size="md" variant="dark" href="/agent-portal" />
                </div>

                {/* Agent Card */}
                <div className="p-4 mx-4 mt-4 rounded-2xl bg-gradient-to-b from-[#102d55]/90 to-[#0c2444]/80 border border-[#1d4677] relative overflow-hidden group shadow-md">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/15 rounded-full blur-2xl group-hover:bg-sky-500/25 transition-colors pointer-events-none" />
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
                            {currentUser.name ? currentUser.name[0].toUpperCase() : "A"}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-bold text-white truncate">{currentUser.name || "Agent"}</h3>
                            <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                <span>Faol agent</span>
                            </div>
                        </div>
                    </div>

                    <div className="pt-2 border-t border-[#1a3d6a] flex items-center justify-between">
                        <div>
                            <div className="text-[10px] text-blue-300/70 uppercase font-semibold">Agent Kodi</div>
                            <div className="text-sm font-black text-sky-400 font-mono tracking-wider">{agentCode}</div>
                        </div>
                        <button
                            onClick={handleCopyReferral}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                                copiedRef
                                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                    : "bg-[#13325c] hover:bg-[#194073] text-blue-100 hover:text-white border border-[#1e497e] active:scale-95"
                            }`}
                            title="Referal havola nusxalash"
                        >
                            {copiedRef ? <Check size={12} /> : <Copy size={12} />}
                            <span>{copiedRef ? "Nusxalandi!" : "Havola"}</span>
                        </button>
                    </div>
                </div>

                {/* Nav Links */}
                <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto mt-2">
                    <div className="px-3 pb-2 text-[11px] font-bold text-blue-300/60 uppercase tracking-wider">Menyu</div>
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                                    isActive
                                        ? "bg-gradient-to-r from-blue-600/30 to-sky-500/20 text-sky-300 border border-sky-400/40 shadow-sm shadow-blue-500/20"
                                        : "text-blue-200/70 hover:text-white hover:bg-[#12315d]/60"
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <Icon size={18} className={isActive ? "text-sky-300" : "text-blue-300/70"} />
                                    <span>{item.label}</span>
                                </div>
                                {isActive && <ChevronRight size={16} className="text-sky-300" />}
                            </Link>
                        );
                    })}
                </nav>

                {/* Footer / Logout */}
                <div className="p-4 border-t border-slate-800/80">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 border border-rose-500/20 transition-all active:scale-95"
                    >
                        <LogOut size={16} />
                        <span>Tizimdan chiqish</span>
                    </button>
                </div>
            </aside>

            {/* Mobile Top Header */}
            <header className="md:hidden sticky top-0 left-0 right-0 h-16 bg-[#0f172a]/95 backdrop-blur-md border-b border-slate-800 z-40 flex items-center justify-between px-4 shadow-sm">
                <Eviko3DLogo size="md" variant="dark" href="/agent-portal" />

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleCopyReferral}
                        className={`p-2 rounded-lg text-xs font-semibold transition-all ${
                            copiedRef
                                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                : "bg-slate-800 text-slate-300 border border-slate-700"
                        }`}
                        title="Havolani nusxalash"
                    >
                        {copiedRef ? <Check size={16} /> : <Copy size={16} />}
                    </button>
                    <button
                        onClick={handleLogout}
                        className="p-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20"
                        title="Chiqish"
                    >
                        <LogOut size={16} />
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 min-h-screen pb-32 md:pb-10 overflow-x-hidden">
                {children}
            </main>

            {/* ─── Mobile Floating Action Button (FAB) ─── */}
            <div className="md:hidden fixed bottom-20 right-4 z-40">
                <button
                    onClick={() => setIsFabOpen(!isFabOpen)}
                    className={`w-12 h-12 rounded-2xl text-white shadow-2xl flex items-center justify-center active:scale-90 transition-all duration-300 ${
                        isFabOpen 
                            ? "bg-rose-500 shadow-rose-500/40 rotate-45" 
                            : "bg-gradient-to-tr from-sky-500 to-indigo-600 shadow-sky-500/40"
                    }`}
                    title="Tezkor amallar"
                >
                    <Plus size={24} className="transition-transform duration-300" />
                </button>
            </div>

            {/* ─── Mobile Quick Actions Sheet (Drawer) ─── */}
            {isFabOpen && (
                <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
                    {/* Backdrop */}
                    <div 
                        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
                        onClick={() => setIsFabOpen(false)}
                    />

                    {/* Action Sheet */}
                    <div className="relative bg-slate-900 border-t border-slate-700 rounded-t-3xl p-5 shadow-2xl space-y-3 z-10 animate-in slide-in-from-bottom duration-200">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                <Sparkles size={14} className="text-amber-400" /> Tezkor Amallar
                            </span>
                            <button
                                onClick={() => setIsFabOpen(false)}
                                className="p-1 rounded-lg text-slate-400 hover:text-white"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                            {/* Action 1: Add Lead */}
                            <button
                                onClick={() => {
                                    setIsFabOpen(false);
                                    router.push("/agent-portal/leads?new=1");
                                }}
                                className="p-3 rounded-2xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700/80 flex flex-col items-start gap-1.5 text-left active:scale-95 transition-all"
                            >
                                <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center">
                                    <Plus size={16} />
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-white leading-tight">Yangi Zayavka</div>
                                    <div className="text-[10px] text-slate-400 mt-0.5">Mijoz qo'shish</div>
                                </div>
                            </button>

                            {/* Action 2: Express Tenant */}
                            <button
                                onClick={() => {
                                    setIsFabOpen(false);
                                    router.push("/agent-portal/tenants");
                                }}
                                className="p-3 rounded-2xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700/80 flex flex-col items-start gap-1.5 text-left active:scale-95 transition-all"
                            >
                                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                                    <Zap size={16} />
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-white leading-tight">Do'kon Ochish</div>
                                    <div className="text-[10px] text-slate-400 mt-0.5">Tezkor login/parol</div>
                                </div>
                            </button>

                            {/* Action 3: Telegram Share */}
                            <a
                                href={`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(pitchText)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setIsFabOpen(false)}
                                className="p-3 rounded-2xl bg-[#229ED9]/15 hover:bg-[#229ED9]/25 border border-[#229ED9]/30 flex flex-col items-start gap-1.5 text-left active:scale-95 transition-all"
                            >
                                <div className="w-8 h-8 rounded-xl bg-[#229ED9]/30 text-[#229ED9] flex items-center justify-center">
                                    <Send size={16} />
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-[#229ED9] leading-tight">Telegramda Ulashish</div>
                                    <div className="text-[10px] text-slate-400 mt-0.5">Mijozga taklif yuborish</div>
                                </div>
                            </a>

                            {/* Action 4: Copy Referral */}
                            <button
                                onClick={() => {
                                    handleCopyReferral();
                                    setTimeout(() => setIsFabOpen(false), 1200);
                                }}
                                className="p-3 rounded-2xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700/80 flex flex-col items-start gap-1.5 text-left active:scale-95 transition-all"
                            >
                                <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
                                    {copiedRef ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
                                </div>
                                <div>
                                    <div className="text-xs font-bold text-white leading-tight">
                                        {copiedRef ? "Nusxalandi!" : "Havolani Nusxalash"}
                                    </div>
                                    <div className="text-[10px] text-slate-400 mt-0.5">Agent kodi: {agentCode}</div>
                                </div>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── Mobile Bottom Navigation Bar ─── */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0f172a]/95 backdrop-blur-xl border-t border-slate-800/90 z-40 px-3 py-2 flex items-center justify-around shadow-2xl">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex flex-col items-center gap-1 py-1.5 px-3 rounded-xl transition-all duration-200 active:scale-90 ${
                                isActive 
                                    ? "bg-sky-500/15 text-sky-400 font-bold border border-sky-500/30 shadow-sm shadow-sky-500/20" 
                                    : "text-slate-400 hover:text-slate-200"
                            }`}
                        >
                            <Icon size={19} className={isActive ? "text-sky-400" : "text-slate-400"} />
                            <span className="text-[10px] tracking-tight">{item.label}</span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}

