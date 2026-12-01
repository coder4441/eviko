"use client";

import { useSuperAdminStore } from "../../../../lib/superAdminStore";
import { useAgentStore, PotentialClient } from "../../../../lib/agentStore";
import { useState, useEffect, useMemo, Suspense } from "react";
import { 
    Plus, Building2, Phone, Clock, FileText, ChevronDown, 
    LayoutGrid, List, Search, PhoneCall, MessageCircle, 
    ArrowRight, ArrowLeft, CheckCircle2, User, MapPin, X, 
    Sparkles, Zap, Trash2, Copy, Check, Send, TrendingUp,
    ExternalLink, AlertCircle
} from "lucide-react";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { useSearchParams, useRouter } from "next/navigation";

const KANBAN_STAGES = [
    { key: "new", label: "Yangi Zayavkalar", color: "border-blue-500/30 bg-blue-500/10 text-blue-400", dot: "bg-blue-500" },
    { key: "contacted", label: "Bog'lanildi / Muzokara", color: "border-yellow-500/30 bg-yellow-500/10 text-yellow-400", dot: "bg-yellow-500" },
    { key: "interested", label: "Demo Ko'rsatildi", color: "border-purple-500/30 bg-purple-500/10 text-purple-400", dot: "bg-purple-500" },
    { key: "trial", label: "Sinovda (Trial)", color: "border-cyan-500/30 bg-cyan-500/10 text-cyan-400", dot: "bg-cyan-500" },
    { key: "converted", label: "Mijozga Aylandi", color: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400", dot: "bg-emerald-500" },
];

function AgentLeadsContent() {
    const { currentUser } = useSuperAdminStore();
    const { leads, fetchLeads, updateLeadStatus, addLead, deleteLead, isLoading } = useAgentStore();
    const searchParams = useSearchParams();
    const router = useRouter();

    const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedStatusFilter, setSelectedStatusFilter] = useState("all");

    // Add Lead Modal state
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [businessName, setBusinessName] = useState("");
    const [ownerName, setOwnerName] = useState("");
    const [phone, setPhone] = useState("+998");
    const [address, setAddress] = useState("");
    const [notes, setNotes] = useState("");
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError] = useState("");

    // Convert Lead to Tenant Modal state
    const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
    const [convertLead, setConvertLead] = useState<PotentialClient | null>(null);
    const [shopName, setShopName] = useState("");
    const [convertOwnerName, setConvertOwnerName] = useState("");
    const [convertPhone, setConvertPhone] = useState("+998");
    const [convertAddress, setConvertAddress] = useState("");
    const [adminPassword, setAdminPassword] = useState("");
    const [convertLoading, setConvertLoading] = useState(false);
    const [convertError, setConvertError] = useState("");

    // Created Tenant Success Modal
    const [createdTenantData, setCreatedTenantData] = useState<{
        shopName: string;
        shopCode: string;
        phone: string;
        adminPassword: string;
    } | null>(null);
    const [copiedTenantDetails, setCopiedTenantDetails] = useState(false);

    useEffect(() => {
        if (searchParams.get("new") === "1") {
            setIsAddModalOpen(true);
        }
    }, [searchParams]);

    useEffect(() => {
        if (currentUser?.agentCode) {
            fetchLeads(currentUser.agentCode);
        }
    }, [currentUser?.agentCode, fetchLeads]);

    // Analytics Calculation
    const stats = useMemo(() => {
        const total = leads.length;
        const converted = leads.filter(l => l.status === "converted").length;
        const inProgress = leads.filter(l => ["contacted", "interested", "trial"].includes(l.status)).length;
        const newLeads = leads.filter(l => l.status === "new").length;
        const conversionRate = total > 0 ? Math.round((converted / total) * 100) : 0;
        return { total, converted, inProgress, newLeads, conversionRate };
    }, [leads]);

    // Filter leads
    const filteredLeads = useMemo(() => {
        return leads.filter((lead) => {
            const matchesSearch = 
                (lead.businessName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                (lead.ownerName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                (lead.phone || "").includes(searchQuery);
            const matchesStatus = selectedStatusFilter === "all" || lead.status === selectedStatusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [leads, searchQuery, selectedStatusFilter]);

    // Add Lead
    const handleAddLead = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser?.agentCode) return;
        setFormLoading(true);
        setFormError("");
        try {
            const digits = phone.replace(/\D/g, "");
            const normalizedPhone = digits.length >= 9 ? "+998" + digits.slice(-9) : phone;

            await addLead({
                agentCode: currentUser.agentCode,
                businessName,
                ownerName,
                phone: normalizedPhone,
                address,
                status: "new",
                notes,
                nextContactDate: null,
            });
            setIsAddModalOpen(false);
            setBusinessName("");
            setOwnerName("");
            setPhone("+998");
            setAddress("");
            setNotes("");
            fetchLeads(currentUser.agentCode);
        } catch (err: any) {
            setFormError(err.message || "Xatolik yuz berdi");
        } finally {
            setFormLoading(false);
        }
    };

    // Open Convert Lead Modal
    const handleOpenConvertModal = (lead: PotentialClient) => {
        setConvertLead(lead);
        setShopName(lead.businessName);
        setConvertOwnerName(lead.ownerName || "");
        setConvertPhone(lead.phone || "+998");
        setConvertAddress(lead.address || "");
        setAdminPassword("eviko" + Math.floor(1000 + Math.random() * 9000));
        setConvertError("");
        setIsConvertModalOpen(true);
    };

    // Execute Convert Lead to Tenant
    const handleConvertSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser?.agentCode) return;
        setConvertLoading(true);
        setConvertError("");

        try {
            const digits = convertPhone.replace(/\D/g, "");
            const normalizedPhone = digits.length >= 9 ? "+998" + digits.slice(-9) : convertPhone;

            const body = {
                shopName,
                ownerName: convertOwnerName,
                phone: normalizedPhone,
                address: convertAddress,
                adminUsername: digits.slice(-9),
                adminPassword,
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

            // Update lead status to converted
            if (convertLead?.id) {
                await updateLeadStatus(convertLead.id, "converted", "EVIKO POS ga ulandi");
            }

            // Show credentials modal
            setCreatedTenantData({
                shopName,
                shopCode: data.tenant?.shopCode || "SHOP",
                phone: normalizedPhone,
                adminPassword
            });

            setIsConvertModalOpen(false);
            fetchLeads(currentUser.agentCode);
        } catch (err: any) {
            setConvertError(err.message || "Xatolik yuz berdi");
        } finally {
            setConvertLoading(false);
        }
    };

    // Quick move to next/prev stage
    const handleShiftStage = (leadId: string, currentStatus: string, direction: "next" | "prev") => {
        const currentIndex = KANBAN_STAGES.findIndex(s => s.key === currentStatus);
        if (currentIndex === -1) return;
        const newIndex = direction === "next" ? currentIndex + 1 : currentIndex - 1;
        if (newIndex >= 0 && newIndex < KANBAN_STAGES.length) {
            updateLeadStatus(leadId, KANBAN_STAGES[newIndex].key);
        }
    };

    // Delete lead with confirmation
    const handleDeleteLead = async (id: string, name: string) => {
        if (!confirm(`"${name}" zayavkasini o'chirishni tasdiqlaysizmi?`)) return;
        try {
            await deleteLead(id);
        } catch (err: any) {
            alert(err.message || "O'chirishda xatolik");
        }
    };

    const copyTenantDetails = () => {
        if (!createdTenantData) return;
        const text = `🏪 EVIKO POS Tizimi Rekvizitlari:\n\nDo'kon: ${createdTenantData.shopName}\nDo'kon kodi: ${createdTenantData.shopCode}\nKirish: https://eviko.uz/login\nLogin: ${createdTenantData.phone}\nParol: ${createdTenantData.adminPassword}\n\nQo'llab-quvvatlash: @eviko_support`;
        navigator.clipboard.writeText(text);
        setCopiedTenantDetails(true);
        setTimeout(() => setCopiedTenantDetails(false), 2000);
    };

    return (
        <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/80 p-6 rounded-3xl border border-slate-800">
                <div>
                    <h1 className="text-2xl font-black text-white flex items-center gap-2">
                        Savdo Voronkasi (Leads Pipeline)
                    </h1>
                    <p className="text-xs text-slate-400 mt-1">
                        Barcha potensial mijozlar va ular bilan bo'layotgan muzokaralar nazorati
                    </p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    {/* View Switcher */}
                    <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
                        <button
                            onClick={() => setViewMode("kanban")}
                            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                                viewMode === "kanban" ? "bg-sky-500/20 text-sky-400 border border-sky-500/30" : "text-slate-400 hover:text-white"
                            }`}
                            title="Doska ko'rinishi (Kanban)"
                        >
                            <LayoutGrid size={15} />
                            <span className="hidden sm:inline">Kanban</span>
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
                        onClick={() => setIsAddModalOpen(true)}
                        className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-sky-500/25 active:scale-95 transition-all"
                    >
                        <Plus size={16} />
                        <span>Zayavka qo'shish</span>
                    </button>
                </div>
            </div>

            {/* ─── LIVE PIPELINE ANALYTICS ─── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center font-black">
                        📌
                    </div>
                    <div>
                        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Jami Zayavkalar</div>
                        <div className="text-xl font-black text-white">{stats.total} ta</div>
                    </div>
                </div>

                <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center font-black">
                        ⚡
                    </div>
                    <div>
                        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Faol Jarayonda</div>
                        <div className="text-xl font-black text-amber-400">{stats.inProgress} ta</div>
                    </div>
                </div>

                <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black">
                        🏆
                    </div>
                    <div>
                        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Mijozga Aylandi</div>
                        <div className="text-xl font-black text-emerald-400">{stats.converted} ta</div>
                    </div>
                </div>

                <div className="bg-slate-900/70 border border-slate-800/90 rounded-2xl p-4 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center font-black">
                        📈
                    </div>
                    <div>
                        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Konversiya (CR)</div>
                        <div className="text-xl font-black text-purple-400">{stats.conversionRate}%</div>
                    </div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                        type="text"
                        placeholder="Nomi, rahbari yoki telefon raqami bo'yicha qidirish..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-2xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-all"
                    />
                </div>

                <div className="w-full sm:w-auto">
                    <select
                        value={selectedStatusFilter}
                        onChange={(e) => setSelectedStatusFilter(e.target.value)}
                        className="w-full sm:w-48 px-3 py-2.5 bg-slate-900 border border-slate-800 rounded-2xl text-xs text-slate-300 focus:outline-none focus:border-sky-500"
                    >
                        <option value="all">Barcha holatlar ({leads.length})</option>
                        {KANBAN_STAGES.map((st) => (
                            <option key={st.key} value={st.key}>
                                {st.label} ({leads.filter((l) => l.status === st.key).length})
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* ─── KANBAN BOARD VIEW ─── */}
            {viewMode === "kanban" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-start overflow-x-auto pb-4">
                    {KANBAN_STAGES.map((stage, sIdx) => {
                        const stageLeads = filteredLeads.filter((l) => l.status === stage.key);
                        return (
                            <div key={stage.key} className="bg-slate-900/60 border border-slate-800/80 rounded-2xl flex flex-col min-h-[500px] max-h-[80vh]">
                                {/* Column Header: Title explicitly black with font-black for maximum contrast */}
                                <div className="p-3.5 border-b border-slate-800/80 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className={`w-2.5 h-2.5 rounded-full ${stage.dot}`} />
                                        <h3 className="text-xs font-black text-slate-900" style={{ color: '#0f172a' }}>
                                            {stage.label}
                                        </h3>
                                    </div>
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-slate-900 text-white border border-slate-700">
                                        {stageLeads.length}
                                    </span>
                                </div>

                                {/* Column Cards */}
                                <div className="p-3 space-y-3 overflow-y-auto flex-1">
                                    {stageLeads.length === 0 ? (
                                        <div className="py-12 text-center text-slate-500 text-xs font-medium">Bo'sh</div>
                                    ) : (
                                        stageLeads.map((lead) => {
                                            const cleanDigits = (lead.phone || "").replace(/\D/g, "");
                                            return (
                                                <div
                                                    key={lead.id}
                                                    className="bg-slate-800/95 hover:bg-slate-800 border border-slate-700/70 rounded-xl p-3.5 shadow-md hover:shadow-lg transition-all space-y-3"
                                                >
                                                    {/* Header info */}
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="flex-1 min-w-0">
                                                            <div className="font-bold text-white text-xs truncate" title={lead.businessName}>
                                                                {lead.businessName}
                                                            </div>
                                                            <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1 truncate">
                                                                <User size={11} className="text-slate-500" />
                                                                <span>{lead.ownerName || "Mijoz"}</span>
                                                            </div>
                                                        </div>

                                                        {/* Delete button */}
                                                        <button
                                                            onClick={() => handleDeleteLead(lead.id, lead.businessName)}
                                                            className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                                            title="O'chirish"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>

                                                    {/* Phone & Address */}
                                                    <div className="space-y-1">
                                                        <div className="text-[11px] font-mono text-sky-400 font-semibold">{lead.phone}</div>
                                                        {lead.address && (
                                                            <div className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                                                                <MapPin size={10} className="text-slate-500 flex-shrink-0" />
                                                                <span className="truncate">{lead.address}</span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Notes */}
                                                    {lead.notes && (
                                                        <p className="text-[10px] text-slate-300 line-clamp-2 bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                                                            {lead.notes}
                                                        </p>
                                                    )}

                                                    {/* Fast Action Row: Convert to Tenant button */}
                                                    {lead.status !== "converted" && (
                                                        <button
                                                            onClick={() => handleOpenConvertModal(lead)}
                                                            className="w-full py-1.5 px-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] font-bold rounded-lg flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
                                                        >
                                                            <Zap size={12} className="text-amber-300" />
                                                            <span>Do'kon ochish (Convert)</span>
                                                        </button>
                                                    )}

                                                    {/* Communication & Stage navigation */}
                                                    <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between gap-1.5">
                                                        {/* Call & Telegram */}
                                                        <div className="flex items-center gap-1">
                                                            <a
                                                                href={`tel:${lead.phone}`}
                                                                className="p-1.5 rounded-lg bg-slate-900 hover:bg-emerald-500/20 text-slate-400 hover:text-emerald-400 border border-slate-700/60 transition-colors"
                                                                title="Qo'ng'iroq qilish"
                                                            >
                                                                <PhoneCall size={12} />
                                                            </a>
                                                            {cleanDigits && (
                                                                <a
                                                                    href={`https://t.me/+${cleanDigits}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-[#229ED9]/20 text-slate-400 hover:text-[#229ED9] border border-slate-700/60 transition-colors"
                                                                    title="Telegramda yozish"
                                                                >
                                                                    <MessageCircle size={12} />
                                                                </a>
                                                            )}
                                                        </div>

                                                        {/* Stage navigation buttons */}
                                                        <div className="flex items-center gap-1">
                                                            {sIdx > 0 && (
                                                                <button
                                                                    onClick={() => handleShiftStage(lead.id, lead.status, "prev")}
                                                                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700/60 transition-colors"
                                                                    title="Oldingi bosqichga qaytarish"
                                                                >
                                                                    <ArrowLeft size={11} />
                                                                </button>
                                                            )}
                                                            {sIdx < KANBAN_STAGES.length - 1 && (
                                                                <button
                                                                    onClick={() => handleShiftStage(lead.id, lead.status, "next")}
                                                                    className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-400 border border-sky-500/40 text-[10px] font-bold flex items-center gap-1 transition-colors"
                                                                    title="Keyingi bosqichga o'tkazish"
                                                                >
                                                                    <span>Keyingi</span>
                                                                    <ArrowRight size={10} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                /* ─── TABLE VIEW ─── */
                <div className="bg-slate-900/80 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                                <tr>
                                    <th className="py-3.5 px-4">Tashkilot</th>
                                    <th className="py-3.5 px-4">Rahbar / Mas'ul</th>
                                    <th className="py-3.5 px-4">Telefon</th>
                                    <th className="py-3.5 px-4">Holat</th>
                                    <th className="py-3.5 px-4">Sana</th>
                                    <th className="py-3.5 px-4 text-right">Amallar</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60 text-slate-300">
                                {filteredLeads.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-slate-500">
                                            Zayavkalar topilmadi
                                        </td>
                                    </tr>
                                ) : (
                                    filteredLeads.map((lead) => {
                                        const stage = KANBAN_STAGES.find((s) => s.key === lead.status) || KANBAN_STAGES[0];
                                        const cleanDigits = (lead.phone || "").replace(/\D/g, "");
                                        return (
                                            <tr key={lead.id} className="hover:bg-slate-800/40 transition-colors">
                                                <td className="py-3.5 px-4 font-bold text-white">{lead.businessName}</td>
                                                <td className="py-3.5 px-4 text-slate-400">{lead.ownerName || "-"}</td>
                                                <td className="py-3.5 px-4 font-mono font-semibold text-slate-200">{lead.phone}</td>
                                                <td className="py-3.5 px-4">
                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${stage.color}`}>
                                                        {stage.label}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-slate-500">{new Date(lead.createdAt).toLocaleDateString("uz-UZ")}</td>
                                                <td className="py-3.5 px-4 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {/* Convert button */}
                                                        {lead.status !== "converted" && (
                                                            <button
                                                                onClick={() => handleOpenConvertModal(lead)}
                                                                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold flex items-center gap-1 transition-all"
                                                                title="Do'kon ochish"
                                                            >
                                                                <Zap size={11} className="text-amber-400" />
                                                                <span>Do'kon</span>
                                                            </button>
                                                        )}

                                                        <a
                                                            href={`tel:${lead.phone}`}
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
                                                        <select
                                                            value={lead.status}
                                                            onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                                                            className="bg-slate-950 border border-slate-800 rounded-lg text-[10px] px-2 py-1 text-slate-300"
                                                        >
                                                            {KANBAN_STAGES.map((st) => (
                                                                <option key={st.key} value={st.key}>
                                                                    {st.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        <button
                                                            onClick={() => handleDeleteLead(lead.id, lead.businessName)}
                                                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 border border-slate-800 transition-colors"
                                                            title="O'chirish"
                                                        >
                                                            <Trash2 size={13} />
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

            {/* ─── ADD LEAD MODAL ─── */}
            {isAddModalOpen && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !formLoading) setIsAddModalOpen(false);
                    }}
                >
                    <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 flex-shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center">
                                    <Plus size={20} />
                                </div>
                                <h3 className="text-lg font-bold text-white">Yangi Zayavka Qabul Qilish</h3>
                            </div>
                            <button
                                onClick={() => !formLoading && setIsAddModalOpen(false)}
                                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="overflow-y-auto flex-1 px-6 py-5">
                            <form id="lead-form" onSubmit={handleAddLead} className="space-y-4">
                                {formError && (
                                    <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
                                        <AlertCircle size={14} /> <span>{formError}</span>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Tashkilot / Kafe nomi <span className="text-sky-400">*</span>
                                    </label>
                                    <div className="relative">
                                        <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            required
                                            disabled={formLoading}
                                            placeholder="Masalan: Safia Qandolat"
                                            value={businessName}
                                            onChange={(e) => setBusinessName(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500 transition-all"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Mijoz / Rahbar ismi
                                    </label>
                                    <div className="relative">
                                        <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            disabled={formLoading}
                                            placeholder="Akmal Rustamov"
                                            value={ownerName}
                                            onChange={(e) => setOwnerName(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500 transition-all"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Telefon raqami <span className="text-sky-400">*</span>
                                    </label>
                                    <div className="relative z-50">
                                        <PhoneInput
                                            value={phone}
                                            onChange={(val) => setPhone(val)}
                                            className="bg-slate-950 border-slate-800 text-white rounded-xl"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Manzil</label>
                                    <div className="relative">
                                        <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            disabled={formLoading}
                                            placeholder="Toshkent, Mirobod tumani"
                                            value={address}
                                            onChange={(e) => setAddress(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500 transition-all"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Qo'shimcha izoh</label>
                                    <textarea
                                        disabled={formLoading}
                                        rows={2}
                                        placeholder="Mijoz talablari va qiziqishi..."
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:border-sky-500 transition-all resize-none"
                                    />
                                </div>
                            </form>
                        </div>

                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex-shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsAddModalOpen(false)}
                                disabled={formLoading}
                                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-all"
                            >
                                Bekor qilish
                            </button>
                            <button
                                type="submit"
                                form="lead-form"
                                disabled={formLoading}
                                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 rounded-xl shadow-lg shadow-sky-500/25 active:scale-95 transition-all"
                            >
                                {formLoading ? "Saqlanmoqda..." : "Saqlash"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── CONVERT LEAD TO TENANT MODAL ─── */}
            {isConvertModalOpen && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !convertLoading) setIsConvertModalOpen(false);
                    }}
                >
                    <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 flex-shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                                    <Zap size={20} />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-white">Do'konga Aylantirish</h3>
                                    <p className="text-[11px] text-slate-400">Zayavkadan 1 daqiqada POS tizim ochish</p>
                                </div>
                            </div>
                            <button
                                onClick={() => !convertLoading && setIsConvertModalOpen(false)}
                                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="overflow-y-auto flex-1 px-6 py-5">
                            <form id="convert-form" onSubmit={handleConvertSubmit} className="space-y-4">
                                {convertError && (
                                    <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
                                        <AlertCircle size={14} /> <span>{convertError}</span>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Do'kon / Restoran nomi <span className="text-emerald-400">*</span>
                                    </label>
                                    <input
                                        required
                                        disabled={convertLoading}
                                        value={shopName}
                                        onChange={(e) => setShopName(e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Mijoz F.I.Sh
                                    </label>
                                    <input
                                        disabled={convertLoading}
                                        value={convertOwnerName}
                                        onChange={(e) => setConvertOwnerName(e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Telefon raqami (Login) <span className="text-emerald-400">*</span>
                                    </label>
                                    <div className="relative z-50">
                                        <PhoneInput
                                            value={convertPhone}
                                            onChange={(val) => setConvertPhone(val)}
                                            className="bg-slate-950 border-slate-800 text-white rounded-xl"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Manzil
                                    </label>
                                    <input
                                        disabled={convertLoading}
                                        value={convertAddress}
                                        onChange={(e) => setConvertAddress(e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Admin Paroli <span className="text-emerald-400">*</span>
                                    </label>
                                    <input
                                        required
                                        disabled={convertLoading}
                                        value={adminPassword}
                                        onChange={(e) => setAdminPassword(e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
                                    />
                                </div>
                            </form>
                        </div>

                        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex-shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsConvertModalOpen(false)}
                                disabled={convertLoading}
                                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-all"
                            >
                                Bekor qilish
                            </button>
                            <button
                                type="submit"
                                form="convert-form"
                                disabled={convertLoading}
                                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 rounded-xl shadow-lg shadow-emerald-500/25 active:scale-95 transition-all"
                            >
                                {convertLoading ? "Ochilmoqda..." : "Do'konni Tasdiqlash"}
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
                                Zayavka "Mijozga Aylandi" bosqichiga o'tkazildi va login ma'lumotlari yaratildi.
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
                                onClick={copyTenantDetails}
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

export default function AgentLeads() {
    return (
        <Suspense fallback={<div className="p-10 text-slate-400">Yuklanmoqda...</div>}>
            <AgentLeadsContent />
        </Suspense>
    );
}
