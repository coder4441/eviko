"use client";

import { useSuperAdminStore } from "../../../../lib/superAdminStore";
import { useAgentStore, AgentTenant } from "../../../../lib/agentStore";
import { useEffect, useState, useMemo } from "react";
import { 
    Building2, Search, PhoneCall, MessageCircle, Copy, Check, 
    ExternalLink, Sparkles, Clock, AlertTriangle, AlertCircle, 
    ArrowRight, Plus, RefreshCw, LayoutGrid, List, User, MapPin, 
    ShieldCheck, Zap, Send, X, CheckCircle2, Calendar
} from "lucide-react";
import { PhoneInput } from "@/components/ui/PhoneInput";

export default function AgentTenants() {
    const { currentUser } = useSuperAdminStore();
    const { tenants, fetchTenants, isLoading } = useAgentStore();
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
    const [copiedShopId, setCopiedShopId] = useState<string | null>(null);

    // New Tenant Modal state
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

    // Created Tenant Modal state
    const [createdTenantData, setCreatedTenantData] = useState<{
        shopName: string;
        shopCode: string;
        phone: string;
        adminPassword: string;
    } | null>(null);
    const [copiedTenantDetails, setCopiedTenantDetails] = useState(false);

    useEffect(() => {
        if (currentUser?.agentCode) {
            fetchTenants(currentUser.agentCode);
        }
    }, [currentUser?.agentCode, fetchTenants]);

    // Calculate days remaining helper
    const getDaysRemaining = (tenant: AgentTenant) => {
        const now = new Date().getTime();
        let expiryDate: Date;
        if (tenant.expiresAt) {
            expiryDate = new Date(tenant.expiresAt);
        } else {
            // Default 30 days from creation
            expiryDate = new Date(tenant.createdAt);
            expiryDate.setDate(expiryDate.getDate() + 30);
        }
        const diffMs = expiryDate.getTime() - now;
        return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    };

    // Metrics
    const metrics = useMemo(() => {
        const total = tenants.length;
        const active = tenants.filter(t => t.status === "active").length;
        const expiringSoon = tenants.filter(t => {
            const days = getDaysRemaining(t);
            return t.status === "active" && days >= 0 && days <= 5;
        }).length;
        const expired = tenants.filter(t => {
            const days = getDaysRemaining(t);
            return days < 0 || t.status === "suspended";
        }).length;
        const monthlyCommission = active * 100000;

        return { total, active, expiringSoon, expired, monthlyCommission };
    }, [tenants]);

    // Filter tenants
    const filteredTenants = useMemo(() => {
        return tenants.filter((t) => {
            const matchesSearch = 
                (t.shopName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                (t.shopCode || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                (t.ownerName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                (t.phone || "").includes(searchQuery);

            const days = getDaysRemaining(t);
            let matchesStatus = true;
            if (statusFilter === "active") {
                matchesStatus = t.status === "active" && days > 5;
            } else if (statusFilter === "expiring") {
                matchesStatus = t.status === "active" && days >= 0 && days <= 5;
            } else if (statusFilter === "expired") {
                matchesStatus = days < 0 || t.status === "suspended";
            } else if (statusFilter === "trial") {
                matchesStatus = !!t.isTrial;
            }

            return matchesSearch && matchesStatus;
        });
    }, [tenants, searchQuery, statusFilter]);

    // Copy single shop details
    const handleCopyDetails = (t: AgentTenant) => {
        const text = `🏪 Do'kon: ${t.shopName}\n🔑 Do'kon kodi: ${t.shopCode}\n📱 Telefon: ${t.phone}\n🌐 Kirish: https://eviko.uz/login`;
        navigator.clipboard.writeText(text);
        setCopiedShopId(t.id);
        setTimeout(() => setCopiedShopId(null), 2000);
    };

    // Create New Tenant
    const handleOpenAddModal = () => {
        setFormState({
            shopName: "",
            ownerName: "",
            phone: "+998",
            address: "",
            adminPassword: "eviko" + Math.floor(1000 + Math.random() * 9000),
        });
        setFormError("");
        setIsAddTenantOpen(true);
    };

    const handleCreateTenant = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser?.agentCode) return;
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
            if (!res.ok) throw new Error(data.error || "Do'kon yaratishda xatolik yuz berdi");

            setCreatedTenantData({
                shopName: formState.shopName,
                shopCode: data.tenant?.shopCode || "SHOP",
                phone: normalizedPhone,
                adminPassword: formState.adminPassword,
            });

            setIsAddTenantOpen(false);
            fetchTenants(currentUser.agentCode);
        } catch (err: any) {
            setFormError(err.message || "Xatolik yuz berdi");
        } finally {
            setFormLoading(false);
        }
    };

    const copyCreatedTenantDetails = () => {
        if (!createdTenantData) return;
        const text = `🏪 EVIKO POS Tizimi Rekvizitlari:\n\nDo'kon: ${createdTenantData.shopName}\nDo'kon kodi: ${createdTenantData.shopCode}\nKirish: https://eviko.uz/login\nLogin: ${createdTenantData.phone}\nParol: ${createdTenantData.adminPassword}\n\nQo'llab-quvvatlash: @eviko_support`;
        navigator.clipboard.writeText(text);
        setCopiedTenantDetails(true);
        setTimeout(() => setCopiedTenantDetails(false), 2000);
    };

    return (
        <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/80 p-6 rounded-3xl border border-slate-800 shadow-xl">
                <div>
                    <h1 className="text-2xl font-black text-white flex items-center gap-2">
                        <Building2 className="text-sky-400" /> Mening Do'konlarim (Tenants)
                    </h1>
                    <p className="text-xs text-slate-400 mt-1">
                        Siz tomoningizdan ulangan barcha tashkilotlar, litsenziyalar va oylik daromadingiz
                    </p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    {/* View Switcher */}
                    <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
                        <button
                            onClick={() => setViewMode("grid")}
                            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                                viewMode === "grid" ? "bg-sky-500/20 text-sky-400 border border-sky-500/30" : "text-slate-400 hover:text-white"
                            }`}
                            title="Kartochka ko'rinishi"
                        >
                            <LayoutGrid size={15} />
                            <span className="hidden sm:inline">Kartochka</span>
                        </button>
                        <button
                            onClick={() => setViewMode("table")}
                            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                                viewMode === "table" ? "bg-sky-500/20 text-sky-400 border border-sky-500/30" : "text-slate-400 hover:text-white"
                            }`}
                            title="Jadval ko'rinishi"
                        >
                            <List size={15} />
                            <span className="hidden sm:inline">Jadval</span>
                        </button>
                    </div>

                    <button
                        onClick={handleOpenAddModal}
                        className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-sky-500/25 active:scale-95 transition-all"
                    >
                        <Plus size={16} />
                        <span>Yangi Do'kon Ochish</span>
                    </button>
                </div>
            </div>

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4 flex items-center gap-3.5 shadow-md">
                    <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center font-black">
                        🏪
                    </div>
                    <div>
                        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Jami Do'konlar</div>
                        <div className="text-xl font-black text-white">{isLoading ? "..." : metrics.total} ta</div>
                    </div>
                </div>

                <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4 flex items-center gap-3.5 shadow-md">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black">
                        🟢
                    </div>
                    <div>
                        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Faol Obunalar</div>
                        <div className="text-xl font-black text-emerald-400">{isLoading ? "..." : metrics.active} ta</div>
                    </div>
                </div>

                <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4 flex items-center gap-3.5 shadow-md">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center font-black">
                        ⚠️
                    </div>
                    <div>
                        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Tugash Arafasida</div>
                        <div className="text-xl font-black text-amber-400">{isLoading ? "..." : metrics.expiringSoon} ta</div>
                    </div>
                </div>

                <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4 flex items-center gap-3.5 shadow-md">
                    <div className="w-11 h-11 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center font-black">
                        💰
                    </div>
                    <div>
                        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Oylik Komissiya</div>
                        <div className="text-xl font-black text-purple-400">
                            {isLoading ? "..." : metrics.monthlyCommission.toLocaleString()} UZS
                        </div>
                    </div>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                        type="text"
                        placeholder="Do'kon nomi, kodi yoki egasi bo'yicha qidirish..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-2xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-all"
                    />
                </div>

                <div className="w-full sm:w-auto">
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="w-full sm:w-56 px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-2xl text-xs text-slate-300 focus:outline-none focus:border-sky-500"
                    >
                        <option value="all">Barcha do'konlar ({tenants.length})</option>
                        <option value="active">Faol litsenziyalar ({metrics.active})</option>
                        <option value="expiring">⚠️ Tugash arafasida ({metrics.expiringSoon})</option>
                        <option value="expired">❌ Muddati o'tgan ({metrics.expired})</option>
                        <option value="trial">⏳ Sinov davridagilar</option>
                    </select>
                </div>
            </div>

            {/* Content view */}
            {viewMode === "grid" ? (
                /* ─── GRID VIEW ─── */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {isLoading && tenants.length === 0 ? (
                        <div className="col-span-full py-20 text-center text-slate-500 flex flex-col items-center justify-center">
                            <RefreshCw size={28} className="animate-spin text-sky-400 mb-2" />
                            <span>Do'konlar yuklanmoqda...</span>
                        </div>
                    ) : filteredTenants.length === 0 ? (
                        <div className="col-span-full py-20 text-center rounded-3xl bg-slate-900/50 border border-slate-800 flex flex-col items-center justify-center">
                            <Building2 size={48} className="mb-3 text-slate-700 opacity-60" />
                            <h3 className="text-sm font-bold text-slate-300">Do'konlar topilmadi</h3>
                            <p className="text-xs text-slate-500 mt-1 max-w-sm">
                                Filtrlarni o'zgartirib ko'ring yoki yuqoridagi tugma orqali yangi do'kon qo'shing.
                            </p>
                        </div>
                    ) : (
                        filteredTenants.map((tenant) => {
                            const cleanDigits = (tenant.phone || "").replace(/\D/g, "");
                            const isCopied = copiedShopId === tenant.id;
                            const daysRemaining = getDaysRemaining(tenant);
                            const isExpiring = daysRemaining >= 0 && daysRemaining <= 5;
                            const isExpired = daysRemaining < 0;

                            const reminderMessage = `Assalomu alaykum, ${tenant.ownerName || "Hurmatli mijoz"}!\n\n${tenant.shopName} do'koningizdagi EVIKO POS tizimining oylik litsenziya muddati ${isExpired ? "tugagan" : `${daysRemaining} kundan so'ng tugaydi`}.\n\nTizim uzluksiz ishlashi uchun obunani yangilashingizni so'raymiz.\n\nDo'kon kodi: ${tenant.shopCode}\nKirish: https://eviko.uz/login\nBog'lanish: @eviko_support`;

                            return (
                                <div
                                    key={tenant.id}
                                    className={`bg-slate-900/90 hover:bg-slate-900 border rounded-3xl p-5 shadow-lg hover:shadow-xl transition-all flex flex-col justify-between group ${
                                        isExpiring 
                                            ? "border-amber-500/50 ring-1 ring-amber-500/30" 
                                            : isExpired 
                                                ? "border-rose-500/40" 
                                                : "border-slate-800 hover:border-slate-700"
                                    }`}
                                >
                                    <div>
                                        {/* Card Top */}
                                        <div className="flex justify-between items-start gap-2 mb-3">
                                            <div className="flex-1 min-w-0">
                                                <h3 className="text-base font-black text-white group-hover:text-sky-400 transition-colors truncate" title={tenant.shopName}>
                                                    {tenant.shopName}
                                                </h3>
                                                <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                                                    <span>Kodi:</span>
                                                    <span className="font-mono font-bold text-sky-400 bg-sky-500/10 px-1.5 py-0.5 rounded border border-sky-500/20">
                                                        {tenant.shopCode}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Status Badge */}
                                            {isExpired ? (
                                                <span className="px-2 py-0.5 flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase rounded-lg border bg-rose-500/10 text-rose-400 border-rose-500/30">
                                                    <AlertTriangle size={10} /> Tugagan
                                                </span>
                                            ) : isExpiring ? (
                                                <span className="px-2 py-0.5 flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase rounded-lg border bg-amber-500/10 text-amber-400 border-amber-500/30 animate-pulse">
                                                    <Clock size={10} /> {daysRemaining} kun qoldi
                                                </span>
                                            ) : (
                                                <span className="px-2 py-0.5 flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase rounded-lg border bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
                                                    <CheckCircle2 size={10} /> Faol
                                                </span>
                                            )}
                                        </div>

                                        {/* Info details */}
                                        <div className="space-y-2 mt-4 text-xs text-slate-300">
                                            <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                                                <span className="text-slate-400">Tarif rejasi:</span>
                                                <span className="font-bold text-white capitalize bg-slate-800 px-2 py-0.5 rounded text-[11px]">
                                                    {tenant.plan || "Pro"}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                                                <span className="text-slate-400">Mijoz / Rahbar:</span>
                                                <span className="font-semibold text-white truncate max-w-[150px]">
                                                    {tenant.ownerName || "Ko'rsatilmagan"}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                                                <span className="text-slate-400">Telefon:</span>
                                                <span className="font-mono font-semibold text-sky-300">{tenant.phone}</span>
                                            </div>

                                            {tenant.address && (
                                                <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                                                    <span className="text-slate-400">Manzil:</span>
                                                    <span className="text-slate-300 truncate max-w-[160px]">{tenant.address}</span>
                                                </div>
                                            )}

                                            <div className="flex items-center justify-between py-1.5">
                                                <span className="text-slate-400">Litsenziya holati:</span>
                                                <span className={`font-bold ${isExpired ? "text-rose-400" : isExpiring ? "text-amber-400 font-extrabold" : "text-emerald-400"}`}>
                                                    {isExpired ? "Muddati tugagan" : `${daysRemaining} kun qolgan`}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action row */}
                                    <div className="pt-4 border-t border-slate-800/80 mt-4 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5">
                                            <a
                                                href={`tel:${tenant.phone}`}
                                                className="p-2 rounded-xl bg-slate-800 hover:bg-emerald-500/20 text-slate-400 hover:text-emerald-400 border border-slate-700/60 transition-colors"
                                                title="Qo'ng'iroq qilish"
                                            >
                                                <PhoneCall size={14} />
                                            </a>

                                            {cleanDigits && (
                                                <a
                                                    href={`https://t.me/+${cleanDigits}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="p-2 rounded-xl bg-slate-800 hover:bg-[#229ED9]/20 text-slate-400 hover:text-[#229ED9] border border-slate-700/60 transition-colors"
                                                    title="Telegramda yozish"
                                                >
                                                    <MessageCircle size={14} />
                                                </a>
                                            )}

                                            {/* Send Telegram reminder if expiring or expired */}
                                            {(isExpiring || isExpired) && (
                                                <a
                                                    href={`https://t.me/share/url?url=${encodeURIComponent("https://eviko.uz/login")}&text=${encodeURIComponent(reminderMessage)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="p-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30 transition-colors"
                                                    title="Obunani eslatish (Telegram)"
                                                >
                                                    <Send size={14} />
                                                </a>
                                            )}
                                        </div>

                                        <button
                                            onClick={() => handleCopyDetails(tenant)}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                                                isCopied
                                                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                                    : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 active:scale-95"
                                            }`}
                                            title="Do'kon ma'lumotlarini nusxalash"
                                        >
                                            {isCopied ? <Check size={13} /> : <Copy size={13} />}
                                            <span>{isCopied ? "Nusxalandi!" : "Rekvizitlar"}</span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            ) : (
                /* ─── TABLE VIEW ─── */
                <div className="bg-slate-900/80 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                                <tr>
                                    <th className="py-3.5 px-4">Do'kon Kodi</th>
                                    <th className="py-3.5 px-4">Do'kon Nomi</th>
                                    <th className="py-3.5 px-4">Rahbar</th>
                                    <th className="py-3.5 px-4">Telefon</th>
                                    <th className="py-3.5 px-4">Tarif</th>
                                    <th className="py-3.5 px-4">Litsenziya</th>
                                    <th className="py-3.5 px-4 text-right">Amallar</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60 text-slate-300">
                                {filteredTenants.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-slate-500">
                                            Do'konlar topilmadi
                                        </td>
                                    </tr>
                                ) : (
                                    filteredTenants.map((tenant) => {
                                        const cleanDigits = (tenant.phone || "").replace(/\D/g, "");
                                        const isCopied = copiedShopId === tenant.id;
                                        const daysRemaining = getDaysRemaining(tenant);
                                        const isExpiring = daysRemaining >= 0 && daysRemaining <= 5;
                                        const isExpired = daysRemaining < 0;

                                        return (
                                            <tr key={tenant.id} className="hover:bg-slate-800/40 transition-colors">
                                                <td className="py-3.5 px-4 font-mono font-bold text-sky-400">
                                                    {tenant.shopCode}
                                                </td>
                                                <td className="py-3.5 px-4 font-bold text-white">
                                                    {tenant.shopName}
                                                </td>
                                                <td className="py-3.5 px-4 text-slate-300">
                                                    {tenant.ownerName || "-"}
                                                </td>
                                                <td className="py-3.5 px-4 font-mono font-semibold text-slate-200">
                                                    {tenant.phone}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className="capitalize bg-slate-800 text-slate-200 px-2 py-0.5 rounded font-semibold text-[11px]">
                                                        {tenant.plan || "Pro"}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    {isExpired ? (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                                                            <AlertTriangle size={11} /> Tugagan
                                                        </span>
                                                    ) : isExpiring ? (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 animate-pulse">
                                                            <Clock size={11} /> {daysRemaining} kun qoldi
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                                            <CheckCircle2 size={11} /> {daysRemaining} kun
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <a
                                                            href={`tel:${tenant.phone}`}
                                                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-500/20 text-slate-400 hover:text-emerald-400 border border-slate-700/60"
                                                            title="Qo'ng'iroq"
                                                        >
                                                            <PhoneCall size={13} />
                                                        </a>
                                                        {cleanDigits && (
                                                            <a
                                                                href={`https://t.me/+${cleanDigits}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-[#229ED9]/20 text-slate-400 hover:text-[#229ED9] border border-slate-700/60"
                                                                title="Telegram"
                                                            >
                                                                <MessageCircle size={13} />
                                                            </a>
                                                        )}
                                                        <button
                                                            onClick={() => handleCopyDetails(tenant)}
                                                            className={`p-1.5 rounded-lg border text-xs transition-all ${
                                                                isCopied
                                                                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                                                                    : "bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border-slate-700"
                                                            }`}
                                                            title="Nusxalash"
                                                        >
                                                            {isCopied ? <Check size={13} /> : <Copy size={13} />}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ─── ADD TENANT MODAL ─── */}
            {isAddTenantOpen && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !formLoading) setIsAddTenantOpen(false);
                    }}
                >
                    <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 flex-shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center">
                                    <Plus size={20} />
                                </div>
                                <h3 className="text-base font-bold text-white">Yangi Do'kon Qo'shish</h3>
                            </div>
                            <button
                                onClick={() => !formLoading && setIsAddTenantOpen(false)}
                                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="overflow-y-auto flex-1 px-6 py-5">
                            <form id="tenant-form" onSubmit={handleCreateTenant} className="space-y-4">
                                {formError && (
                                    <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
                                        <AlertCircle size={14} /> <span>{formError}</span>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Do'kon / Restoran nomi <span className="text-sky-400">*</span>
                                    </label>
                                    <input
                                        required
                                        disabled={formLoading}
                                        placeholder="Masalan: Rayhon Milliy Taomlar"
                                        value={formState.shopName}
                                        onChange={(e) => setFormState({ ...formState, shopName: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-sky-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Mijoz F.I.Sh
                                    </label>
                                    <input
                                        disabled={formLoading}
                                        placeholder="Aziz Karimov"
                                        value={formState.ownerName}
                                        onChange={(e) => setFormState({ ...formState, ownerName: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-sky-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Telefon raqami (Login) <span className="text-sky-400">*</span>
                                    </label>
                                    <div className="relative z-50">
                                        <PhoneInput
                                            value={formState.phone}
                                            onChange={(val) => setFormState({ ...formState, phone: val })}
                                            className="bg-slate-950 border-slate-800 text-white rounded-xl"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Manzil
                                    </label>
                                    <input
                                        disabled={formLoading}
                                        placeholder="Toshkent, Chilonzor"
                                        value={formState.address}
                                        onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-sky-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Admin Paroli <span className="text-sky-400">*</span>
                                    </label>
                                    <input
                                        required
                                        disabled={formLoading}
                                        value={formState.adminPassword}
                                        onChange={(e) => setFormState({ ...formState, adminPassword: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono text-sm focus:outline-none focus:border-sky-500"
                                    />
                                </div>
                            </form>
                        </div>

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
                                type="submit"
                                form="tenant-form"
                                disabled={formLoading}
                                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 rounded-xl shadow-lg shadow-sky-500/25 active:scale-95 transition-all"
                            >
                                {formLoading ? "Ochilmoqda..." : "Do'konni Ochish"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── CREATED TENANT SUCCESS MODAL ─── */}
            {createdTenantData && (
                <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
                    <div className="w-full max-w-md bg-slate-900 border border-emerald-500/40 rounded-3xl p-6 shadow-2xl space-y-5 text-center">
                        <div className="w-14 h-14 mx-auto rounded-3xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                            <CheckCircle2 size={32} />
                        </div>

                        <div>
                            <h3 className="text-lg font-black text-white">Do'kon Muvaffaqiyatli Ochildi!</h3>
                            <p className="text-xs text-slate-400 mt-1">
                                Yangi do'kon tizimga biriktirildi va daromad hisobingizga qo'shildi.
                            </p>
                        </div>

                        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-left space-y-2 font-mono text-xs">
                            <div className="flex justify-between">
                                <span className="text-slate-400 font-sans">Do'kon:</span>
                                <span className="text-white font-bold">{createdTenantData.shopName}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400 font-sans">Do'kon Kodi:</span>
                                <span className="text-sky-400 font-bold">{createdTenantData.shopCode}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400 font-sans">Sayt:</span>
                                <span className="text-slate-300">https://eviko.uz/login</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400 font-sans">Login:</span>
                                <span className="text-emerald-400 font-bold">{createdTenantData.phone}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400 font-sans">Parol:</span>
                                <span className="text-amber-400 font-bold">{createdTenantData.adminPassword}</span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <button
                                onClick={copyCreatedTenantDetails}
                                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-2 border border-slate-700 transition-all active:scale-95"
                            >
                                {copiedTenantDetails ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                                <span>{copiedTenantDetails ? "Nusxalandi!" : "Ma'lumotlarni Nusxalash"}</span>
                            </button>

                            <a
                                href={`https://t.me/share/url?url=${encodeURIComponent("https://eviko.uz/login")}&text=${encodeURIComponent(`Assalomu alaykum! Sizning EVIKO POS tizimingiz tayyor bo'ldi.\n\n🏪 Do'kon: ${createdTenantData.shopName}\n🔑 Do'kon kodi: ${createdTenantData.shopCode}\n📱 Login: ${createdTenantData.phone}\n🔐 Parol: ${createdTenantData.adminPassword}\n\nKirish uchun havola: https://eviko.uz/login`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full py-2.5 rounded-xl bg-[#229ED9] hover:bg-[#1e8ec3] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-[#229ED9]/25"
                            >
                                <Send size={14} />
                                <span>Telegramda Mijozga Yuborish</span>
                            </a>

                            <button
                                onClick={() => setCreatedTenantData(null)}
                                className="w-full py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold transition-colors"
                            >
                                Yopish
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
