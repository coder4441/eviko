"use client";

import React, { useState, useEffect, useMemo } from "react";
import useSWR from "swr";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    ShoppingBag, Wallet, TrendingUp, TrendingDown,
    DollarSign, Package, Users, CreditCard,
    Calendar, Clock, X, CheckCircle,
    RefreshCw, FileText, Search, Printer,
    UtensilsCrossed, ChevronRight, Tv, Smartphone, Bike, CalendarCheck, Warehouse, Settings
} from "lucide-react";
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import { useStore } from "@/lib/store";
import { useFrontendStore } from "@/lib/frontend/store";
import { formatCurrency } from "@/lib/mockData";
import DateRangePicker, { type DateRange } from "@/components/ui/DateRangePicker";
import { useLang } from "@/lib/LangContext";

const fmt = (n: number) => Math.round(n || 0).toLocaleString();

// ─── Types ────────────────────────────────────────────────────────────────────
interface UbtStats {
    today: {
        revenue: number;
        count: number;
        byMethod: Record<string, { total: number; count: number }>;
    };
    hourly: { hour: string; amount: number }[];
    tables: { total: number; occupied: number; reserved: number; free: number };
    pendingDeliveries: number;
    finance: { totalIncome: number; totalExpense: number; netProfit: number };
    debt: { qarzdorlar: number; bizningQarz: number };
}

const EMPTY_STATS: UbtStats = {
    today: { revenue: 0, count: 0, byMethod: {} },
    hourly: Array.from({ length: 24 }, (_, h) => ({ hour: `${String(h).padStart(2, "0")}:00`, amount: 0 })),
    tables: { total: 0, occupied: 0, reserved: 0, free: 0 },
    pendingDeliveries: 0,
    finance: { totalIncome: 0, totalExpense: 0, netProfit: 0 },
    debt: { qarzdorlar: 0, bizningQarz: 0 },
};

