"use client";

import { useEffect, useState, useMemo } from "react";
import {
    Star, MessageSquare, CheckCircle, Clock, Trash2,
    Search, Filter, RefreshCw, ThumbsUp, AlertCircle,
    User, Phone, Hash, ChevronRight, Award
} from "lucide-react";

interface FeedbackItem {
    id: string;
    rating: number;
    comment: string;
    customerName: string;
    phone: string;
    tableNumber: string;
    status: "new" | "reviewed" | "archived";
    createdAt: string;
}

interface FeedbackStats {
    total: number;
    average: number;
    ratingCounts: Record<number, number>;
    newCount: number;
}

export default function AdminFeedbackPage() {
    const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
    const [stats, setStats] = useState<FeedbackStats>({
        total: 0,
        average: 5.0,
        ratingCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        newCount: 0,
    });
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [filterRating, setFilterRating] = useState<string>("all");
    const [filterStatus, setFilterStatus] = useState<string>("all");
    const [updatingId, setUpdatingId] = useState<string | null>(null);

    const loadFeedbacks = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/eviko/feedback");
            if (res.ok) {
                const data = await res.json();
                setFeedbacks(data.feedbacks || []);
                if (data.stats) setStats(data.stats);
            }
        } catch (e) {
            console.error("Fikrlarni yuklashda xatolik:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFeedbacks();
    }, []);

    const handleStatusToggle = async (id: string, currentStatus: string) => {
        const nextStatus = currentStatus === "new" ? "reviewed" : "new";
        setUpdatingId(id);
        try {
            const res = await fetch("/api/eviko/feedback", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, status: nextStatus }),
            });
            if (res.ok) {
                setFeedbacks(prev =>
                    prev.map(f => (f.id === id ? { ...f, status: nextStatus as any } : f))
                );
                setStats(prev => ({
                    ...prev,
                    newCount: nextStatus === "reviewed" ? Math.max(0, prev.newCount - 1) : prev.newCount + 1,
                }));
            }
        } catch (e) {
            console.error("Statusni yangilashda xato:", e);
        } finally {
            setUpdatingId(null);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Haqiqatan ham ushbu fikrni o'chirmoqchimisiz?")) return;
        try {
            const res = await fetch(`/api/eviko/feedback?id=${id}`, {
                method: "DELETE",
            });
            if (res.ok) {
                setFeedbacks(prev => prev.filter(f => f.id !== id));
                setStats(prev => ({ ...prev, total: Math.max(0, prev.total - 1) }));
            }
        } catch (e) {
            console.error("Fikrni o'chirishda xato:", e);
        }
    };

    const filteredList = useMemo(() => {
        return feedbacks.filter(f => {
            const q = searchQuery.toLowerCase().trim();
            const matchSearch =
                !q ||
                f.customerName.toLowerCase().includes(q) ||
                f.comment.toLowerCase().includes(q) ||
                f.tableNumber.toLowerCase().includes(q) ||
                f.phone.includes(q);

            const matchRating =
                filterRating === "all" ||
                (filterRating === "5" && f.rating === 5) ||
                (filterRating === "4" && f.rating === 4) ||
                (filterRating === "low" && f.rating <= 3);

            const matchStatus =
                filterStatus === "all" || f.status === filterStatus;

            return matchSearch && matchRating && matchStatus;
        });
    }, [feedbacks, searchQuery, filterRating, filterStatus]);

    const satisfactionRate = useMemo(() => {
        if (!stats.total) return 100;
        const good = (stats.ratingCounts[5] || 0) + (stats.ratingCounts[4] || 0);
        return Math.round((good / stats.total) * 100);
    }, [stats]);

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                <div>
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500 shadow-sm">
                            <Star className="w-6 h-6 fill-amber-400" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black text-gray-900 tracking-tight">Mijozlar Fikrlari & Baholar</h1>
                            <p className="text-sm text-gray-500">Stol QR-menyusi orqali mijozlar qoldirgan barcha sharhlar va mulohazalar</p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={loadFeedbacks}
                        disabled={loading}
                        className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 active:scale-95 text-gray-700 font-bold text-sm rounded-2xl flex items-center gap-2 transition"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-amber-600" : ""}`} />
                        <span>Yangilash</span>
                    </button>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Average rating */}
                <div className="bg-gradient-to-br from-amber-500 to-amber-600 text-white p-5 rounded-3xl shadow-lg relative overflow-hidden">
                    <div className="absolute -right-3 -bottom-3 opacity-15">
                        <Star className="w-28 h-28 fill-white" />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-100">O'rtacha Baho</span>
                    <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-4xl font-black">{stats.average.toFixed(1)}</span>
                        <span className="text-amber-200 text-sm font-semibold">/ 5.0</span>
                    </div>
                    <div className="flex items-center gap-1 mt-2 text-amber-200">
                        {[1, 2, 3, 4, 5].map(star => (
                            <Star
                                key={star}
                                className={`w-4 h-4 ${star <= Math.round(stats.average) ? "fill-amber-200" : "opacity-30"}`}
                            />
                        ))}
                    </div>
                </div>

                {/* 2. Total reviews */}
                <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Jami Sharhlar</span>
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                            <MessageSquare className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="mt-2">
                        <span className="text-3xl font-black text-gray-900">{stats.total}</span>
                        <span className="text-xs text-gray-400 ml-1.5 font-medium">ta bildirilgan</span>
                    </div>
                    <div className="text-xs text-emerald-600 font-bold mt-2 flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Mijozlar faolligi doimiy nazoratda</span>
                    </div>
                </div>

                {/* 3. New reviews */}
                <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Yangi Sharhlar</span>
                        <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                            <Clock className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="mt-2">
                        <span className="text-3xl font-black text-purple-600">{stats.newCount}</span>
                        <span className="text-xs text-gray-400 ml-1.5 font-medium">ko'rilmagan</span>
                    </div>
                    <div className="text-xs text-purple-600 font-semibold mt-2">
                        {stats.newCount > 0 ? "E'tibor talab qiladigan fikrlar" : "Barcha fikrlar o'rganilgan"}
                    </div>
                </div>

                {/* 4. Satisfaction rate */}
                <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Mijoz Qoniqishi</span>
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <ThumbsUp className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="mt-2">
                        <span className="text-3xl font-black text-emerald-600">{satisfactionRate}%</span>
                        <span className="text-xs text-gray-400 ml-1.5 font-medium">ijobiy baholar</span>
                    </div>
                    <div className="text-xs text-gray-500 font-medium mt-2">
                        4 va 5 yulduzli baholar ulushi
                    </div>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        placeholder="Mijoz ismi, stol raqami yoki sharhdan qidirish..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 pr-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-amber-400 focus:bg-white transition"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Rating filter pills */}
                    <div className="flex items-center bg-gray-100 p-1 rounded-2xl">
                        {[
                            { key: "all", label: "Barchasi" },
                            { key: "5", label: "⭐⭐⭐⭐⭐" },
                            { key: "4", label: "⭐⭐⭐⭐" },
                            { key: "low", label: "E'tirozlar (1-3⭐)" },
                        ].map(rf => (
                            <button
                                key={rf.key}
                                onClick={() => setFilterRating(rf.key)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                                    filterRating === rf.key
                                        ? "bg-white text-gray-900 shadow-sm"
                                        : "text-gray-500 hover:text-gray-900"
                                }`}
                            >
                                {rf.label}
                            </button>
                        ))}
                    </div>

                    {/* Status filter */}
                    <select
                        value={filterStatus}
                        onChange={e => setFilterStatus(e.target.value)}
                        className="bg-gray-50 border border-gray-200 text-gray-700 text-xs font-bold rounded-2xl px-3 py-2 focus:outline-none"
                    >
                        <option value="all">Barcha holatlar</option>
                        <option value="new">Faqat yangilar</option>
                        <option value="reviewed">O'rganilganlar</option>
                    </select>
                </div>
            </div>

            {/* Reviews List */}
            {loading ? (
                <div className="py-20 text-center bg-white rounded-3xl border border-gray-100">
                    <RefreshCw className="w-8 h-8 text-amber-500 animate-spin mx-auto mb-3" />
                    <p className="text-gray-400 text-sm font-semibold">Mijozlar fikrlari yuklanmoqda...</p>
                </div>
            ) : filteredList.length === 0 ? (
                <div className="py-20 text-center bg-white rounded-3xl border border-gray-100">
                    <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-400 flex items-center justify-center mx-auto mb-4">
                        <MessageSquare className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-800">Fikrlar topilmadi</h3>
                    <p className="text-gray-400 text-sm max-w-sm mx-auto mt-1">
                        {searchQuery
                            ? "Qidiruv bo'yicha hech qanday fikr mos kelmadi."
                            : "Mijozlar stol QR menyusi orqali fikr qoldirganda bu yerda ko'rinadi."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredList.map(item => {
                        const dateFormatted = new Date(item.createdAt).toLocaleString("uz-UZ", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                        });

                        return (
                            <div
                                key={item.id}
                                className={`bg-white rounded-3xl p-5 border transition-all flex flex-col justify-between ${
                                    item.status === "new"
                                        ? "border-amber-200 shadow-md ring-1 ring-amber-100"
                                        : "border-gray-100 shadow-sm hover:shadow-md"
                                }`}
                            >
                                <div>
                                    {/* Top row: Table badge + Status */}
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-2">
                                            {item.tableNumber ? (
                                                <span className="px-3 py-1 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold rounded-full flex items-center gap-1">
                                                    <Hash className="w-3 h-3" /> Stol #{item.tableNumber}
                                                </span>
                                            ) : (
                                                <span className="px-3 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-full">
                                                    Umumiy
                                                </span>
                                            )}
                                        </div>

                                        <button
                                            onClick={() => handleStatusToggle(item.id, item.status)}
                                            disabled={updatingId === item.id}
                                            className={`px-2.5 py-1 text-[11px] font-black rounded-full transition flex items-center gap-1 ${
                                                item.status === "new"
                                                    ? "bg-purple-100 text-purple-700 hover:bg-purple-200"
                                                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                                            }`}
                                        >
                                            {item.status === "new" ? (
                                                <>
                                                    <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse" />
                                                    <span>Yangi</span>
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircle className="w-3 h-3 text-emerald-500" />
                                                    <span>O'rganildi</span>
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    {/* Stars */}
                                    <div className="flex items-center gap-1 mb-2">
                                        {[1, 2, 3, 4, 5].map(s => (
                                            <Star
                                                key={s}
                                                className={`w-4 h-4 ${
                                                    s <= item.rating
                                                        ? "text-amber-400 fill-amber-400"
                                                        : "text-gray-200 fill-gray-200"
                                                }`}
                                            />
                                        ))}
                                        <span className="text-xs font-black text-gray-700 ml-1">
                                            {item.rating}.0
                                        </span>
                                    </div>

                                    {/* Comment */}
                                    <p className="text-sm font-medium text-gray-800 leading-relaxed bg-gray-50/80 p-3 rounded-2xl border border-gray-100/60 mb-4 whitespace-pre-wrap">
                                        "{item.comment}"
                                    </p>
                                </div>

                                {/* Bottom info: Customer + Date + Actions */}
                                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                                    <div className="flex flex-col">
                                        <span className="font-bold text-gray-800 flex items-center gap-1">
                                            <User className="w-3.5 h-3.5 text-gray-400" />
                                            {item.customerName || "Mehmon"}
                                        </span>
                                        {item.phone && (
                                            <span className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5">
                                                <Phone className="w-3 h-3 text-gray-300" />
                                                {item.phone}
                                            </span>
                                        )}
                                        <span className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                                            <Clock className="w-3 h-3 text-gray-300" />
                                            {dateFormatted}
                                        </span>
                                    </div>

                                    <button
                                        onClick={() => handleDelete(item.id)}
                                        title="O'chirish"
                                        className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

