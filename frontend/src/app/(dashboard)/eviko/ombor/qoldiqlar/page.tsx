"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
    Plus, Search, FileSpreadsheet, PackageX, TrendingUp, ShoppingBag,
    ArrowUpDown, AlertTriangle, Building2, RefreshCw, Layers, CheckCircle2
} from "lucide-react";
import Link from "next/link";
import { useLang } from "@/lib/LangContext";
import * as XLSX from "xlsx";

type FilterType = "all" | "xomashyo" | "polfabrikat" | "mahsulot";
type StatusFilter = "all" | "low" | "out";

interface StockItem {
    id: string;
    name: string;
    type: "xomashyo" | "polfabrikat" | "mahsulot";
    category: string;
    stock: number;
    globalStock: number;
    minStock: number;
    unit: string;
    costPrice: number;
    totalValue: number;
    status: "normal" | "low" | "out";
    warehouseStocks?: Record<string, number>;
}

const WAREHOUSES = [
    { id: "all", label: "🏢 Barcha Omborlar" },
    { id: "Asosiy Ombor", label: "📦 Asosiy Ombor" },
    { id: "Oshxona Ombori", label: "🍳 Oshxona Ombori" },
    { id: "Bar Ombori", label: "🍹 Bar Ombori" },
];

export default function OmborQoldiqlarPage() {
    const { t } = useLang();
    const [searchQuery, setSearchQuery] = useState("");
    const [activeFilter, setActiveFilter] = useState<FilterType>("all");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [selectedWarehouse, setSelectedWarehouse] = useState("all");
    const [items, setItems] = useState<StockItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [sortRule, setSortRule] = useState({ key: "name", dir: "asc" });

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const url = `/api/eviko/ombor/qoldiqlar?warehouse=${encodeURIComponent(selectedWarehouse)}`;
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                setItems(Array.isArray(data.items) ? data.items : []);
            }
        } catch (e) {
            console.error("Qoldiqlar yuklanmadi:", e);
        } finally {
            setLoading(false);
        }
    }, [selectedWarehouse]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const filteredAndSorted = useMemo(() => {
        let res = items.filter(p => {
            const matchType = activeFilter === "all" || p.type === activeFilter;
            const matchStatus = statusFilter === "all" || p.status === statusFilter;
            const matchSearch = !searchQuery ||
                p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                p.category?.toLowerCase().includes(searchQuery.toLowerCase());
            return matchType && matchStatus && matchSearch;
        });

        res.sort((a, b) => {
            const vA = sortRule.key === "totalValue" ? a.totalValue : (a as any)[sortRule.key];
            const vB = sortRule.key === "totalValue" ? b.totalValue : (b as any)[sortRule.key];
            if (vA < vB) return sortRule.dir === "asc" ? -1 : 1;
            if (vA > vB) return sortRule.dir === "asc" ? 1 : -1;
            return 0;
        });
        return res;
    }, [items, searchQuery, sortRule, activeFilter, statusFilter]);

    const handleSort = (key: string) => {
        setSortRule(prev => ({ key, dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc" }));
    };

    const totalValue = items.reduce((s, i) => s + (i.totalValue || 0), 0);
    const xomashyoCount = items.filter(i => i.type === "xomashyo").length;
    const polfabrikatCount = items.filter(i => i.type === "polfabrikat").length;
    const mahsulotCount = items.filter(i => i.type === "mahsulot").length;
    const lowCount = items.filter(i => i.status === "low").length;
    const outCount = items.filter(i => i.status === "out").length;

    const TABS: { key: FilterType; label: string; count: number; color: string }[] = [
        { key: "all", label: "Barchasi", count: items.length, color: "blue" },
        { key: "xomashyo", label: "🥩 Xomashyo", count: xomashyoCount, color: "orange" },
        { key: "polfabrikat", label: "🥟 Polfabrikat", count: polfabrikatCount, color: "purple" },
        { key: "mahsulot", label: "📦 Mahsulotlar", count: mahsulotCount, color: "emerald" },
    ];

    const typeConfig: Record<string, { label: string; cls: string }> = {
        xomashyo: { label: "XOMASHYO", cls: "bg-orange-100 text-orange-700 border-orange-200" },
        polfabrikat: { label: "POLFABRIKAT", cls: "bg-purple-100 text-purple-700 border-purple-200" },
        mahsulot: { label: "MAHSULOT", cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    };

    const exportToExcel = () => {
        try {
            const dataToExport = filteredAndSorted.map((item, idx) => ({
                "№": idx + 1,
                "Nomi": item.name,
                "Turi": item.type,
                "Kategoriya": item.category,
                "Qoldiq": item.stock,
                "Birligi": item.unit,
                "Tannarx (UZS)": item.costPrice,
                "Jami Qiymat (UZS)": item.totalValue,
                "Holat": item.status === "out" ? "Tugagan" : item.status === "low" ? "Kam qolgan" : "Yetarli",
                "Ombor": selectedWarehouse === "all" ? "Barcha Omborlar" : selectedWarehouse
            }));

            const ws = XLSX.utils.json_to_sheet(dataToExport);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Ombor Qoldiqlari");
            XLSX.writeFile(wb, `Ombor_Qoldiqlari_${selectedWarehouse}_${new Date().toISOString().slice(0, 10)}.xlsx`);
        } catch (e) {
            console.error("Excel eksportda xatolik:", e);
        }
    };

    const SortTh = ({ label, field }: { label: string; field: string }) => (
        <th className="px-5 py-4 cursor-pointer hover:bg-slate-100 transition-colors select-none"
            onClick={() => handleSort(field)}>
            <div className="flex items-center gap-1.5">
                {label}
                <ArrowUpDown size={13} className={sortRule.key === field ? "opacity-100 text-blue-500" : "opacity-30"} />
            </div>
        </th>
    );

    return (
        <div className="animate-fade-in relative bg-slate-50 min-h-full flex flex-col">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 px-6 py-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-black text-slate-800 tracking-tight">{t('nav.ombor_qoldiqlar') || "Ombor Qoldiqlari"}</h1>
                            <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg border border-blue-200">Multi-Ombor</span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1 font-medium">Barcha xomashyo, polfabrikat va tovarlar zaxirasi</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                        {/* Warehouse selector */}
                        <div className="relative">
                            <select
                                value={selectedWarehouse}
                                onChange={(e) => setSelectedWarehouse(e.target.value)}
                                className="px-4 py-2.5 bg-white border-2 border-slate-200 text-slate-700 rounded-xl text-sm font-bold shadow-sm outline-none focus:border-blue-500 transition-all cursor-pointer"
                            >
                                {WAREHOUSES.map(w => (
                                    <option key={w.id} value={w.id}>{w.label}</option>
                                ))}
                            </select>
                        </div>

                        <button
                            onClick={loadData}
                            className="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-all shadow-sm"
                            title="Yangilash"
                        >
                            <RefreshCw size={18} className={loading ? "animate-spin text-blue-600" : ""} />
                        </button>

                        <button
                            onClick={exportToExcel}
                            className="flex items-center gap-2 px-4 py-2.5 bg-white border-2 border-emerald-500 text-emerald-600 rounded-xl text-sm hover:bg-emerald-50 transition-all font-bold shadow-sm"
                        >
                            <FileSpreadsheet size={18} /> Excel
                        </button>

                        <Link href="/eviko/ombor/kirim">
                            <button className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm hover:bg-blue-700 transition-all font-bold shadow-lg shadow-blue-500/30 hover:-translate-y-0.5">
                                <Plus size={18} strokeWidth={2.5} /> Yangi Kirim
                            </button>
                        </Link>
                    </div>
                </div>
            </div>

            {/* Metrics */}
            <div className="px-6 py-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 border-b border-slate-200 bg-white/50">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between group hover:shadow-md transition-all">
                    <div>
                        <p className="text-xs text-slate-500 font-medium mb-1">Ombor Jami Qiymati</p>
                        <h3 className="text-xl font-black text-slate-800">{loading ? "..." : totalValue.toLocaleString()} <span className="text-sm font-semibold text-slate-400">UZS</span></h3>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform"><TrendingUp size={22} /></div>
                </div>

                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between group hover:shadow-md transition-all">
                    <div>
                        <p className="text-xs text-slate-500 font-medium mb-1">Barcha Pozitsiyalar</p>
                        <h3 className="text-xl font-black text-emerald-600">{loading ? "..." : items.length} <span className="text-sm font-semibold text-slate-400">tur</span></h3>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform"><ShoppingBag size={22} /></div>
                </div>

                <button
                    onClick={() => setStatusFilter(prev => prev === "low" ? "all" : "low")}
                    className={`p-4 rounded-2xl shadow-sm border text-left flex items-center justify-between transition-all ${
                        statusFilter === "low" ? "bg-amber-500 text-white border-amber-600 shadow-md ring-2 ring-amber-300" : "bg-white border-amber-100 hover:shadow-md"
                    }`}
                >
                    <div>
                        <p className={`text-xs font-medium mb-1 ${statusFilter === "low" ? "text-amber-100" : "text-slate-500"}`}>Kam qolganlar (Min)</p>
                        <h3 className={`text-xl font-black ${statusFilter === "low" ? "text-white" : "text-amber-500"}`}>
                            {loading ? "..." : lowCount} <span className="text-sm font-semibold opacity-70">ta</span>
                        </h3>
                    </div>
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${statusFilter === "low" ? "bg-white/20 text-white" : "bg-amber-50 text-amber-500"}`}>
                        <AlertTriangle size={22} />
                    </div>
                </button>

                <button
                    onClick={() => setStatusFilter(prev => prev === "out" ? "all" : "out")}
                    className={`p-4 rounded-2xl shadow-sm border text-left flex items-center justify-between transition-all ${
                        statusFilter === "out" ? "bg-red-600 text-white border-red-700 shadow-md ring-2 ring-red-300" : "bg-white border-red-100 hover:shadow-md"
                    }`}
                >
                    <div>
                        <p className={`text-xs font-medium mb-1 ${statusFilter === "out" ? "text-red-100" : "text-slate-500"}`}>Tugagan mahsulotlar</p>
                        <h3 className={`text-xl font-black ${statusFilter === "out" ? "text-white" : "text-red-600"}`}>
                            {loading ? "..." : outCount} <span className="text-sm font-semibold opacity-70">ta</span>
                        </h3>
                    </div>
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${statusFilter === "out" ? "bg-white/20 text-white" : "bg-red-50 text-red-500"}`}>
                        <PackageX size={22} />
                    </div>
                </button>
            </div>

            {/* Table Area */}
            <div className="flex-1 flex flex-col p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
                    <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-sm gap-1 flex-wrap">
                        {TABS.map(tab => (
                            <button
                                key={tab.key}
                                onClick={() => setActiveFilter(tab.key)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                                    activeFilter === tab.key
                                        ? tab.color === "orange"
                                            ? "bg-orange-500 text-white shadow-sm"
                                            : tab.color === "purple"
                                            ? "bg-purple-600 text-white shadow-sm"
                                            : tab.color === "emerald"
                                            ? "bg-emerald-500 text-white shadow-sm"
                                            : "bg-blue-600 text-white shadow-sm"
                                        : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                                }`}
                            >
                                {tab.label}
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-black ${activeFilter === tab.key ? "bg-white/25" : "bg-slate-100 text-slate-500"}`}>
                                    {tab.count}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="w-full sm:w-auto flex-1 max-w-md flex items-center gap-3 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                            <input
                                type="text"
                                placeholder="Mahsulot yoki kategoriya nomi..."
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-slate-50 rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-blue-100 text-slate-700 transition-all"
                            />
                        </div>
                        <div className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold border border-blue-100 whitespace-nowrap">
                            {filteredAndSorted.length} ta
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex-1">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold sticky top-0">
                                <tr>
                                    <th className="px-5 py-4 w-8 text-center">#</th>
                                    <SortTh label="Nomi" field="name" />
                                    <SortTh label="Turi" field="type" />
                                    <SortTh label="Qoldiq" field="stock" />
                                    <SortTh label="Tannarxi" field="costPrice" />
                                    <SortTh label="Jami Qiymati" field="totalValue" />
                                    <th className="px-5 py-4">Omborlar bo'yicha</th>
                                    <th className="px-5 py-4">Holat</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                                {loading ? (
                                    <tr>
                                        <td colSpan={8} className="py-16 text-center">
                                            <div className="flex flex-col items-center gap-3 text-slate-400">
                                                <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin" />
                                                <span className="text-sm">Qoldiqlar yuklanmoqda...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredAndSorted.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-16 text-center">
                                            <div className="flex flex-col items-center gap-3 text-slate-400">
                                                <PackageX size={48} className="text-slate-300" />
                                                <span className="text-sm font-medium text-slate-500">Mahsulot topilmadi</span>
                                                <Link href="/eviko/ombor/kirim" className="text-blue-600 font-semibold hover:underline text-sm">
                                                    Yangi kirim qilish
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredAndSorted.map((item, idx) => {
                                        const isLow = item.status === "low";
                                        const isEmpty = item.status === "out";
                                        const tc = typeConfig[item.type] || typeConfig.xomashyo;

                                        return (
                                            <tr
                                                key={item.id}
                                                className={`hover:bg-blue-50/20 transition-colors ${
                                                    isEmpty ? "bg-red-50/20" : isLow ? "bg-amber-50/20" : ""
                                                }`}
                                            >
                                                <td className="px-5 py-3.5 text-center text-xs text-slate-400 font-medium">{idx + 1}</td>
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        {(isEmpty || isLow) && (
                                                            <AlertTriangle size={14} className={isEmpty ? "text-red-500" : "text-amber-500"} />
                                                        )}
                                                        <span className="font-bold text-slate-800">{item.name}</span>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg border ${tc.cls}`}>
                                                        {tc.label}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <div className="flex flex-col">
                                                        <span className={`text-base font-black ${
                                                            isEmpty ? "text-red-600" : isLow ? "text-amber-600" : "text-emerald-600"
                                                        }`}>
                                                            {Number(item.stock.toFixed(2)).toLocaleString()} <span className="text-xs font-semibold opacity-60">{item.unit}</span>
                                                        </span>
                                                        {isEmpty && <span className="text-[10px] text-red-500 font-bold">🔴 Tugagan</span>}
                                                        {isLow && !isEmpty && <span className="text-[10px] text-amber-500 font-bold">⚠️ Min: {item.minStock} {item.unit}</span>}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap font-medium text-slate-600">
                                                    {Math.round(item.costPrice).toLocaleString()} <span className="text-xs opacity-60">UZS/{item.unit}</span>
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap font-black text-slate-800">
                                                    {Math.round(item.totalValue).toLocaleString()} <span className="text-xs text-slate-400 font-semibold">UZS</span>
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    {item.warehouseStocks && Object.keys(item.warehouseStocks).length > 0 ? (
                                                        <div className="flex flex-wrap gap-1 max-w-xs">
                                                            {Object.entries(item.warehouseStocks).map(([wName, wQty]) => (
                                                                <span key={wName} className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px] font-semibold">
                                                                    <span className="text-slate-400">{wName.replace(" Ombori", "").replace(" Ombor", "")}:</span>
                                                                    <strong className={Number(wQty) <= 0 ? "text-red-500" : "text-slate-900"}>{Number((wQty as number).toFixed(2))}</strong>
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-slate-400 italic">Asosiy ombor</span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    {isEmpty ? (
                                                        <span className="px-2.5 py-1 bg-red-100 text-red-700 rounded-lg text-[10px] font-bold uppercase">
                                                            Tugagan
                                                        </span>
                                                    ) : isLow ? (
                                                        <span className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-lg text-[10px] font-bold uppercase">
                                                            Kam qolgan
                                                        </span>
                                                    ) : (
                                                        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-[10px] font-bold uppercase">
                                                            Yetarli
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
