"use client";

import { useSuperAdminStore } from "../../../lib/superAdminStore";
import { useAgentStore } from "../../../lib/agentStore";
import { 
    Users, Building2, Plus, ArrowRight, Wallet, User as UserIcon, 
    Phone as PhoneIcon, MapPin, Key, X, ClipboardList, Send, Copy, 
    Check, PhoneCall, MessageCircle, TrendingUp, Award, Target, Sparkles, ExternalLink 
} from "lucide-react";
import { PhoneInput } from "@/components/ui/PhoneInput";
import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";

export default function AgentDashboard() {
    const { currentUser, isAuthenticated } = useSuperAdminStore();
    const { leads, tenants, fetchLeads, fetchTenants, addLead, isLoading } = useAgentStore();
    const router = useRouter();
    const [mounted, setMounted] = useState(false);

    // Copy states
    const [copiedRef, setCopiedRef] = useState(false);
    const [copiedPitch, setCopiedPitch] = useState(false);

    // New Tenant Modal States
    const [isAddTenantOpen, setIsAddTenantOpen] = useState(false);
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError] = useState("");
    const [formState, setFormState] = useState({
        shopName: "",
        ownerName: "",
        phone: "+998",
        address: "",
        adminPassword: "",
    });

    // Tenant Creation Success Modal State
    const [createdTenantData, setCreatedTenantData] = useState<{
        shopName: string;
        shopCode: string;
        phone: string;
        adminPassword: string;
    } | null>(null);

    // New Lead Modal States
    const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);
    const [leadFormLoading, setLeadFormLoading] = useState(false);
    const [leadFormError, setLeadFormError] = useState("");
    const [leadForm, setLeadForm] = useState({
        businessName: "", ownerName: "", phone: "+998", address: "", notes: ""
    });

    // Funnel Filter
    const [activeFunnelStage, setActiveFunnelStage] = useState<string | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted) return;
        if (!isAuthenticated || currentUser?.role !== "Agent") {
            router.push("/super-admin/staff-login");
        } else if (currentUser?.agentCode) {
            fetchLeads(currentUser.agentCode);
            fetchTenants(currentUser.agentCode);
        }
    }, [isAuthenticated, mounted, router, currentUser, fetchLeads, fetchTenants]);

    const agentCode = currentUser?.agentCode || "O7444";
    const referralLink = `https://eviko.uz/login?ref=${agentCode}`;
    const pitchText = `Assalomu alaykum! Biznesingizni (restoran, kafe yoki savdo nuqtangizni) zamonaviy va qulay EVIKO POS tizimi orqali avtomatlashtiring. Sinab ko'rish uchun maxsus havola: ${referralLink}`;

    // Calculations
    const totalLeads = leads.length;
    const activeTenants = tenants.length;
    const convertedCount = leads.filter(l => l.status === "converted").length;
    const conversionRate = totalLeads > 0 ? Math.round((activeTenants / totalLeads) * 100) : 0;
    
    // Monthly commission calculation: 100,000 UZS per active tenant
    const commissionPerTenant = 100000;
    const monthlyBonus = activeTenants * commissionPerTenant;

    // Monthly Target (e.g. 10 shops target)
    const monthlyTarget = 10;
    const targetProgress = Math.min(Math.round((activeTenants / monthlyTarget) * 100), 100);

    // Funnel Counts
    const funnelStages = useMemo(() => [
        { key: "new", label: "Yangi", count: leads.filter(l => l.status === "new").length, color: "from-blue-500 to-sky-400" },
        { key: "contacted", label: "Muzokara", count: leads.filter(l => l.status === "contacted").length, color: "from-yellow-500 to-amber-400" },
        { key: "interested", label: "Demo", count: leads.filter(l => l.status === "interested").length, color: "from-purple-500 to-indigo-400" },
        { key: "trial", label: "Sinovda", count: leads.filter(l => l.status === "trial").length, color: "from-cyan-500 to-teal-400" },
        { key: "converted", label: "Mijoz bo'ldi", count: leads.filter(l => l.status === "converted").length, color: "from-emerald-500 to-green-400" },
    ], [leads]);

    const filteredLeads = useMemo(() => {
        if (!activeFunnelStage) return leads;
        return leads.filter(l => l.status === activeFunnelStage);
    }, [leads, activeFunnelStage]);

    // Handle Quick Copy
    const copyReferral = () => {
        navigator.clipboard.writeText(referralLink);
        setCopiedRef(true);
        setTimeout(() => setCopiedRef(false), 2000);
    };

    const copyPitch = () => {
        navigator.clipboard.writeText(pitchText);
        setCopiedPitch(true);
        setTimeout(() => setCopiedPitch(false), 2000);
    };

    // Pre-fill Tenant Modal from Lead
    const handleConvertLead = (lead: any) => {
        setFormState({
            shopName: lead.businessName || "",
            ownerName: lead.ownerName || "",
            phone: lead.phone || "+998",
            address: lead.address || "",
            adminPassword: "eviko" + Math.floor(1000 + Math.random() * 9000),
        });
        setIsAddTenantOpen(true);
    };

    const handleAddTenant = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormLoading(true);
        setFormError("");

        try {
            const digits = formState.phone.replace(/\D/g, "");
            const normalizedPhone = digits.length >= 9 ? "+998" + digits.slice(-9) : formState.phone;

            const body = {
                ...formState,
                phone: normalizedPhone,
                adminUsername: digits.slice(-9),
                plan: "pro",
                settings: { subscriptionDays: 30, planPrice: 300000 },
                status: "active",
                agentCode: currentUser.agentCode
            };

            const res = await fetch("/api/super-admin/tenants", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Tashkilot yaratishda xatolik");

            // Show success details modal
            setCreatedTenantData({
                shopName: formState.shopName,
                shopCode: data.tenant?.shopCode || "SHOP",
                phone: normalizedPhone,
                adminPassword: formState.adminPassword,
            });

            setIsAddTenantOpen(false);
            setFormState({ shopName: "", ownerName: "", phone: "+998", address: "", adminPassword: "" });
            fetchTenants(currentUser.agentCode);
        } catch (err: any) {
            setFormError(err.message);
        } finally {
            setFormLoading(false);
        }
    };

    const handleAddLead = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser?.agentCode) return;
        setLeadFormLoading(true);
        setLeadFormError("");
        try {
            const digits = leadForm.phone.replace(/\D/g, "");
            const normalizedPhone = digits.length >= 9 ? "+998" + digits.slice(-9) : leadForm.phone;

            await addLead({
                agentCode: currentUser.agentCode,
                businessName: leadForm.businessName,
                ownerName: leadForm.ownerName,
                phone: normalizedPhone,
                address: leadForm.address,
                status: "new",
                notes: leadForm.notes,
                nextContactDate: null
            });
            setIsAddLeadOpen(false);
            setLeadForm({ businessName: "", ownerName: "", phone: "+998", address: "", notes: "" });
            fetchLeads(currentUser.agentCode);
        } catch (err: any) {
            setLeadFormError(err.message || "Xatolik yuz berdi");
        } finally {
            setLeadFormLoading(false);
        }
    };

    if (!mounted || !isAuthenticated || currentUser?.role !== "Agent") return null;

    return (
        <div className="p-4 md:p-8 space-y-8 max-w-7xl mx-auto">
            {/* ─── Header & Action Bar ─── */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-gradient-to-r from-slate-900/90 via-slate-800/80 to-slate-900/90 p-6 rounded-3xl border border-slate-700/60 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
                
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center gap-1.5">
                            <Sparkles size={13} /> Rasmiy Agent Portali
                        </span>
                        <span className="text-xs text-slate-400 font-mono">ID: {agentCode}</span>
                    </div>
                    <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                        Xush kelibsiz, {currentUser.name}! 👋
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                        Bugun yangi mijozlarni jalb qilish va oylik daromadingizni oshirish vaqti!
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                    <button
                        onClick={copyPitch}
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-slate-200 border border-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
                        title="Telegram uchun tayyor taklif xabari"
                    >
                        {copiedPitch ? <Check size={16} className="text-emerald-400" /> : <Send size={16} className="text-sky-400" />}
                        <span>{copiedPitch ? "Matn nusxalandi!" : "Taklif matni"}</span>
                    </button>

                    <button
                        onClick={() => setIsAddLeadOpen(true)}
                        className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2 border border-slate-600/80 transition-all active:scale-95 shadow-sm"
                    >
                        <Plus size={18} className="text-sky-400" />
                        <span>Zayavka qo'shish</span>
                    </button>

                    <button
                        onClick={() => {
                            setFormState({
                                shopName: "",
                                ownerName: "",
                                phone: "+998",
                                address: "",
                                adminPassword: "eviko" + Math.floor(1000 + Math.random() * 9000),
                            });
                            setIsAddTenantOpen(true);
                        }}
                        className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-sky-500/25 active:scale-95 transition-all"
                    >
                        <Building2 size={18} />
                        <span>Yangi Do'kon Ochish</span>
                    </button>
                </div>
            </div>

            {/* ─── KPI Metric Cards ─── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {/* 1. Leads */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition-all">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Potensial Mijozlar</span>
                        <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                            <Users size={18} />
                        </div>
                    </div>
                    <div className="text-3xl font-black text-white">{isLoading ? "..." : totalLeads}</div>
                    <div className="mt-2 text-xs text-slate-500 flex items-center justify-between">
                        <span>Zayavkalar soni</span>
                        <Link href="/agent-portal/leads" className="text-purple-400 font-semibold hover:underline flex items-center gap-1">
                            Barchasi <ArrowRight size={11} />
                        </Link>
                    </div>
                </div>

                {/* 2. Active Tenants */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition-all">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ulangan Do'konlar</span>
                        <div className="w-9 h-9 rounded-xl bg-sky-500/10 flex items-center justify-center text-sky-400">
                            <Building2 size={18} />
                        </div>
                    </div>
                    <div className="text-3xl font-black text-sky-400">{isLoading ? "..." : activeTenants}</div>
                    <div className="mt-2 text-xs text-slate-500 flex items-center justify-between">
                        <span>Faol tashkilotlar</span>
                        <Link href="/agent-portal/tenants" className="text-sky-400 font-semibold hover:underline flex items-center gap-1">
                            Ko'rish <ArrowRight size={11} />
                        </Link>
                    </div>
                </div>

                {/* 3. Monthly Bonus / Commission */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition-all">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Hisoblangan Bonus</span>
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                            <Wallet size={18} />
                        </div>
                    </div>
                    <div className="text-2xl lg:text-3xl font-black text-emerald-400 truncate">
                        {monthlyBonus.toLocaleString()} <span className="text-xs font-bold text-slate-400">UZS</span>
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                        <span>Doimiy oylik tushum</span>
                    </div>
                </div>

                {/* 4. Conversion Rate */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 relative overflow-hidden group hover:border-slate-700 transition-all">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Konversiya (CR)</span>
                        <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400">
                            <TrendingUp size={18} />
                        </div>
                    </div>
                    <div className="text-3xl font-black text-amber-400">{conversionRate}%</div>
                    <div className="mt-2 text-xs text-slate-500">
                        <span>Mijozga aylanish darajasi</span>
                    </div>
                </div>
            </div>

            {/* ─── Target Widget & Referral Card ─── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Oylik Maqsad */}
                <div className="lg:col-span-2 bg-gradient-to-br from-slate-900/90 to-slate-800/80 border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
                                <Target size={20} />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-white">Oylik Reja va Maqsad</h3>
                                <p className="text-xs text-slate-400">Har bir ulangan do'kondan sizga 100,000 UZS/oy bonus</p>
                            </div>
                        </div>
                        <span className="text-sm font-black text-amber-400">{activeTenants} / {monthlyTarget} ta</span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-800 rounded-full h-3.5 p-0.5 overflow-hidden mb-3">
                        <div 
                            className="bg-gradient-to-r from-amber-500 via-sky-400 to-emerald-400 h-full rounded-full transition-all duration-700 shadow-sm"
                            style={{ width: `${targetProgress}%` }}
                        />
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
                        <span>Reja bajarilishi: <strong className="text-white">{targetProgress}%</strong></span>
                        <span>Keyingi darajagacha: <strong className="text-amber-400">{Math.max(0, monthlyTarget - activeTenants)} ta do'kon</strong></span>
                    </div>
                </div>

                {/* Referral Box */}
                <div className="bg-gradient-to-br from-sky-950/40 via-slate-900 to-indigo-950/40 border border-sky-500/20 rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden">
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold text-sky-400 uppercase tracking-wider">Referal Havolangiz</span>
                            <span className="font-mono text-xs px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/30">{agentCode}</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed mb-4">
                            Mijozlaringizga ushbu havolani yuboring — ular ro'yxatdan o'tganda tizim ularni sizga avtomatik biriktiradi!
                        </p>
                    </div>

                    <div className="space-y-2">
                        <div className="bg-slate-950/80 border border-slate-700/60 rounded-xl p-2.5 flex items-center justify-between text-xs font-mono text-slate-300">
                            <span className="truncate pr-2">{referralLink}</span>
                            <button
                                onClick={copyReferral}
                                className="p-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-400 transition-colors flex-shrink-0"
                                title="Nusxalash"
                            >
                                {copiedRef ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                            </button>
                        </div>
                        <a
                            href={`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(pitchText)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2.5 rounded-xl bg-[#229ED9] hover:bg-[#1e8ec3] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md shadow-[#229ED9]/20"
                        >
                            <Send size={14} />
                            <span>Telegramda Ulashish</span>
                        </a>
                    </div>
                </div>
            </div>

            {/* ─── Sales Pipeline Funnel ─── */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
                    <div>
                        <h2 className="text-lg font-bold text-white flex items-center gap-2">
                            <TrendingUp size={20} className="text-sky-400" />
                            Savdo Voronkasi (Pipeline)
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">Zayavkalarning harakatlanish bosqichlari</p>
                    </div>
                    {activeFunnelStage && (
                        <button
                            onClick={() => setActiveFunnelStage(null)}
                            className="text-xs text-sky-400 hover:text-sky-300 font-semibold px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/20"
                        >
                            Filtrni tozalash (Hammasi)
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {funnelStages.map((st) => {
                        const isSelected = activeFunnelStage === st.key;
                        return (
                            <button
                                key={st.key}
                                onClick={() => setActiveFunnelStage(isSelected ? null : st.key)}
                                className={`p-4 rounded-2xl border text-left transition-all ${
                                    isSelected
                                        ? "bg-slate-800 border-sky-500/60 shadow-lg shadow-sky-500/10 ring-2 ring-sky-500/30"
                                        : "bg-slate-800/40 border-slate-700/60 hover:bg-slate-800/80 hover:border-slate-600"
                                }`}
                            >
                                <div className="text-xs font-semibold text-slate-400 mb-1">{st.label}</div>
                                <div className="flex items-baseline justify-between">
                                    <span className="text-2xl font-black text-white">{st.count}</span>
                                    <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-r ${st.color}`} />
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ─── Recent Leads List with Instant Actions ─── */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
                    <div>
                        <h2 className="text-lg font-bold text-white flex items-center gap-2">
                            <ClipboardList size={20} className="text-sky-400" />
                            {activeFunnelStage ? `Tanlangan Bosqich: ${funnelStages.find(s => s.key === activeFunnelStage)?.label}` : "So'nggi Zayavkalar"}
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">Tezkor qo'ng'iroq qilish, Telegramda yozish yoki do'konga aylantirish</p>
                    </div>

                    <Link
                        href="/agent-portal/leads"
                        className="text-xs font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/10 border border-sky-500/20 transition-all hover:bg-sky-500/20"
                    >
                        <span>To'liq Voronka (Kanban)</span>
                        <ArrowRight size={14} />
                    </Link>
                </div>

                {filteredLeads.length === 0 ? (
                    <div className="py-12 text-center rounded-2xl bg-slate-950/40 border border-slate-800/60">
                        <Users size={36} className="mx-auto text-slate-600 mb-3 opacity-40" />
                        <p className="text-sm font-semibold text-slate-400">Hozircha zayavkalar yo'q</p>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                            Yangi mijozlarni kiritish uchun yuqoridagi <strong>"+ Zayavka qo'shish"</strong> tugmasini bosing
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                                    <th className="pb-3 px-3">Tashkilot / Rahbar</th>
                                    <th className="pb-3 px-3">Telefon</th>
                                    <th className="pb-3 px-3">Holat</th>
                                    <th className="pb-3 px-3 text-right">Tezkor Amallar</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                                {filteredLeads.slice(0, 5).map((lead: any) => {
                                    const cleanDigits = (lead.phone || "").replace(/\D/g, "");
                                    return (
                                        <tr key={lead.id} className="hover:bg-slate-800/40 transition-colors group">
                                            <td className="py-3.5 px-3">
                                                <div className="font-bold text-white text-sm">{lead.businessName}</div>
                                                <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                                                    <span>{lead.ownerName || "Mijoz"}</span>
                                                    {lead.address && <span className="text-slate-500 truncate max-w-[200px]">• {lead.address}</span>}
                                                </div>
                                            </td>

                                            <td className="py-3.5 px-3">
                                                <span className="font-mono text-sm text-slate-300 font-semibold">{lead.phone}</span>
                                            </td>

                                            <td className="py-3.5 px-3">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${
                                                    lead.status === "new" ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" :
                                                    lead.status === "contacted" ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20" :
                                                    lead.status === "interested" ? "bg-purple-500/10 text-purple-400 border border-purple-500/20" :
                                                    lead.status === "trial" ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20" :
                                                    lead.status === "converted" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                                                    "bg-red-500/10 text-red-400 border border-red-500/20"
                                                }`}>
                                                    {lead.status === "new" ? "Yangi" :
                                                     lead.status === "contacted" ? "Muzokara" :
                                                     lead.status === "interested" ? "Demo" :
                                                     lead.status === "trial" ? "Sinov" :
                                                     lead.status === "converted" ? "Mijoz" : lead.status}
                                                </span>
                                            </td>

                                            <td className="py-3.5 px-3 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {/* Call */}
                                                    <a
                                                        href={`tel:${lead.phone}`}
                                                        className="p-2 rounded-xl bg-slate-800 hover:bg-emerald-500/20 text-slate-400 hover:text-emerald-400 border border-slate-700/60 transition-all"
                                                        title="Qo'ng'iroq qilish"
                                                    >
                                                        <PhoneCall size={15} />
                                                    </a>

                                                    {/* Telegram */}
                                                    {cleanDigits && (
                                                        <a
                                                            href={`https://t.me/+${cleanDigits}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="p-2 rounded-xl bg-slate-800 hover:bg-[#229ED9]/20 text-slate-400 hover:text-[#229ED9] border border-slate-700/60 transition-all"
                                                            title="Telegramda yozish"
                                                        >
                                                            <MessageCircle size={15} />
                                                        </a>
                                                    )}

                                                    {/* Convert to Tenant button */}
                                                    <button
                                                        onClick={() => handleConvertLead(lead)}
                                                        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-sky-500/20 active:scale-95 transition-all"
                                                        title="Do'kon yaratish"
                                                    >
                                                        <Building2 size={13} />
                                                        <span>Do'kon ochish</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* ════════════════════════════════════════════════════════
                SUCCESS MODAL — YANGI DO'KON OCHILGANDA KO'RSATILADI
            ════════════════════════════════════════════════════════ */}
            {createdTenantData && (
                <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
                    <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-4">
                            <Award size={32} />
                        </div>

                        <h3 className="text-xl font-black text-white text-center mb-1">
                            Tashkilot Muvaffaqiyatli Ochildi! 🎉
                        </h3>
                        <p className="text-xs text-slate-400 text-center mb-5">
                            Mijozga tizimga kirish ma'lumotlarini taqdim eting
                        </p>

                        {/* Credential Card */}
                        <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 space-y-3 mb-6 font-mono text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Tashkilot:</span>
                                <span className="text-white font-bold">{createdTenantData.shopName}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Do'kon Kodi:</span>
                                <span className="text-sky-400 font-bold">{createdTenantData.shopCode}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Kirish manzili:</span>
                                <span className="text-indigo-400 font-bold">eviko.uz/login</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Login (Telefon):</span>
                                <span className="text-white font-bold">{createdTenantData.phone}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-500">Parol:</span>
                                <span className="text-emerald-400 font-bold">{createdTenantData.adminPassword}</span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            {/* Send to Telegram */}
                            <a
                                href={`https://t.me/share/url?url=${encodeURIComponent("https://eviko.uz/login")}&text=${encodeURIComponent(
                                    `Assalomu alaykum! EVIKO POS tizimidagi do'koningiz tayyor bo'ldi:\n\n🏪 Do'kon: ${createdTenantData.shopName}\n🔑 Do'kon kodi: ${createdTenantData.shopCode}\n📱 Login: ${createdTenantData.phone}\n🔒 Parol: ${createdTenantData.adminPassword}\n🌐 Kirish: https://eviko.uz/login`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full py-3 rounded-xl bg-[#229ED9] hover:bg-[#1e8ec3] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-[#229ED9]/25"
                            >
                                <Send size={16} />
                                <span>Telegramda Mijozga Yuborish</span>
                            </a>

                            <button
                                onClick={() => setCreatedTenantData(null)}
                                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition-all"
                            >
                                Yopish
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ════════════════════════════════════════════════════════
                YANGI TASHKILOT MODAL
            ════════════════════════════════════════════════════════ */}
            {isAddTenantOpen && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
                    onClick={(e) => { if (e.target === e.currentTarget && !formLoading) setIsAddTenantOpen(false); }}
                >
                    <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
                        {/* Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 flex-shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center">
                                    <Building2 size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-white">Yangi Tashkilot Ochish</h3>
                                    <p className="text-xs text-slate-400">
                                        Agent kodi: <span className="font-semibold text-sky-400 font-mono">{agentCode}</span>
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => !formLoading && setIsAddTenantOpen(false)}
                                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="overflow-y-auto flex-1 px-6 py-5">
                            <form id="tenant-form" onSubmit={handleAddTenant} className="space-y-4">
                                {formError && (
                                    <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
                                        <span>!</span> {formError}
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Tashkilot nomi <span className="text-sky-400">*</span>
                                    </label>
                                    <div className="relative">
                                        <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            required disabled={formLoading}
                                            placeholder="Masalan: Rayhon Milliy Taomlar"
                                            value={formState.shopName}
                                            onChange={(e) => setFormState({...formState, shopName: e.target.value})}
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500 transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                            Rahbar ismi <span className="text-sky-400">*</span>
                                        </label>
                                        <div className="relative">
                                            <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                            <input
                                                required disabled={formLoading}
                                                placeholder="Dilshod Karimov"
                                                value={formState.ownerName}
                                                onChange={(e) => setFormState({...formState, ownerName: e.target.value})}
                                                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500 transition-all"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Manzil</label>
                                        <div className="relative">
                                            <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                            <input
                                                disabled={formLoading}
                                                placeholder="Toshkent, Yunusobod"
                                                value={formState.address}
                                                onChange={(e) => setFormState({...formState, address: e.target.value})}
                                                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500 transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Telefon raqam (Kirish Logini) <span className="text-sky-400">*</span>
                                    </label>
                                    <div className="relative z-50">
                                        <PhoneInput
                                            value={formState.phone}
                                            onChange={(val) => setFormState({...formState, phone: val})}
                                            className="bg-slate-950 border-slate-800 text-white rounded-xl"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Admin Paroli <span className="text-sky-400">*</span>
                                    </label>
                                    <div className="relative">
                                        <Key size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            type="text" required disabled={formLoading}
                                            placeholder="Masalan: 123456"
                                            value={formState.adminPassword}
                                            onChange={(e) => setFormState({...formState, adminPassword: e.target.value})}
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm font-mono tracking-wider focus:outline-none focus:border-sky-500 transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-500/10 to-indigo-500/10 border border-sky-500/20 flex items-center justify-between text-xs">
                                    <div>
                                        <div className="text-slate-400 font-semibold">STANDART OYLIK TO'LOV</div>
                                        <div className="text-base font-black text-white mt-0.5">300,000 UZS / oy</div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 text-sky-400 font-bold border border-sky-500/30">
                                        Pro Tarif
                                    </span>
                                </div>
                            </form>
                        </div>

                        {/* Footer */}
                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex-shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsAddTenantOpen(false)}
                                disabled={formLoading}
                                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-all"
                            >
                                Bekor qilish
                            </button>
                            <button
                                type="submit" form="tenant-form"
                                disabled={formLoading}
                                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 rounded-xl shadow-lg shadow-sky-500/25 active:scale-95 transition-all flex items-center gap-1.5"
                            >
                                {formLoading ? (
                                    <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Yaratilmoqda...</>
                                ) : (
                                    <>Tashkilot Ochish <ArrowRight size={14} /></>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ════════════════════════════════════════════════════════
                ZAYAVKA QABUL QILISH MODAL
            ════════════════════════════════════════════════════════ */}
            {isAddLeadOpen && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
                    onClick={(e) => { if (e.target === e.currentTarget && !leadFormLoading) setIsAddLeadOpen(false); }}
                >
                    <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 flex-shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
                                    <ClipboardList size={20} />
                                </div>
                                <h3 className="text-lg font-bold text-white">Yangi Zayavka Qabul Qilish</h3>
                            </div>
                            <button
                                onClick={() => !leadFormLoading && setIsAddLeadOpen(false)}
                                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="overflow-y-auto flex-1 px-6 py-5">
                            <form id="lead-form" onSubmit={handleAddLead} className="space-y-4">
                                {leadFormError && (
                                    <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
                                        <span>!</span> {leadFormError}
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Tashkilot / Kafe nomi <span className="text-purple-400">*</span>
                                    </label>
                                    <div className="relative">
                                        <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            required disabled={leadFormLoading}
                                            placeholder="Masalan: Rayhon Kafe"
                                            value={leadForm.businessName}
                                            onChange={(e) => setLeadForm({...leadForm, businessName: e.target.value})}
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-purple-500 transition-all"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Mijoz / Rahbar ismi <span className="text-purple-400">*</span>
                                    </label>
                                    <div className="relative">
                                        <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            required disabled={leadFormLoading}
                                            placeholder="Dilshod Karimov"
                                            value={leadForm.ownerName}
                                            onChange={(e) => setLeadForm({...leadForm, ownerName: e.target.value})}
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-purple-500 transition-all"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Telefon raqami <span className="text-purple-400">*</span>
                                    </label>
                                    <div className="relative z-50">
                                        <PhoneInput
                                            value={leadForm.phone}
                                            onChange={(val) => setLeadForm({...leadForm, phone: val})}
                                            className="bg-slate-950 border-slate-800 text-white rounded-xl"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Manzil</label>
                                    <div className="relative">
                                        <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            disabled={leadFormLoading}
                                            placeholder="Toshkent, Chilonzor"
                                            value={leadForm.address}
                                            onChange={(e) => setLeadForm({...leadForm, address: e.target.value})}
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-purple-500 transition-all"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Izoh</label>
                                    <textarea
                                        disabled={leadFormLoading}
                                        rows={2}
                                        placeholder="Mijoz qiziqishi haqida..."
                                        value={leadForm.notes}
                                        onChange={(e) => setLeadForm({...leadForm, notes: e.target.value})}
                                        className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:border-purple-500 transition-all resize-none"
                                    />
                                </div>
                            </form>
                        </div>

                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex-shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsAddLeadOpen(false)}
                                disabled={leadFormLoading}
                                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-all"
                            >
                                Bekor qilish
                            </button>
                            <button
                                type="submit" form="lead-form"
                                disabled={leadFormLoading}
                                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 rounded-xl shadow-lg shadow-purple-500/25 active:scale-95 transition-all"
                            >
                                {leadFormLoading ? "Saqlanmoqda..." : "Zayavka Saqlash"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
