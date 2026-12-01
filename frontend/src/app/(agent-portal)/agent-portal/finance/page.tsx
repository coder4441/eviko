"use client";

export const dynamic = "force-dynamic";

import { useSuperAdminStore } from "../../../../lib/superAdminStore";
import { useAgentStore } from "../../../../lib/agentStore";
import { useEffect, useState, useMemo } from "react";
import { 
    Wallet, TrendingUp, Award, Calculator, CreditCard, 
    ArrowUpRight, CheckCircle2, AlertCircle, Clock, ShieldCheck, 
    Sparkles, ChevronRight, X, Send, HelpCircle, Building2
} from "lucide-react";

export default function AgentFinance() {
    const { currentUser } = useSuperAdminStore();
    const { tenants, fetchTenants, isLoading } = useAgentStore();

    // Calculator state
    const [calcShops, setCalcShops] = useState(10);

    // Payout modal state
    const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
    const [cardNumber, setCardNumber] = useState("");
    const [cardHolder, setCardHolder] = useState(currentUser?.name || "");
    const [payoutAmount, setPayoutAmount] = useState("");
    const [payoutLoading, setPayoutLoading] = useState(false);
    const [payoutSuccess, setPayoutSuccess] = useState(false);
    const [payoutError, setPayoutError] = useState("");

    useEffect(() => {
        if (currentUser?.agentCode) {
            fetchTenants(currentUser.agentCode);
        }
    }, [currentUser?.agentCode, fetchTenants]);

    // Financial calculations
    const activeTenants = tenants.filter(t => t.status === "active").length;
    const totalTenants = tenants.length;

    // Commission rules: 100,000 UZS onboarding bonus + 20% recurring (60,000 UZS/month)
    const totalEarned = (totalTenants * 100000) + (activeTenants * 60000);
    const availableBalance = Math.max(0, totalEarned); // Available for withdrawal
    const monthlyRecurring = activeTenants * 60000;

    // Monthly Target Progress (10 shops goal)
    const monthlyTarget = 10;
    const targetProgress = Math.min(100, Math.round((activeTenants / monthlyTarget) * 100));

    // Agent Tier logic
    const currentTier = useMemo(() => {
        if (activeTenants >= 20) return { name: "Platina Agent", color: "from-cyan-400 to-blue-500", icon: "💎", rate: "30%", bonus: "1,500,000 UZS" };
        if (activeTenants >= 10) return { name: "Oltin Agent", color: "from-amber-400 to-yellow-500", icon: "🥇", rate: "25%", bonus: "500,000 UZS" };
        if (activeTenants >= 5) return { name: "Kumush Agent", color: "from-slate-300 to-slate-400", icon: "🥈", rate: "20%", bonus: "200,000 UZS" };
        return { name: "Bronza Agent", color: "from-amber-600 to-amber-700", icon: "🥉", rate: "15%", bonus: "0 UZS" };
    }, [activeTenants]);

    // Calculator projections
    const calcOnboarding = calcShops * 100000;
    const calcMonthly = calcShops * 60000;
    const calcAnnual = (calcOnboarding) + (calcMonthly * 12);

    // Format card input (8600 ****)
    const handleCardInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value.replace(/\D/g, "").slice(0, 16);
        setCardNumber(val.replace(/(.{4})/g, "$1 ").trim());
    };

    // Submit payout request
    const handlePayoutSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setPayoutLoading(true);
        setPayoutError("");

        try {
            const rawCard = cardNumber.replace(/\s/g, "");
            if (rawCard.length < 16) {
                throw new Error("Karta raqami 16 ta raqamdan iborat bo'lishi kerak!");
            }

            const amountNum = parseInt(payoutAmount.replace(/\D/g, ""), 10);
            if (!amountNum || amountNum < 50000) {
                throw new Error("Minimal yechish summasi: 50,000 UZS");
            }

            if (amountNum > availableBalance && availableBalance > 0) {
                throw new Error(`Balansingizda yetarli mablag' yo'q (Mavjud: ${availableBalance.toLocaleString()} UZS)`);
            }

            const res = await fetch("/api/agent/payout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    agentCode: currentUser?.agentCode,
                    amount: amountNum,
                    cardNumber: rawCard,
                    cardHolder,
                    phone: currentUser?.phone,
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "So'rov yuborishda xatolik");

            setPayoutSuccess(true);
        } catch (err: any) {
            setPayoutError(err.message || "Xatolik yuz berdi");
        } finally {
            setPayoutLoading(false);
        }
    };

    return (
        <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/80 p-6 rounded-3xl border border-slate-800 shadow-xl">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl">{currentTier.icon}</span>
                        <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-gradient-to-r text-white shadow-sm font-sans tracking-wide uppercase">
                            {currentTier.name}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">({currentTier.rate} komissiya)</span>
                    </div>
                    <h1 className="text-2xl font-black text-white flex items-center gap-2">
                        <Wallet className="text-emerald-400" /> Moliya & Bonuslar Markazi
                    </h1>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Ulangan do'konlardan hisoblangan daromadlar, oylik tushum va to'lovlar monitoringi
                    </p>
                </div>

                <button
                    onClick={() => {
                        setPayoutAmount(availableBalance.toString());
                        setPayoutSuccess(false);
                        setPayoutError("");
                        setIsPayoutModalOpen(true);
                    }}
                    className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-500/25 active:scale-95 transition-all"
                >
                    <CreditCard size={16} />
                    <span>Pul Yechishga So'rov</span>
                </button>
            </div>

            {/* ─── Financial KPI Cards ─── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Total Earned */}
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Jami Daromad</span>
                        <span className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold">
                            💰
                        </span>
                    </div>
                    <div className="text-2xl font-black text-white">{totalEarned.toLocaleString()} UZS</div>
                    <div className="text-[11px] text-emerald-400 mt-1 font-medium flex items-center gap-1">
                        <ArrowUpRight size={13} /> Barcha ulanish va oylik to'lovlar
                    </div>
                </div>

                {/* Available Balance */}
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Yechib Olishga Tayyor</span>
                        <span className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center justify-center font-bold">
                            💳
                        </span>
                    </div>
                    <div className="text-2xl font-black text-sky-400">{availableBalance.toLocaleString()} UZS</div>
                    <div className="text-[11px] text-slate-400 mt-1">Kartangizga o'tkazish mumkin</div>
                </div>

                {/* Monthly Recurring Passive Income */}
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Oylik Passiv Tushum</span>
                        <span className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center font-bold">
                            🔄
                        </span>
                    </div>
                    <div className="text-2xl font-black text-purple-400">{monthlyRecurring.toLocaleString()} UZS/oy</div>
                    <div className="text-[11px] text-slate-400 mt-1 font-medium">Faol {activeTenants} ta do'kon obunalaridan</div>
                </div>

                {/* Current Tier */}
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Agent Darajasi</span>
                        <span className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center font-bold">
                            🏆
                        </span>
                    </div>
                    <div className="text-xl font-black text-white">{currentTier.name}</div>
                    <div className="text-[11px] text-amber-400 mt-1 font-semibold">Har to'lovdan {currentTier.rate} ulush</div>
                </div>
            </div>

            {/* ─── Target Progress Bar & Interactive Calculator Grid ─── */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Monthly Goal & Level Progress */}
                <div className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between space-y-5">
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <h2 className="text-base font-bold text-white flex items-center gap-2">
                                <Award className="text-amber-400" size={18} /> Oylik Sotuv Maqsadi
                            </h2>
                            <span className="text-xs font-mono font-bold text-sky-400 bg-sky-500/10 px-2.5 py-0.5 rounded-full border border-sky-500/30">
                                {activeTenants} / {monthlyTarget} do'kon
                            </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            Oyiga 10 ta do'kon ulash maqsadini bajaring va qo'shimcha <strong>500,000 UZS maxsus bonus</strong>ga ega bo'ling!
                        </p>
                    </div>

                    {/* Progress Bar */}
                    <div>
                        <div className="flex justify-between text-xs font-semibold mb-2">
                            <span className="text-slate-400">Reja bajarilishi</span>
                            <span className="text-emerald-400 font-bold">{targetProgress}%</span>
                        </div>
                        <div className="w-full bg-slate-950 rounded-full h-3.5 p-0.5 border border-slate-800 overflow-hidden">
                            <div 
                                className="bg-gradient-to-r from-sky-500 via-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-700 shadow-sm"
                                style={{ width: `${targetProgress}%` }}
                            />
                        </div>
                        <div className="flex justify-between items-center text-[11px] text-slate-500 mt-2">
                            <span>Boshlanish (0)</span>
                            <span>Keyingi bonusgacha: {Math.max(0, monthlyTarget - activeTenants)} ta do'kon</span>
                        </div>
                    </div>

                    {/* Tier Benefits List */}
                    <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-4 space-y-2.5 text-xs">
                        <div className="font-bold text-slate-300 uppercase text-[10px] tracking-wider mb-1">
                            Darajalar va Imtiyozlar:
                        </div>
                        <div className="flex items-center justify-between text-slate-400 py-1 border-b border-slate-800/50">
                            <span>🥉 Bronza (1-4 do'kon)</span>
                            <span className="font-bold text-white font-mono">15% komissiya</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-400 py-1 border-b border-slate-800/50">
                            <span>🥈 Kumush (5-9 do'kon)</span>
                            <span className="font-bold text-white font-mono">20% komissiya</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-400 py-1 border-b border-slate-800/50">
                            <span>🥇 Oltin (10-19 do'kon)</span>
                            <span className="font-bold text-amber-400 font-mono">25% + 500k UZS</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-400 py-1">
                            <span>💎 Platina (20+ do'kon)</span>
                            <span className="font-bold text-cyan-400 font-mono">30% + VIP Menejer</span>
                        </div>
                    </div>
                </div>

                {/* ─── Interactive Profit & Commission Calculator ─── */}
                <div className="lg:col-span-7 bg-gradient-to-br from-slate-900/90 via-slate-900 to-indigo-950/30 border border-sky-500/20 rounded-3xl p-6 flex flex-col justify-between space-y-6">
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <h2 className="text-base font-bold text-white flex items-center gap-2">
                                <Calculator className="text-sky-400" size={18} /> Daromad & Bonus Kalkulyatori
                            </h2>
                            <span className="text-[11px] text-sky-400 font-semibold bg-sky-500/10 px-2 py-0.5 rounded-lg border border-sky-500/30">
                                Interaktiv
                            </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            Quyidagi slayderni surib, nechta do'kon ulasangiz qancha daromad topishingizni hisoblab ko'ring:
                        </p>
                    </div>

                    {/* Slider */}
                    <div className="space-y-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                        <div className="flex justify-between items-center">
                            <span className="text-xs font-semibold text-slate-300">Ulanadigan do'konlar soni:</span>
                            <span className="text-xl font-black text-sky-400 font-mono">{calcShops} ta do'kon</span>
                        </div>
                        <input
                            type="range"
                            min="1"
                            max="50"
                            value={calcShops}
                            onChange={(e) => setCalcShops(parseInt(e.target.value, 10))}
                            className="w-full accent-sky-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                            <span>1 ta</span>
                            <span>10 ta</span>
                            <span>25 ta</span>
                            <span>50 ta do'kon</span>
                        </div>
                    </div>

                    {/* Calculator Results */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 text-center">
                            <div className="text-[10px] text-slate-400 uppercase font-semibold">Bir Martalik Bonus</div>
                            <div className="text-base font-black text-emerald-400 mt-1 font-mono">
                                {calcOnboarding.toLocaleString()} UZS
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">Ulanish bilanoq</div>
                        </div>

                        <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-slate-800/80 text-center">
                            <div className="text-[10px] text-slate-400 uppercase font-semibold">Oylik Passiv Tushum</div>
                            <div className="text-base font-black text-sky-400 mt-1 font-mono">
                                {calcMonthly.toLocaleString()} UZS
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">Har oy hisobingizga</div>
                        </div>

                        <div className="bg-slate-950/80 p-3.5 rounded-2xl border border-sky-500/30 text-center bg-sky-500/5">
                            <div className="text-[10px] text-sky-300 uppercase font-semibold">Yillik Jami Daromad</div>
                            <div className="text-base font-black text-amber-300 mt-1 font-mono">
                                {calcAnnual.toLocaleString()} UZS
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">1 yillik tushum</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ─── Commission Logs by Connected Shops ─── */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
                    <div>
                        <h2 className="text-base font-bold text-white flex items-center gap-2">
                            <TrendingUp size={18} className="text-emerald-400" /> Ulangan Do'konlar va Bonuslar Ro'yxati
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">Har bir tashkilotdan hisoblangan bir martalik va oylik daromadlaringiz</p>
                    </div>
                    <span className="text-xs font-mono text-slate-400 bg-slate-950 px-3 py-1 rounded-xl border border-slate-800">
                        Jami: {tenants.length} ta operatsiya
                    </span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                            <tr>
                                <th className="py-3 px-4">Tashkilot</th>
                                <th className="py-3 px-4">Do'kon Kodi</th>
                                <th className="py-3 px-4">Ulanish Sanasi</th>
                                <th className="py-3 px-4">Tushum Turi</th>
                                <th className="py-3 px-4">Holat</th>
                                <th className="py-3 px-4 text-right">Bonus Summasi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 text-slate-300">
                            {tenants.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-slate-500">
                                        Hozircha daromadlar mavjud emas. Yangi do'kon ochib bonus olishingiz mumkin!
                                    </td>
                                </tr>
                            ) : (
                                tenants.map((tenant, idx) => (
                                    <tr key={tenant.id} className="hover:bg-slate-800/40 transition-colors">
                                        <td className="py-3.5 px-4 font-bold text-white">
                                            {tenant.shopName}
                                        </td>
                                        <td className="py-3.5 px-4 font-mono text-sky-400">
                                            {tenant.shopCode}
                                        </td>
                                        <td className="py-3.5 px-4 text-slate-400">
                                            {new Date(tenant.createdAt).toLocaleDateString("uz-UZ")}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span className="text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                                                Ulanish Bonusi (1-oy)
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                                                <CheckCircle2 size={11} /> Hisoblandi
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 text-right font-black text-emerald-400 font-mono text-sm">
                                            +100,000 UZS
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ─── PAYOUT / WITHDRAWAL MODAL ─── */}
            {isPayoutModalOpen && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !payoutLoading) setIsPayoutModalOpen(false);
                    }}
                >
                    <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl flex flex-col space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                                    <CreditCard size={20} />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-white">Pul Yechishga So'rov</h3>
                                    <p className="text-[11px] text-slate-400">Karta raqamingizga o'tkazib beriladi</p>
                                </div>
                            </div>
                            <button
                                onClick={() => !payoutLoading && setIsPayoutModalOpen(false)}
                                className="w-8 h-8 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {payoutSuccess ? (
                            <div className="text-center py-6 space-y-3">
                                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                                    <CheckCircle2 size={28} />
                                </div>
                                <h4 className="text-sm font-bold text-white">So'rovingiz Qabul Qilindi!</h4>
                                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                                    Adminlar tez orada tekshirib, ko'rsatilgan kartangizga pulni o'tkazib beradi.
                                </p>
                                <button
                                    onClick={() => setIsPayoutModalOpen(false)}
                                    className="mt-4 px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all"
                                >
                                    Tushundim
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handlePayoutSubmit} className="space-y-4">
                                {payoutError && (
                                    <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-xs font-semibold flex items-center gap-2">
                                        <AlertCircle size={14} /> <span>{payoutError}</span>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Karta Raqami (Uzcard / Humo) <span className="text-emerald-400">*</span>
                                    </label>
                                    <input
                                        required
                                        disabled={payoutLoading}
                                        placeholder="8600 0000 0000 0000"
                                        value={cardNumber}
                                        onChange={handleCardInput}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono text-sm tracking-wider focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                                        Karta Egasi F.I.Sh <span className="text-emerald-400">*</span>
                                    </label>
                                    <input
                                        required
                                        disabled={payoutLoading}
                                        placeholder="Ogabek Rahimov"
                                        value={cardHolder}
                                        onChange={(e) => setCardHolder(e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-1.5">
                                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide">
                                            Summa (UZS) <span className="text-emerald-400">*</span>
                                        </label>
                                        <span className="text-[11px] text-slate-400 font-mono">
                                            Mavjud: {availableBalance.toLocaleString()} UZS
                                        </span>
                                    </div>
                                    <input
                                        required
                                        type="number"
                                        min="50000"
                                        disabled={payoutLoading}
                                        value={payoutAmount}
                                        onChange={(e) => setPayoutAmount(e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                                    <button
                                        type="button"
                                        disabled={payoutLoading}
                                        onClick={() => setIsPayoutModalOpen(false)}
                                        className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 rounded-xl transition-all"
                                    >
                                        Bekor qilish
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={payoutLoading}
                                        className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 rounded-xl shadow-lg shadow-emerald-500/25 active:scale-95 transition-all"
                                    >
                                        {payoutLoading ? "Yuborilmoqda..." : "So'rovni Yuborish"}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