// ─── Akt Sverka Modal ───────────────────────────────────────────────────────
function AktSverkaModal({ data, onClose }: { data: any, onClose: () => void }) {
    const handlePrint = () => { window.print(); };
    if (!data) return null;

    const isPreview = data.isPreview;

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white rounded-2xl w-full max-w-lg border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between no-print">
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <FileText size={16} className="text-blue-600" />
                        {isPreview ? "Akt Sverka (To'lovdan oldin)" : "To'lov Qabzi (Akt Sverka)"}
                    </h2>
                    <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                        <X size={18} />
                    </button>
                </div>

                <div className="p-6 text-slate-800 text-sm print-area">
                    <div className="text-center mb-5 pb-3 border-b border-slate-200">
                        <h1 className="text-lg font-black text-slate-900 tracking-wider">EVIKO RESTORAN</h1>
                        <p className="text-xs text-slate-500 mt-0.5">Solishtirma Dalolatnoma (Akt Sverka)</p>
                        <p className="text-[11px] text-slate-400 mt-1">{data.date}</p>
                    </div>

                    <div className="space-y-2 mb-5">
                        <div className="flex justify-between">
                            <span className="text-slate-500">Mijoz / Hamkor:</span>
                            <span className="font-bold text-slate-800">{data.customerName}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Holat turi:</span>
                            <span className="font-bold text-slate-800">
                                {data.isOurDebt ? "Bizning qarzimiz" : "Mijozning qarzi"}
                            </span>
                        </div>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                        {isPreview ? (
                            <div className="flex justify-between items-center">
                                <span className="text-slate-600 font-bold">Joriy qarz summasi:</span>
                                <span className="text-rose-600 font-black text-xl">
                                    {fmt(data.currentDebt)} <span className="text-xs font-bold">so'm</span>
                                </span>
                            </div>
                        ) : (
                            <>
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-slate-500">Oldingi qarz:</span>
                                    <span className="text-rose-600 font-bold">{fmt(data.oldDebt)} so'm</span>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                    <span className="text-slate-500">To'landi:</span>
                                    <span className="text-emerald-600 font-black">- {fmt(data.paidAmount)} so'm</span>
                                </div>
                                <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-300">
                                    <span className="text-slate-800 font-bold text-sm">Qolgan qarz:</span>
                                    <span className="text-slate-900 font-black text-base">
                                        {fmt(data.newDebt)} <span className="text-xs font-bold">so'm</span>
                                    </span>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="text-center mt-6 pt-4 border-t border-dashed border-slate-300">
                        <p className="text-[10px] text-slate-400 font-bold tracking-widest uppercase mb-4">
                            {isPreview ? "Berilgan hujjat sifatida tasdiqlansin" : "To'lov tasdiqlandi"}
                        </p>
                        <div className="grid grid-cols-2 gap-6">
                            <div className="text-center">
                                <p className="text-[10px] text-slate-500 font-semibold mb-5">Mijoz imzosi</p>
                                <div className="border-b border-slate-400 w-full" />
                            </div>
                            <div className="text-center">
                                <p className="text-[10px] text-slate-500 font-semibold mb-5">Kassir imzosi</p>
                                <div className="border-b border-slate-400 w-full" />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-3 bg-slate-50 border-t border-slate-200 flex gap-2 no-print">
                    <button onClick={onClose} className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-600 text-xs font-bold hover:bg-slate-100 transition-colors">
                        Yopish
                    </button>
                    <button onClick={handlePrint} className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs hover:bg-blue-700 transition-colors flex items-center justify-center gap-1.5">
                        <Printer size={14} /> Chop etish
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── Debt Ledger Modal ────────────────────────────────────────────────────────
function DebtDetailsModal({ type, onClose, data, loading, onRefresh, onSverkaGenerated }: any) {
    const [paying, setPaying] = useState<string | null>(null);
    const [previewSverka, setPreviewSverka] = useState<any>(null);

    if (!type) return null;

    const isOurDebt = type === "bizningQarz";
    const headerColor = isOurDebt ? "text-rose-600" : "text-emerald-600";
    const headerTitle = isOurDebt ? "Bizning Qarzlarimiz (Chiqim tarixi)" : "Qarzdorlar (Mijozlar qarzi tarixi)";

    const handlePay = async (id: string, fullAmount: number, currentPaid: number, title: string) => {
        const remaining = fullAmount - currentPaid;
        const inputStr = window.prompt(`Qarzni kiriting (Qolgan qarz: ${fmt(remaining)} so'm):\n\n(${title})`, remaining.toString());
        if (!inputStr) return;

        const amountToPay = parseInt(inputStr.replace(/\D/g, ""), 10);
        if (isNaN(amountToPay) || amountToPay <= 0) return alert("Noto'g'ri summa kiritildi");

        const isFullPayment = amountToPay >= remaining;

        setPaying(id);
        try {
            const res = await fetch("/api/eviko/stats/debts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, amount: amountToPay, title, isOurDebt, isFullPayment })
            });
            if (res.ok) {
                if (onSverkaGenerated) {
                    onSverkaGenerated({
                        customerName: title,
                        date: new Date().toLocaleString("uz-UZ"),
                        oldDebt: remaining,
                        paidAmount: amountToPay,
                        newDebt: remaining - amountToPay,
                        isOurDebt
                    });
                }
                onRefresh();
            }
        } catch (e) {
            console.error(e);
        } finally {
            setPaying(null);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white rounded-2xl w-full max-w-4xl border border-slate-200 shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
                <div className="px-5 py-3.5 flex items-center justify-between border-b border-slate-200 bg-slate-50">
                    <h2 className={`text-sm font-black uppercase tracking-wider flex items-center gap-2 ${headerColor}`}>
                        {isOurDebt ? <TrendingDown size={16} /> : <Users size={16} />}
                        {headerTitle}
                    </h2>
                    <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors">
                        <X size={18} />
                    </button>
                </div>

                <div className="p-4 overflow-y-auto flex-1 bg-slate-50/50">
                    {loading ? (
                        <div className="flex justify-center items-center py-16">
                            <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-blue-600 animate-spin" />
                        </div>
                    ) : (data &&
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Left Column */}
                            <div className="space-y-3">
                                <h3 className="text-xs font-bold text-slate-700 border-b border-slate-200 pb-1.5">
                                    {isOurDebt ? "Kassadan Olingan Qarzlar (Kirim)" : "Qarzga berilgan savdolar (Cheklar)"}
                                </h3>
                                <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
                                    {(isOurDebt ? data.bizningQarz?.olingan : data.qarzdorlar?.transactions)?.map((t: any) => {
                                        const fallbackInfo = (t.notes ? t.notes.replace(" | TOLANGAN", "") : "") || t.description || t.category || "Ma'lumot yo'q";
                                        const cName = t.customer?.name;
                                        const tName = cName ? cName : `Noma'lum Mijoz (${fallbackInfo})`;

                                        const trxRef = isOurDebt ? `(Harakat #${t.id.slice(-6).toUpperCase()})` : `(Trx #${t.id.slice(-6).toUpperCase()})`;
                                        const relatedPayments = (isOurDebt ? data.bizningQarz?.uzilgan : data.qarzdorlar?.payments)?.filter((p: any) => p.description && p.description.includes(trxRef)) || [];
                                        const alreadyPaid = relatedPayments.reduce((acc: number, p: any) => acc + p.amount, 0);
                                        const remainingAmount = t.amount - alreadyPaid;

                                        if (remainingAmount <= 0) return null;

                                        return (
                                            <div key={t.id} className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs relative">
                                                {alreadyPaid > 0 && (
                                                    <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-bl-lg rounded-tr-xl">
                                                        Qisman to'langan
                                                    </div>
                                                )}
                                                <div className="flex justify-between items-start mb-2">
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-800">{tName}</p>
                                                        <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                                            <Clock size={10} /> {new Date(t.createdAt || t.date).toLocaleString("uz-UZ")}
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className={`font-black text-sm ${isOurDebt ? "text-emerald-600" : "text-rose-600"}`}>
                                                            {isOurDebt ? "+" : "-"} {fmt(remainingAmount)} <span className="text-[10px] font-bold">so'm</span>
                                                        </p>
                                                        {alreadyPaid > 0 && (
                                                            <p className="text-[9px] text-slate-400 line-through">{fmt(t.amount)} so'm</p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
                                                    <p className="text-[9px] text-slate-400 font-mono">ID: {t.id.slice(-6)}</p>
                                                    <div className="flex gap-1.5">
                                                        <button
                                                            onClick={() => setPreviewSverka({ isPreview: true, customerName: tName, date: new Date().toLocaleString("uz-UZ"), currentDebt: remainingAmount, isOurDebt })}
                                                            className="px-2 py-1 rounded-md text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors flex items-center gap-1">
                                                            <Printer size={10} /> Sverka
                                                        </button>
                                                        <button onClick={() => handlePay(t.id, t.amount, alreadyPaid, tName)} disabled={paying === t.id}
                                                            className="px-2.5 py-1 rounded-md text-[10px] font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-1">
                                                            {paying === t.id ? <div className="w-2.5 h-2.5 rounded-full border-2 border-white/30 border-t-white animate-spin" /> : <CheckCircle size={10} />}
                                                            To'lash
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {previewSverka && <AktSverkaModal data={previewSverka} onClose={() => setPreviewSverka(null)} />}
                                    {(isOurDebt ? data.bizningQarz?.olingan : data.qarzdorlar?.transactions)?.length === 0 && (
                                        <div className="p-6 text-center text-slate-400 text-xs font-semibold bg-white rounded-xl border border-slate-200">Ma'lumot topilmadi</div>
                                    )}
                                </div>
                            </div>

                            {/* Right Column */}
                            <div className="space-y-3">
                                <h3 className="text-xs font-bold text-slate-700 border-b border-slate-200 pb-1.5">
                                    {isOurDebt ? "Uzilgan Qarzlar (Chiqim tarixi)" : "Qaytarilgan qarz tushumlari (Kirim)"}
                                </h3>
                                <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
                                    {(isOurDebt ? data.bizningQarz?.uzilgan : data.qarzdorlar?.payments)?.map((p: any) => (
                                        <div key={p.id} className="p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <p className="text-xs font-bold text-slate-800">{p.description || p.category || "Izohsiz"}</p>
                                                    <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                                                        <Clock size={10} /> {new Date(p.createdAt || p.date).toLocaleString("uz-UZ")}
                                                    </p>
                                                </div>
                                                <p className={`font-black text-xs ${isOurDebt ? "text-rose-600" : "text-emerald-600"}`}>
                                                    {isOurDebt ? "-" : "+"} {fmt(p.amount)} <span className="text-[9px]">so'm</span>
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                    {(isOurDebt ? data.bizningQarz?.uzilgan : data.qarzdorlar?.payments)?.length === 0 && (
                                        <div className="p-6 text-center text-slate-400 text-xs font-semibold bg-white rounded-xl border border-slate-200">Ma'lumot topilmadi</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ─── Compact Hourly Chart ─────────────────────────────────────────────────────
function CompactHourlyChart({ data }: { data: { hour: string; amount: number }[] }) {
    const total = data.reduce((s, d) => s + d.amount, 0);
    const peak = data.reduce((max, d) => d.amount > max.amount ? d : max, { hour: "--", amount: 0 });
    const nonZero = data.filter(d => d.amount > 0);
    const avgHour = nonZero.length > 0 ? Math.round(nonZero.reduce((s, d) => s + d.amount, 0) / nonZero.length) : 0;

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (!active || !payload?.length) return null;
        const val: number = payload[0].value;
        const isPeak = label === peak.hour;
        return (
            <div className="bg-white/95 backdrop-blur-sm border border-blue-200 rounded-lg px-2.5 py-1.5 shadow-md">
                <p className="text-[9px] font-bold text-slate-500 uppercase">{label}</p>
                <p className="text-xs font-black text-blue-600">
                    {val.toLocaleString()} <span className="text-[9px] font-semibold text-slate-400">so'm</span>
                </p>
                {isPeak && <p className="text-[8px] text-amber-600 font-bold mt-0.5">⚡ Eng yuqori soat</p>}
            </div>
        );
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-xs flex flex-col justify-between">
            {/* Header */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
                        <TrendingUp size={13} />
                    </div>
                    <div>
                        <p className="text-xs font-extrabold text-slate-800 leading-none">Soatlik savdo dinamikasi</p>
                    </div>
                </div>
                {peak.amount > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        ⚡ {peak.hour} eng faol ({fmt(peak.amount)} so'm)
                    </span>
                )}
            </div>

            {/* Area Chart */}
            <div className="w-full h-[125px]">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ top: 4, right: 6, bottom: 0, left: -20 }}>
                        <defs>
                            <linearGradient id="hourGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.25} />
                                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis
                            dataKey="hour"
                            tick={{ fontSize: 9, fill: "#94a3b8", fontWeight: 600 }}
                            axisLine={false} tickLine={false}
                            interval={3}
                        />
                        <YAxis
                            tick={{ fontSize: 8, fill: "#94a3b8", fontWeight: 600 }}
                            axisLine={false} tickLine={false}
                            tickFormatter={(v: number) => v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`}
                            width={32}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Area
                            type="monotone"
                            dataKey="amount"
                            stroke="#3b82f6"
                            strokeWidth={2}
                            fill="url(#hourGrad)"
                            dot={false}
                            activeDot={{ r: 4, fill: "#2563eb", stroke: "#fff", strokeWidth: 1.5 }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            {/* Mini KPI Strip */}
            <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-100 text-center">
                <div>
                    <p className="text-[9px] uppercase font-bold text-slate-400">Jami</p>
                    <p className="text-[11px] font-black text-blue-600">{fmt(total)} so'm</p>
                </div>
                <div>
                    <p className="text-[9px] uppercase font-bold text-slate-400">Eng yuqori</p>
                    <p className="text-[11px] font-black text-amber-600">{fmt(peak.amount)} so'm</p>
                </div>
                <div>
                    <p className="text-[9px] uppercase font-bold text-slate-400">O'rtacha/soat</p>
                    <p className="text-[11px] font-black text-emerald-600">{fmt(avgHour)} so'm</p>
                </div>
            </div>
        </div>
    );
}

// ─── MAIN DASHBOARD PAGE ──────────────────────────────────────────────────────
export default function UbtPage() {
    const { t } = useLang();
    const router = useRouter();

    const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
    const [dateFilter, setDateFilter] = useState<{ timeframe: string; range: DateRange }>({
        timeframe: "today",
        range: null
    });

    type Period = "hourly" | "daily" | "monthly" | "yearly" | "custom";
    const [period, setPeriod] = useState<Period>("daily");
    const [showCalendar, setShowCalendar] = useState(false);
    const [customFrom, setCustomFrom] = useState("");
    const [customTo, setCustomTo] = useState("");

    const periodLabels: Record<Period, string> = {
        hourly: "Soatlik",
        daily: "Kunlik",
        monthly: "Oylik",
        yearly: "Yillik",
        custom: "Kalendar",
    };

    const dishQuery = dateFilter.range
        ? `/api/eviko/reports-data?from=${dateFilter.range.from}&to=${dateFilter.range.to}`
        : `/api/eviko/reports-data?timeframe=${dateFilter.timeframe}`;

    const store = useStore();

    const fetcher = async (url: string) => {
        const res = await fetch(url);
        if (res.status === 401) {
            useFrontendStore.getState().logout();
            window.location.replace("/");
            return;
        }
        if (!res.ok) throw new Error("Stats fetch failed");
        return res.json();
    };

    const statsUrl = (() => {
        if (period === "custom" && customFrom && customTo)
            return `/api/eviko/stats?period=custom&from=${customFrom}&to=${customTo}`;
        return `/api/eviko/stats?period=${period}`;
    })();

    const { data: swrStats, isLoading: swrLoading, mutate } = useSWR(
        statsUrl,
        fetcher,
        {
            refreshInterval: period === "hourly" ? 15_000 : 30_000,
            revalidateOnFocus: true,
            dedupingInterval: 5_000,
            onSuccess: () => setLastRefresh(new Date()),
        }
    );

    const stats = swrStats ?? EMPTY_STATS;
    const loading = swrLoading && !swrStats;

    const { data: reportsData } = useSWR(
        dishQuery,
        fetcher,
        { refreshInterval: 60_000, revalidateOnFocus: true }
    );

    const DISH_DATA = useMemo(() => {
        if (!reportsData?.topDishes) return [];
        return reportsData.topDishes;
    }, [reportsData]);

    const [debtModalType, setDebtModalType] = useState<"qarzdorlar" | "bizningQarz" | null>(null);
    const [debtData, setDebtData] = useState<any>(null);
    const [debtLoading, setDebtLoading] = useState(false);
    const [sverkaData, setSverkaData] = useState<any>(null);

    const openDebtModal = async (type: "qarzdorlar" | "bizningQarz") => {
        setDebtModalType(type);
        setDebtLoading(true);
        try {
            const res = await fetch("/api/eviko/stats/debts");
            const data = await res.json();
            if (data.success) {
                setDebtData(data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setDebtLoading(false);
        }
    };

    useEffect(() => {
        store.fetchSmartTables();
    }, []);

    const totalRevenue = stats.today.revenue;

    return (
        <div className="p-3.5 space-y-3 max-w-[1600px] mx-auto animate-fade-in">
            {/* ── 1. Compact Header Bar ── */}
            <div className="flex items-center justify-between flex-wrap gap-2 bg-white rounded-xl px-3.5 py-2 border border-slate-200/80 shadow-xs">
                <div>
                    <h1 className="text-base font-black text-slate-800 leading-none">
                        {t('ubt.title') || "Boshqaruv paneli"}
                    </h1>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5 leading-none">
                        Asosiy ko'rsatkichlar va savdo dinamikasi
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {/* Period Tabs */}
                    <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 border border-slate-200/60">
                        {(["hourly", "daily", "monthly", "yearly", "custom"] as Period[]).map((p) => (
                            <button
                                key={p}
                                onClick={() => {
                                    setPeriod(p);
                                    if (p === "custom") setShowCalendar(true);
                                    else { setShowCalendar(false); mutate(); }
                                }}
                                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${period === p
                                        ? "bg-white text-blue-600 shadow-xs"
                                        : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
                                    }`}
                            >
                                {periodLabels[p]}
                            </button>
                        ))}
                    </div>

                    {/* Refresh & Time */}
                    <div className="flex items-center gap-1.5 pl-1 text-[11px] text-slate-400 font-medium border-l border-slate-200">
                        {lastRefresh && (
                            <span className="hidden sm:inline">
                                {lastRefresh.toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })}
                            </span>
                        )}
                        <button
                            onClick={() => { mutate(); store.fetchSmartTables(); }}
                            className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            title="Yangilash"
                        >
                            <RefreshCw size={13} />
                        </button>
                    </div>

                    {/* Calendar Popover */}
                    {showCalendar && period === "custom" && (
                        <div className="absolute right-6 top-16 z-50 rounded-xl shadow-xl p-3 flex flex-col gap-2.5 bg-white border border-slate-200 min-w-[240px]">
                            <p className="text-xs font-bold text-slate-700">📅 Davrni tanlang</p>
                            <div>
                                <label className="text-[10px] text-slate-400 font-bold block mb-1">Boshlanish</label>
                                <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)}
                                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-blue-500" />
                            </div>
                            <div>
                                <label className="text-[10px] text-slate-400 font-bold block mb-1">Tugash</label>
                                <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)}
                                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-blue-500" />
                            </div>
                            <div className="flex gap-1.5 pt-1">
                                <button onClick={() => { setShowCalendar(false); mutate(); }}
                                    className="flex-1 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700">
                                    Qo'llash
                                </button>
                                <button onClick={() => { setShowCalendar(false); setPeriod("daily"); }}
                                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                                    <X size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>



            {/* ── 2. Top Metric Cards Row (4 compact items) ── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {/* 1: Savdo (Kassa) */}
                <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bugungi savdo</span>
                        <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
                            <ShoppingBag size={13} />
                        </div>
                    </div>
                    <div className="mt-1">
                        <p className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                            {fmt(totalRevenue)} <span className="text-[11px] font-bold text-slate-400">so'm</span>
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                            {stats.today.count} ta tranzaksiya
                        </p>
                    </div>
                </div>

                {/* 2: Sof foyda */}
                <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sof foyda</span>
                        <div className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <DollarSign size={13} />
                        </div>
                    </div>
                    <div className="mt-1">
                        <p className={`text-base sm:text-lg font-black leading-tight ${stats.finance.netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                            {fmt(stats.finance.netProfit)} <span className="text-[11px] font-bold text-slate-400">so'm</span>
                        </p>
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold mt-0.5">
                            <span className="text-emerald-600">+{fmt(stats.finance.totalIncome)}</span>
                            <span className="text-slate-300">/</span>
                            <span className="text-rose-500">-{fmt(stats.finance.totalExpense)}</span>
                        </div>
                    </div>
                </div>

                {/* 3: Jami buyurtmalar */}
                <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs hover:border-indigo-300 transition-all flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Jami buyurtmalar</span>
                        <div className="w-6 h-6 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <Package size={13} />
                        </div>
                    </div>
                    <div className="mt-1">
                        <p className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                            {stats.today.count} <span className="text-[11px] font-bold text-slate-400">ta</span>
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                            O'rtacha: {stats.today.count > 0 ? fmt(totalRevenue / stats.today.count) : 0} so'm
                        </p>
                    </div>
                </div>

                {/* 4: Qarzlar balansi */}
                <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-xs hover:border-amber-300 transition-all flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Qarzlar balansi</span>
                        <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center">
                            <CreditCard size={13} />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1 mt-1">
                        <div>
                            <p className="text-[9px] uppercase font-bold text-emerald-600">Bizga qarz</p>
                            <p className="text-xs font-black text-slate-800 leading-tight">{fmt(stats.debt.qarzdorlar)}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[9px] uppercase font-bold text-rose-500">Bizning qarz</p>
                            <p className="text-xs font-black text-slate-800 leading-tight">{fmt(stats.debt.bizningQarz)}</p>
                        </div>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-bold pt-1 border-t border-slate-100 mt-1">
                        <button onClick={() => openDebtModal("qarzdorlar")} className="text-emerald-600 hover:underline">
                            Mijozlar &rarr;
                        </button>
                        <button onClick={() => openDebtModal("bizningQarz")} className="text-rose-500 hover:underline">
                            Chiqimlar &rarr;
                        </button>
                    </div>
                </div>
            </div>

            {/* ── 3. Main Dashboard Body: Left & Right Columns ── */}
            <div className="grid grid-cols-12 gap-3">
                {/* ── Left Column (7 cols): Hourly Chart + Payment Types ── */}
                <div className="col-span-12 lg:col-span-7 flex flex-col gap-3">
                    {/* Hourly dynamics */}
                    <CompactHourlyChart data={stats.hourly} />

                    {/* Payment Types Breakdown */}
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-xs flex-1 flex flex-col justify-between">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                    <Wallet size={13} />
                                </div>
                                <p className="text-xs font-extrabold text-slate-800 leading-none">To'lov turlari bo'yicha tushumlar</p>
                            </div>
                            <span className="text-[10px] font-bold text-slate-400">
                                Jami: {fmt(totalRevenue)} so'm
                            </span>
                        </div>

                        <div className="space-y-2 my-auto">
                            {Object.entries(stats.today.byMethod).sort((a: any, b: any) => b[1].total - a[1].total).map(([methodName, mData]: [string, any], i) => {
                                const amt = mData.total;
                                const pct = totalRevenue > 0 ? Math.round((amt / totalRevenue) * 100) : 0;
                                const barColors = ["bg-blue-500", "bg-emerald-500", "bg-amber-500", "bg-indigo-500", "bg-rose-500"];
                                const barColor = barColors[i % barColors.length];

                                return (
                                    <div key={methodName} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-bold text-slate-700">{methodName}</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[11px] font-semibold text-slate-400">{pct}%</span>
                                                <span className="font-black text-slate-900">{fmt(amt)} <span className="text-[9px] font-bold text-slate-400">so'm</span></span>
                                            </div>
                                        </div>
                                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                            <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.max(pct, 2)}%` }} />
                                        </div>
                                    </div>
                                );
                            })}
                            {Object.keys(stats.today.byMethod).length === 0 && (
                                <p className="text-center text-xs text-slate-400 py-3">Bugun to'lovlar qabul qilinmagan</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* ── Right Column (5 cols): Top Dishes Ranking ── */}
                <div className="col-span-12 lg:col-span-5 flex flex-col">
                    {/* Top Dishes Ranking List */}
                    <div className="bg-white rounded-xl border border-slate-200/80 p-3 shadow-xs flex-1 flex flex-col">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center">
                                    <UtensilsCrossed size={13} />
                                </div>
                                <p className="text-xs font-extrabold text-slate-800 leading-none">Top taomlar reytingi</p>
                            </div>
                            <DateRangePicker value={dateFilter} onChange={setDateFilter} />
                        </div>

                        <div className="space-y-1.5 overflow-y-auto max-h-[330px] pr-1 custom-scrollbar flex-1">
                            {DISH_DATA.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                                    <UtensilsCrossed size={20} className="mb-1 opacity-40" />
                                    <p className="text-xs">Ma'lumot topilmadi</p>
                                </div>
                            ) : (
                                DISH_DATA.map((dish: any, i: number) => {
                                    const maxRev = DISH_DATA[0]?.revenue || 1;
                                    const pct = Math.max((dish.revenue / maxRev) * 100, 2);

                                    return (
                                        <div
                                            key={dish.name}
                                            className="relative flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-slate-100 bg-white hover:bg-slate-50 transition-colors overflow-hidden"
                                        >
                                            {/* Subtle background bar */}
                                            <div
                                                className="absolute inset-y-0 left-0 bg-blue-50/60 pointer-events-none"
                                                style={{ width: `${pct}%` }}
                                            />

                                            <div className="relative z-10 flex items-center gap-2 min-w-0">
                                                {/* Rank badge */}
                                                <div className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black flex-shrink-0 ${i === 0
                                                        ? "bg-amber-100 text-amber-700 border border-amber-300"
                                                        : i === 1
                                                            ? "bg-slate-200 text-slate-700"
                                                            : i === 2
                                                                ? "bg-orange-100 text-orange-700"
                                                                : "bg-slate-100 text-slate-500"
                                                    }`}>
                                                    {i + 1}
                                                </div>

                                                {/* Dish Image / Icon */}
                                                <div className="w-7 h-7 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0 overflow-hidden">
                                                    {dish.image && dish.image !== "" ? (
                                                        <img src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <UtensilsCrossed size={12} className="text-slate-400" />
                                                    )}
                                                </div>

                                                {/* Dish Info */}
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-slate-800 truncate max-w-[120px] sm:max-w-[160px] leading-tight">
                                                        {dish.name}
                                                    </p>
                                                    <span className="text-[10px] font-bold text-blue-600">
                                                        {dish.qty} ta sotildi
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Revenue */}
                                            <div className="relative z-10 text-right flex-shrink-0 pl-2">
                                                <p className="text-xs font-black text-emerald-600 leading-tight">
                                                    {formatCurrency(dish.revenue)}
                                                </p>
                                                <p className="text-[9px] text-slate-400 font-semibold uppercase">Tushum</p>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal portal rendering */}
            {debtModalType && (
                <DebtDetailsModal
                    type={debtModalType}
                    onClose={() => setDebtModalType(null)}
                    data={debtData}
                    loading={debtLoading}
                    onSverkaGenerated={(data: any) => setSverkaData(data)}
                    onRefresh={() => {
                        openDebtModal(debtModalType);
                        setTimeout(() => store.fetchSmartTables(), 300);
                    }}
                />
            )}

            {sverkaData && (
                <AktSverkaModal
                    data={sverkaData}
                    onClose={() => setSverkaData(null)}
                />
            )}
        </div>
    );
}
