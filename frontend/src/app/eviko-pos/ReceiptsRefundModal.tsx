"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
    Search, X, RotateCcw, CheckCircle2, AlertCircle, RefreshCw,
    Calendar, ArrowLeft, Receipt, Check, Ban, DollarSign,
    Package, User, Clock, ChevronRight, ShieldAlert, Sparkles
} from "lucide-react";

interface ReturnItemState {
    productId?: string | null;
    name: string;
    price: number;
    purchasedQty: number;
    alreadyReturnedQty: number;
    returnQty: number;
    restock: boolean;
}

interface ReceiptsRefundModalProps {
    isOpen: boolean;
    onClose: () => void;
    dark: boolean;
    kassirName: string;
    token?: string;
    hasVoidPerm: boolean;
    requireCancelCode: (action: () => void) => void;
    onSuccess?: (msg: string) => void;
}

const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export default function ReceiptsRefundModal({
    isOpen,
    onClose,
    dark,
    kassirName,
    token,
    hasVoidPerm,
    requireCancelCode,
    onSuccess,
}: ReceiptsRefundModalProps) {
    const [transactions, setTransactions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [timeframe, setTimeframe] = useState<"today" | "week" | "all">("today");

    const [selectedTx, setSelectedTx] = useState<any | null>(null);
    const [returnItems, setReturnItems] = useState<ReturnItemState[]>([]);
    const [refundMethod, setRefundMethod] = useState("Naqd pul");
    const [reason, setReason] = useState("Mijoz xohishi");
    const [customReason, setCustomReason] = useState("");
    const [notes, setNotes] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    // Fetch transactions
    const fetchTransactions = useCallback(async () => {
        setLoading(true);
        setErrorMsg("");
        try {
            const hdrs: Record<string, string> = { "Content-Type": "application/json" };
            if (token) hdrs["Authorization"] = `Bearer ${token}`;

            const params = new URLSearchParams();
            params.set("limit", "100");
            if (timeframe !== "all") params.set("timeframe", timeframe);
            if (searchQuery.trim()) params.set("search", searchQuery.trim());

            const res = await fetch(`/api/transactions?${params.toString()}`, { headers: hdrs });
            if (res.ok) {
                const data = await res.json();
                setTransactions(data.transactions || []);
            } else {
                setErrorMsg("Cheklarni yuklab bo'lmadi");
            }
        } catch (e: any) {
            setErrorMsg("Tarmoq xatosi: " + e.message);
        } finally {
            setLoading(false);
        }
    }, [token, timeframe, searchQuery]);

    useEffect(() => {
        if (isOpen) {
            fetchTransactions();
        } else {
            setSelectedTx(null);
            setErrorMsg("");
            setSuccessMsg("");
        }
    }, [isOpen, fetchTransactions]);

    // When selecting a transaction, setup return items state
    const handleSelectTx = (tx: any) => {
        setSelectedTx(tx);
        setErrorMsg("");
        setSuccessMsg("");

        // Calculate already returned quantities
        const alreadyReturnedMap: Record<string, number> = {};
        if (Array.isArray(tx.returns)) {
            for (const r of tx.returns) {
                for (const it of r.items || []) {
                    const key = it.productId || it.name;
                    alreadyReturnedMap[key] = (alreadyReturnedMap[key] || 0) + it.quantity;
                }
            }
        }

        const itemsState: ReturnItemState[] = (tx.items || []).map((ti: any) => {
            const key = ti.productId || ti.name;
            const alreadyRet = alreadyReturnedMap[key] || 0;
            return {
                productId: ti.productId || null,
                name: ti.name,
                price: Number(ti.price) || 0,
                purchasedQty: Number(ti.quantity) || 1,
                alreadyReturnedQty: alreadyRet,
                returnQty: 0,
                restock: true, // default restock to warehouse
            };
        });

        setReturnItems(itemsState);
        setRefundMethod(tx.method === "qarz" ? "Qarzdan chegirish" : (tx.method || "Naqd pul"));
        setReason("Mijoz xohishi");
        setCustomReason("");
        setNotes("");
    };

    // Calculate total refund amount
    const totalRefundAmount = useMemo(() => {
        return returnItems.reduce((sum, item) => sum + (item.price * item.returnQty), 0);
    }, [returnItems]);

    const totalReturnQty = useMemo(() => {
        return returnItems.reduce((sum, item) => sum + item.returnQty, 0);
    }, [returnItems]);

    const updateItemQty = (index: number, newQty: number) => {
        setReturnItems(prev => prev.map((item, i) => {
            if (i !== index) return item;
            const maxAvailable = item.purchasedQty - item.alreadyReturnedQty;
            const clamped = Math.max(0, Math.min(maxAvailable, Math.round(newQty)));
            return { ...item, returnQty: clamped };
        }));
    };

    const toggleItemRestock = (index: number) => {
        setReturnItems(prev => prev.map((item, i) => {
            if (i !== index) return item;
            return { ...item, restock: !item.restock };
        }));
    };

    const selectAllToReturn = () => {
        setReturnItems(prev => prev.map(item => ({
            ...item,
            returnQty: item.purchasedQty - item.alreadyReturnedQty
        })));
    };

    const resetReturnQty = () => {
        setReturnItems(prev => prev.map(item => ({ ...item, returnQty: 0 })));
    };

    // Submit return action
    const executeReturn = async () => {
        if (!selectedTx) return;
        const itemsToSubmit = returnItems.filter(i => i.returnQty > 0);
        if (itemsToSubmit.length === 0) {
            setErrorMsg("Iltimos, qaytariladigan kamida 1 ta mahsulot miqdorini tanlang");
            return;
        }

        setSubmitting(true);
        setErrorMsg("");

        try {
            const hdrs: Record<string, string> = { "Content-Type": "application/json" };
            if (token) hdrs["Authorization"] = `Bearer ${token}`;

            const finalReason = reason === "Boshqa" ? (customReason || "Boshqa sabab") : reason;

            const res = await fetch("/api/eviko/returns", {
                method: "POST",
                headers: hdrs,
                body: JSON.stringify({
                    transactionId: selectedTx.id,
                    items: itemsToSubmit.map(i => ({
                        productId: i.productId,
                        name: i.name,
                        quantity: i.returnQty,
                        price: i.price,
                        restock: i.restock,
                    })),
                    refundMethod,
                    reason: finalReason,
                    notes,
                    staffName: kassirName,
                })
            });

            const data = await res.json();
            if (res.ok && data.success) {
                setSuccessMsg(`Qaytaruv muvaffaqiyatli rasmiylashtirildi! Hujjat: ${data.returnNumber || "OK"}`);
                if (onSuccess) onSuccess(`Qaytaruv #${data.returnNumber} tasdiqlandi (-${fmt(data.refundAmount)} so'm)`);
                // Refresh transactions list
                fetchTransactions();
                setSelectedTx(null);
            } else {
                setErrorMsg(data.error || "Qaytaruvni rasmiylashtirishda xatolik yuz berdi");
            }
        } catch (e: any) {
            setErrorMsg("Server bilan bog'lanib bo'lmadi: " + e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleConfirmReturn = () => {
        if (totalReturnQty <= 0) {
            setErrorMsg("Hech qanday mahsulot qaytarish uchun tanlanmadi");
            return;
        }

        if (hasVoidPerm) {
            executeReturn();
        } else {
            requireCancelCode(executeReturn);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-fade-in">
            <div className={`w-full max-w-5xl h-[92vh] max-h-[820px] rounded-3xl flex flex-col shadow-2xl overflow-hidden border ${
                dark ? "bg-slate-900 border-slate-700/80 text-white" : "bg-white border-slate-200 text-slate-800"
            }`}>

                {/* ── HEADER ── */}
                <div className={`px-6 py-4 border-b flex items-center justify-between shrink-0 ${
                    dark ? "bg-slate-950/60 border-slate-800" : "bg-slate-50 border-slate-200"
                }`}>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center">
                            <RotateCcw size={22} className="animate-pulse" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
                                Cheklar tarixi &amp; Mijozdan qaytaruv (Vozvrat)
                            </h2>
                            <p className={`text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                Avvalgi chekni tanlang va tovarlarni ombor hamda kassaga qaytaring
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                            dark ? "bg-slate-800 hover:bg-slate-700 text-slate-300" : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                        }`}
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* ── ERROR & SUCCESS NOTIFICATIONS ── */}
                {errorMsg && (
                    <div className="px-6 py-2.5 bg-red-500/10 border-b border-red-500/20 text-red-500 text-xs font-bold flex items-center gap-2">
                        <AlertCircle size={16} /> {errorMsg}
                    </div>
                )}
                {successMsg && (
                    <div className="px-6 py-2.5 bg-emerald-500/10 border-b border-emerald-500/20 text-emerald-500 text-xs font-bold flex items-center gap-2">
                        <CheckCircle2 size={16} /> {successMsg}
                    </div>
                )}

                {/* ── CONTENT BODY (SPLIT: LIST & DETAILS) ── */}
                <div className="flex-1 flex overflow-hidden">

                    {/* ──── LEFT PANEL: TRANSACTIONS LIST ──── */}
                    <div className={`w-full md:w-[42%] flex flex-col border-r shrink-0 ${
                        selectedTx ? "hidden md:flex" : "flex"
                    } ${dark ? "border-slate-800 bg-slate-900/50" : "border-slate-200 bg-slate-50/50"}`}>

                        {/* Search & Filters */}
                        <div className="p-4 border-b space-y-3 shrink-0">
                            <div className="relative">
                                <Search size={16} className={`absolute left-3 top-1/2 -translate-y-1/2 ${dark ? "text-slate-500" : "text-slate-400"}`} />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    placeholder="Chek ID, mijoz, telefon..."
                                    className={`w-full h-10 pl-9 pr-8 rounded-xl text-xs font-medium border outline-none transition ${
                                        dark ? "bg-slate-800 border-slate-700 text-white placeholder-slate-500 focus:border-red-500"
                                             : "bg-white border-slate-200 text-slate-800 placeholder-slate-400 focus:border-red-500"
                                    }`}
                                />
                                {searchQuery && (
                                    <button onClick={() => setSearchQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                                        <X size={14} />
                                    </button>
                                )}
                            </div>

                            {/* Timeframe Chips */}
                            <div className="flex items-center gap-1.5">
                                {(["today", "week", "all"] as const).map(tf => (
                                    <button
                                        key={tf}
                                        onClick={() => setTimeframe(tf)}
                                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                            timeframe === tf
                                                ? (dark ? "bg-red-500 text-white shadow-md shadow-red-500/20" : "bg-red-500 text-white shadow-sm")
                                                : (dark ? "bg-slate-800 text-slate-400 hover:text-white" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100")
                                        }`}
                                    >
                                        {tf === "today" ? "Bugun" : tf === "week" ? "7 kun" : "Barchasi"}
                                    </button>
                                ))}

                                <button
                                    onClick={fetchTransactions}
                                    disabled={loading}
                                    className={`p-2 rounded-lg border transition ${
                                        dark ? "border-slate-700 hover:bg-slate-800 text-slate-300" : "border-slate-200 hover:bg-slate-100 text-slate-600"
                                    }`}
                                    title="Yangilash"
                                >
                                    <RefreshCw size={14} className={loading ? "animate-spin text-red-500" : ""} />
                                </button>
                            </div>
                        </div>

                        {/* List */}
                        <div className="flex-1 overflow-y-auto p-3 space-y-2">
                            {loading ? (
                                <div className="h-40 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                                    <RefreshCw size={20} className="animate-spin text-red-500" />
                                    Cheklar yuklanmoqda...
                                </div>
                            ) : transactions.length === 0 ? (
                                <div className="h-40 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                                    <Receipt size={28} className="opacity-40" />
                                    Hech qanday chek topilmadi
                                </div>
                            ) : (
                                transactions.map(tx => {
                                    const isSel = selectedTx?.id === tx.id;
                                    const isRefunded = tx.status === "refunded";
                                    const isPartRefunded = tx.status === "partially_refunded";
                                    const dateStr = new Date(tx.createdAt).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" });
                                    const itemsCount = tx.items?.reduce((s: number, i: any) => s + (i.quantity || 1), 0) || 0;

                                    return (
                                        <div
                                            key={tx.id}
                                            onClick={() => handleSelectTx(tx)}
                                            className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                                                isSel
                                                    ? (dark ? "bg-red-500/15 border-red-500/60 shadow-lg" : "bg-red-50 border-red-400 shadow-md")
                                                    : (dark ? "bg-slate-800/60 border-slate-700/60 hover:border-slate-600 hover:bg-slate-800"
                                                           : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm")
                                            }`}
                                        >
                                            <div className="flex items-center justify-between mb-1.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-black text-xs font-mono text-indigo-400">
                                                        #{tx.id.slice(-6).toUpperCase()}
                                                    </span>
                                                    {tx.dailyOrderNumber && (
                                                        <span className="text-[10px] px-1.5 py-0.5 rounded font-black bg-sky-500/15 text-sky-400 border border-sky-500/20">
                                                            № {tx.dailyOrderNumber}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className={`text-[10px] font-bold ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                                    {dateStr}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between text-xs mb-2">
                                                <span className="font-bold truncate max-w-[170px]">
                                                    {tx.customer?.name || "Oddiy mijoz"}
                                                </span>
                                                <span className="font-black text-sm">
                                                    {fmt(tx.amount)} so'm
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between pt-1 border-t border-slate-700/20 text-[10px]">
                                                <span className="px-2 py-0.5 rounded bg-slate-700/30 text-slate-400">
                                                    {tx.method || "Naqd pul"} · {itemsCount} ta
                                                </span>

                                                {isRefunded ? (
                                                    <span className="px-2 py-0.5 rounded-full font-bold bg-red-500/20 text-red-400 border border-red-500/30">
                                                        To'liq qaytarilgan
                                                    </span>
                                                ) : isPartRefunded ? (
                                                    <span className="px-2 py-0.5 rounded-full font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                                        Qisman qaytarilgan
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-500/15 text-emerald-500">
                                                        Muvaffaqiyatli
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* ──── RIGHT PANEL: RETURN FORM & DETAILS ──── */}
                    <div className={`flex-1 flex flex-col overflow-hidden ${
                        !selectedTx ? "hidden md:flex items-center justify-center" : "flex"
                    }`}>
                        {!selectedTx ? (
                            <div className="text-center p-8 space-y-3 text-slate-400 max-w-sm">
                                <div className="w-16 h-16 rounded-full bg-slate-800/40 border border-slate-700/50 flex items-center justify-center mx-auto text-slate-500">
                                    <Receipt size={32} />
                                </div>
                                <h3 className="font-black text-sm text-slate-300">Chek tanlanmagan</h3>
                                <p className="text-xs">
                                    Chap tarafdagi ro'yxatdan qaytarmoqchi bo'lgan chekingizni tanlang. Mahsulotlar miqdorini belgilab vozvrat qiling.
                                </p>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col overflow-hidden">

                                {/* Selected Check Mini Header */}
                                <div className={`p-4 border-b flex items-center justify-between shrink-0 ${
                                    dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
                                }`}>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => setSelectedTx(null)}
                                            className={`md:hidden p-1.5 rounded-xl border ${
                                                dark ? "border-slate-700 text-slate-300" : "border-slate-200 text-slate-600"
                                            }`}
                                        >
                                            <ArrowLeft size={16} />
                                        </button>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-black text-sm">
                                                    Chek #{selectedTx.id.slice(-6).toUpperCase()}
                                                </h3>
                                                <span className="text-xs text-slate-400">
                                                    ({new Date(selectedTx.createdAt).toLocaleString("uz-UZ")})
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-slate-400 mt-0.5">
                                                Mijoz: <span className="font-semibold text-slate-200">{selectedTx.customer?.name || "Chakana"}</span>
                                                {selectedTx.kassirName && ` · Kassir: ${selectedTx.kassirName}`}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={selectAllToReturn}
                                            className="px-2.5 py-1 text-xs font-bold rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30 transition"
                                        >
                                            Hammasini qaytarish
                                        </button>
                                        <button
                                            onClick={resetReturnQty}
                                            className="px-2 py-1 text-xs font-bold rounded-lg text-slate-400 hover:text-slate-200 transition"
                                        >
                                            Tozalash
                                        </button>
                                    </div>
                                </div>

                                {/* Items Scrollable Table */}
                                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                    <div>
                                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
                                            1. Qaytariladigan mahsulotlar va miqdori
                                        </h4>
                                        <div className={`rounded-2xl border overflow-hidden ${
                                            dark ? "bg-slate-800/40 border-slate-700/60" : "bg-white border-slate-200"
                                        }`}>
                                            <table className="w-full text-left text-xs">
                                                <thead className={`border-b ${dark ? "bg-slate-800/80 border-slate-700 text-slate-400" : "bg-slate-50 border-slate-200 text-slate-500"}`}>
                                                    <tr>
                                                        <th className="py-2.5 px-3 font-bold">Mahsulot</th>
                                                        <th className="py-2.5 px-2 font-bold text-center">Sotilgan</th>
                                                        <th className="py-2.5 px-2 font-bold text-center">Mavjud</th>
                                                        <th className="py-2.5 px-3 font-bold text-center">Qaytarish</th>
                                                        <th className="py-2.5 px-3 font-bold text-center">Zaxiraga</th>
                                                        <th className="py-2.5 px-3 font-bold text-right">Summa</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-700/20">
                                                    {returnItems.map((item, idx) => {
                                                        const available = item.purchasedQty - item.alreadyReturnedQty;
                                                        const isZeroAvailable = available <= 0;

                                                        return (
                                                            <tr key={idx} className={item.returnQty > 0 ? (dark ? "bg-red-500/5" : "bg-red-50/50") : ""}>
                                                                <td className="py-3 px-3 font-bold">
                                                                    <div>{item.name}</div>
                                                                    <div className="text-[10px] text-slate-400 font-normal">
                                                                        {fmt(item.price)} so'm/dona
                                                                    </div>
                                                                </td>
                                                                <td className="py-3 px-2 text-center text-slate-400 font-medium">
                                                                    {item.purchasedQty}
                                                                </td>
                                                                <td className="py-3 px-2 text-center font-bold">
                                                                    <span className={available > 0 ? "text-emerald-400" : "text-slate-500"}>
                                                                        {available}
                                                                    </span>
                                                                </td>
                                                                <td className="py-3 px-3 text-center">
                                                                    {isZeroAvailable ? (
                                                                        <span className="text-[11px] text-slate-500 italic">Qaytarilgan</span>
                                                                    ) : (
                                                                        <div className="inline-flex items-center gap-1.5 bg-slate-700/40 rounded-xl p-1 border border-slate-600/50">
                                                                            <button
                                                                                onClick={() => updateItemQty(idx, item.returnQty - 1)}
                                                                                disabled={item.returnQty <= 0}
                                                                                className="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-30 flex items-center justify-center font-bold"
                                                                            >
                                                                                -
                                                                            </button>
                                                                            <input
                                                                                type="number"
                                                                                value={item.returnQty}
                                                                                onChange={e => updateItemQty(idx, Number(e.target.value))}
                                                                                className="w-10 text-center font-black text-xs bg-transparent outline-none"
                                                                                min={0}
                                                                                max={available}
                                                                            />
                                                                            <button
                                                                                onClick={() => updateItemQty(idx, item.returnQty + 1)}
                                                                                disabled={item.returnQty >= available}
                                                                                className="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-30 flex items-center justify-center font-bold"
                                                                            >
                                                                                +
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="py-3 px-3 text-center">
                                                                    <button
                                                                        onClick={() => toggleItemRestock(idx)}
                                                                        disabled={item.returnQty <= 0}
                                                                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                                                                            item.restock
                                                                                ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                                                                : "bg-red-500/15 text-red-400 border-red-500/30"
                                                                        } disabled:opacity-30`}
                                                                        title={item.restock ? "Tovarni ombor zaxirasiga qo'shish" : "Yaroqsiz brak (ombordan hisobdan chiqarish)"}
                                                                    >
                                                                        {item.restock ? "Omborga (+)" : "Brak"}
                                                                    </button>
                                                                </td>
                                                                <td className="py-3 px-3 text-right font-black text-sm text-red-400">
                                                                    {item.returnQty > 0 ? `-${fmt(item.price * item.returnQty)}` : "0"}
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Return Details Form */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {/* Refund Method */}
                                        <div className={`p-4 rounded-2xl border ${dark ? "bg-slate-800/40 border-slate-700/60" : "bg-white border-slate-200"}`}>
                                            <label className="block text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
                                                2. Qaytarish to'lov usuli
                                            </label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {["Naqd pul", "Plastik karta", "Qarzdan chegirish", "Boshqa"].map(m => (
                                                    <button
                                                        key={m}
                                                        onClick={() => setRefundMethod(m)}
                                                        className={`p-2.5 rounded-xl text-xs font-bold border transition text-center ${
                                                            refundMethod === m
                                                                ? "bg-red-500 text-white border-red-500 shadow-md shadow-red-500/20"
                                                                : (dark ? "bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100")
                                                        }`}
                                                    >
                                                        {m}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Reason */}
                                        <div className={`p-4 rounded-2xl border ${dark ? "bg-slate-800/40 border-slate-700/60" : "bg-white border-slate-200"}`}>
                                            <label className="block text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
                                                3. Qaytarish sababi
                                            </label>
                                            <select
                                                value={reason}
                                                onChange={e => setReason(e.target.value)}
                                                className={`w-full h-10 px-3 rounded-xl text-xs font-bold border outline-none mb-2 ${
                                                    dark ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                                                }`}
                                            >
                                                <option value="Mijoz xohishi">Mijoz xohishi (fikridan qaytdi)</option>
                                                <option value="Yaroqsiz / Sifatsiz (Brak)">Yaroqsiz / Sifatsiz (Brak)</option>
                                                <option value="Kassir adashib kiritgan">Kassir adashib kiritgan</option>
                                                <option value="Boshqa">Boshqa sabab</option>
                                            </select>

                                            {reason === "Boshqa" && (
                                                <input
                                                    type="text"
                                                    value={customReason}
                                                    onChange={e => setCustomReason(e.target.value)}
                                                    placeholder="Sababni yozing..."
                                                    className={`w-full h-9 px-3 rounded-xl text-xs border outline-none ${
                                                        dark ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                                                    }`}
                                                />
                                            )}
                                        </div>
                                    </div>

                                    {/* Optional Notes */}
                                    <div>
                                        <label className="block text-xs font-bold text-slate-400 mb-1">
                                            Qo'shimcha izoh (ixtiyoriy)
                                        </label>
                                        <input
                                            type="text"
                                            value={notes}
                                            onChange={e => setNotes(e.target.value)}
                                            placeholder="Masalan: 'Mijoz 1 ta salatni iste'mol qilmasdan qaytardi'..."
                                            className={`w-full h-9 px-3 rounded-xl text-xs border outline-none ${
                                                dark ? "bg-slate-800 border-slate-700 text-white placeholder-slate-500" : "bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400"
                                            }`}
                                        />
                                    </div>
                                </div>

                                {/* Bottom Summary & Confirm Button */}
                                <div className={`p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 ${
                                    dark ? "bg-slate-950/80 border-slate-800" : "bg-slate-50 border-slate-200"
                                }`}>
                                    <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
                                        <div>
                                            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                                                Jami qaytariladigan summa:
                                            </span>
                                            <div className="text-xl sm:text-2xl font-black text-red-500">
                                                {fmt(totalRefundAmount)} so'm
                                            </div>
                                        </div>
                                        <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-slate-800 text-slate-300">
                                            {totalReturnQty} ta tovar
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 w-full sm:w-auto">
                                        <button
                                            onClick={() => setSelectedTx(null)}
                                            className={`flex-1 sm:flex-none px-4 py-3 rounded-xl text-xs font-bold transition ${
                                                dark ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                                            }`}
                                        >
                                            Bekor qilish
                                        </button>
                                        <button
                                            onClick={handleConfirmReturn}
                                            disabled={totalReturnQty <= 0 || submitting}
                                            className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-black transition-all shadow-lg shadow-red-500/25 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2"
                                        >
                                            {submitting ? (
                                                <RefreshCw size={16} className="animate-spin" />
                                            ) : (
                                                <RotateCcw size={16} />
                                            )}
                                            QAYTARUVNI TASDIQLASH (VOZVRAT)
                                        </button>
                                    </div>
                                </div>

                            </div>
                        )}
                    </div>

                </div>

            </div>
        </div>
    );
}

