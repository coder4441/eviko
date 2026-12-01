"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
    Plus, Search, FileSpreadsheet, X, Check, ClipboardCheck,
    RotateCw, AlertTriangle, TrendingDown, TrendingUp, Minus, ChevronDown,
    Building2, CheckCircle2, ListChecks
} from "lucide-react";
import { useLang } from "@/lib/LangContext";
import * as XLSX from "xlsx";

interface VedomostRow {
    productId: string;
    productName: string;
    productType: "xomashyo" | "polfabrikat" | "mahsulot";
    unit: string;
    systemStock: number;
    actualStock: string;
    costPrice: number;
}

const WAREHOUSES = ["Asosiy Ombor", "Oshxona Ombori", "Bar Ombori", "Filial Ombori"];

export default function OmborInventarizatsiyaPage() {
    const { t } = useLang();

    const [allProducts, setAllProducts] = useState<any[]>([]);
    const [productsLoading, setProductsLoading] = useState(true);
    const [historyItems, setHistoryItems] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [staffList, setStaffList] = useState<any[]>([]);

    // ── Vedomost Modal (Bulk Inventory Sheet) ──────────────────────────────────
    const [isVedomostOpen, setIsVedomostOpen] = useState(false);
    const [vedomostWarehouse, setVedomostWarehouse] = useState("Asosiy Ombor");
    const [vedomostEmployee, setVedomostEmployee] = useState("Bosh hisobchi");
    const [vedomostRows, setVedomostRows] = useState<VedomostRow[]>([]);
    const [vedomostSearch, setVedomostSearch] = useState("");
    const [isSavingVedomost, setIsSavingVedomost] = useState(false);

    // ── Quick Single Item Modal ───────────────────────────────────────────────
    const [isSingleModalOpen, setIsSingleModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        productId: "", productName: "", systemStock: "", actualStock: "",
        warehouse: "Asosiy Ombor", employee: "", unit: "kg", productType: "",
    });
    const [prodSearch, setProdSearch] = useState("");
    const [isComboOpen, setIsComboOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const comboRef = useRef<HTMLDivElement>(null);

    const loadProducts = useCallback(async () => {
        try {
            setProductsLoading(true);
            const res = await fetch(`/api/eviko/ombor/qoldiqlar?warehouse=${encodeURIComponent(vedomostWarehouse)}`);
            if (res.ok) {
                const data = await res.json();
                setAllProducts(Array.isArray(data.items) ? data.items : []);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setProductsLoading(false);
        }
    }, [vedomostWarehouse]);

    const fetchHistory = async () => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/eviko/ombor/inventarizatsiya");
            if (res.ok) setHistoryItems(await res.json());
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchStaff = async () => {
        try {
            const res = await fetch("/api/eviko/staff");
            if (res.ok) {
                const data = await res.json();
                const list = data.staff || (Array.isArray(data) ? data : []);
                setStaffList(list);
                if (list.length > 0) setVedomostEmployee(list[0].name || list[0].username);
            }
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        fetchHistory();
        loadProducts();
        fetchStaff();
    }, [loadProducts]);

    // Open Vedomost with current products prefilled
    const openVedomost = () => {
        const rows: VedomostRow[] = allProducts.map(p => ({
            productId: p.id,
            productName: p.name,
            productType: p.type,
            unit: p.unit || "kg",
            systemStock: Number(p.stock || 0),
            actualStock: String(Number(p.stock || 0)), // default same
            costPrice: Number(p.costPrice || 0)
        }));
        setVedomostRows(rows);
        setIsVedomostOpen(true);
    };

    const handleActualChange = (productId: string, val: string) => {
        setVedomostRows(prev => prev.map(r => r.productId === productId ? { ...r, actualStock: val } : r));
    };

    const submitVedomost = async () => {
        if (!vedomostRows.length) return;
        setIsSavingVedomost(true);
        try {
            const payloadItems = vedomostRows.map(r => ({
                productId: r.productId,
                productName: r.productName,
                productType: r.productType,
                unit: r.unit,
                systemStock: r.systemStock,
                actualStock: Number(r.actualStock || 0)
            }));

            const res = await fetch("/api/eviko/ombor/inventarizatsiya", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    date: new Date(),
                    warehouse: vedomostWarehouse,
                    employee: vedomostEmployee,
                    items: payloadItems
                })
            });

            if (res.ok) {
                setIsVedomostOpen(false);
                await Promise.all([fetchHistory(), loadProducts()]);
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.error || "Xatolik yuz berdi");
            }
        } catch (e) {
            console.error(e);
            alert("Inventarizatsiyani saqlashda xatolik");
        } finally {
            setIsSavingVedomost(false);
        }
    };

    // Quick single item save
    const handleSingleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.productId) return alert("Mahsulotni tanlang.");
        if (formData.actualStock === "") return alert("Haqiqiy qoldiqni kiriting.");

        setIsSaving(true);
        try {
            const payload = {
                date: new Date(),
                ...formData,
                systemStock: Number(formData.systemStock),
                actualStock: Number(formData.actualStock),
            };
            const res = await fetch("/api/eviko/ombor/inventarizatsiya", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            if (res.ok) {
                setIsSingleModalOpen(false);
                setFormData({ productId: "", productName: "", systemStock: "", actualStock: "", warehouse: "Asosiy Ombor", employee: "", unit: "kg", productType: "" });
                setProdSearch("");
                await Promise.all([fetchHistory(), loadProducts()]);
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.error || "Xatolik yuz berdi");
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsSaving(false);
        }
    };

    const exportToExcel = () => {
        try {
            const dataToExport = historyItems.map((item, idx) => ({
                "№": idx + 1,
                "Sana": new Date(item.createdAt).toLocaleString("ru-RU"),
                "Mahsulot": item.productName,
                "Ombor": item.warehouse,
                "Tizimda": item.systemStock,
                "Haqiqiy": item.actualStock,
                "Farq": item.difference,
                "Birligi": item.unit,
                "Mas'ul": item.employee
            }));
            const ws = XLSX.utils.json_to_sheet(dataToExport);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Inventarizatsiya");
            XLSX.writeFile(wb, `Inventarizatsiya_${new Date().toISOString().slice(0, 10)}.xlsx`);
        } catch (e) {
            console.error("Excel eksport xatosi:", e);
        }
    };

    const filteredHistory = useMemo(() => {
        return historyItems.filter(h =>
            h.productName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            h.warehouse?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            h.employee?.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [historyItems, searchQuery]);

    const filteredVedomostRows = useMemo(() => {
        return vedomostRows.filter(r =>
            !vedomostSearch || r.productName.toLowerCase().includes(vedomostSearch.toLowerCase())
        );
    }, [vedomostRows, vedomostSearch]);

    // Vedomost summary stats
    const vedomostStats = useMemo(() => {
        let totalGain = 0;
        let totalLoss = 0;
        let diffCount = 0;

        for (const r of vedomostRows) {
            const actual = Number(r.actualStock || 0);
            const diff = actual - r.systemStock;
            if (diff > 0) {
                totalGain += diff * r.costPrice;
                diffCount++;
            } else if (diff < 0) {
                totalLoss += Math.abs(diff) * r.costPrice;
                diffCount++;
            }
        }
        return { totalGain, totalLoss, diffCount };
    }, [vedomostRows]);

    return (
        <div className="animate-fade-in bg-slate-50 min-h-full flex flex-col">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 px-6 py-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Inventarizatsiya</h1>
                            <span className="px-3 py-1 bg-purple-50 text-purple-700 text-xs font-bold rounded-lg border border-purple-200">
                                Sanoq & Vedomost
                            </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">Ombordagi haqiqiy qoldiqni sanash va kamomad/ortiqlikni to'g'rilash</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                        <button
                            onClick={exportToExcel}
                            className="flex items-center gap-2 px-4 py-2.5 bg-white border-2 border-emerald-500 text-emerald-600 rounded-xl text-sm font-bold hover:bg-emerald-50 transition-all shadow-sm"
                        >
                            <FileSpreadsheet size={18} /> Excel
                        </button>

                        <button
                            onClick={() => { setIsSingleModalOpen(true); loadProducts(); }}
                            className="flex items-center gap-2 px-4 py-2.5 bg-white border-2 border-slate-300 text-slate-700 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all shadow-sm"
                        >
                            <Plus size={18} /> Yakka mahsulot
                        </button>

                        <button
                            onClick={openVedomost}
                            className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 text-white rounded-xl text-sm font-bold hover:bg-purple-700 transition-all shadow-lg shadow-purple-500/30 hover:-translate-y-0.5"
                        >
                            <ListChecks size={18} strokeWidth={2.5} /> To'liq Vedomost Ochish
                        </button>
                    </div>
                </div>
            </div>

            {/* History Table */}
            <div className="flex-1 p-6">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between mb-4 bg-white p-2 rounded-xl border border-slate-200 shadow-sm gap-4">
                    <div className="w-full sm:flex-1 sm:max-w-md relative">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                        <input
                            type="text"
                            placeholder="Qidiruv (mahsulot, ombor yoki mas'ul)..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-purple-200 text-slate-700 transition-all"
                        />
                    </div>
                    <button
                        onClick={fetchHistory}
                        className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500 shadow-sm"
                        title="Yangilash"
                    >
                        <RotateCw size={17} className={isLoading ? "animate-spin text-purple-600" : ""} />
                    </button>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold sticky top-0">
                                <tr>
                                    <th className="px-5 py-4 w-8 text-center">#</th>
                                    <th className="px-5 py-4">Sana</th>
                                    <th className="px-5 py-4">Mahsulot</th>
                                    <th className="px-5 py-4">Ombor</th>
                                    <th className="px-5 py-4">Tizimda</th>
                                    <th className="px-5 py-4">Haqiqiy</th>
                                    <th className="px-5 py-4">Farq</th>
                                    <th className="px-5 py-4">Mas'ul xodim</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={8} className="py-16 text-center">
                                            <div className="flex flex-col items-center gap-3 text-slate-400">
                                                <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
                                                <span className="text-sm">Yuklanmoqda...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredHistory.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-16 text-center text-slate-400">
                                            Inventarizatsiya tarixi mavjud emas.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredHistory.map((item, idx) => {
                                        const diff = Number(item.difference || 0);
                                        const isZero = diff === 0;
                                        const isPlus = diff > 0;
                                        const isMinus = diff < 0;

                                        return (
                                            <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="px-5 py-3.5 text-center text-xs text-slate-400 font-medium">{idx + 1}</td>
                                                <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-500">
                                                    {new Date(item.createdAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap font-bold text-slate-800">
                                                    {item.productName}
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold">
                                                        {item.warehouse}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap font-medium text-slate-600">
                                                    {Number(item.systemStock).toFixed(2)} {item.unit}
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap font-bold text-slate-900">
                                                    {Number(item.actualStock).toFixed(2)} {item.unit}
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap">
                                                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black ${
                                                        isZero ? "bg-slate-100 text-slate-600" : isPlus ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                                                    }`}>
                                                        {isZero ? "Farq yo'q ✓" : isPlus ? `+${diff.toFixed(2)} (Ortiqlik)` : `${diff.toFixed(2)} (Kamomad)`}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-500">
                                                    {item.employee}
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

            {/* ── FULL INVENTORY SHEET (VEDOMOST) MODAL ───────────────────────── */}
            {isVedomostOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Vedomost Header */}
                        <div className="p-6 border-b border-slate-200 bg-purple-50/60 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-lg shadow-purple-500/30">
                                    <ListChecks size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-slate-900">To'liq Inventarizatsiya Vedomosti</h2>
                                    <p className="text-xs text-slate-500 font-medium">Barcha tovarlar bo'yicha haqiqiy sanoqni kiritish</p>
                                </div>
                            </div>
                            <button onClick={() => setIsVedomostOpen(false)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                                <X size={22} />
                            </button>
                        </div>

                        {/* Warehouse & Employee Selector */}
                        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-500 uppercase">Ombor:</span>
                                    <select
                                        value={vedomostWarehouse}
                                        onChange={e => setVedomostWarehouse(e.target.value)}
                                        className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-800 outline-none"
                                    >
                                        {WAREHOUSES.map(w => (
                                            <option key={w} value={w}>{w}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-500 uppercase">Mas'ul:</span>
                                    <select
                                        value={vedomostEmployee}
                                        onChange={e => setVedomostEmployee(e.target.value)}
                                        className="px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-800 outline-none"
                                    >
                                        {staffList.map(s => (
                                            <option key={s.id} value={s.name || s.username}>{s.name || s.username}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="w-full sm:w-64 relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                                <input
                                    type="text"
                                    placeholder="Vedomost ichidan qidirish..."
                                    value={vedomostSearch}
                                    onChange={e => setVedomostSearch(e.target.value)}
                                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none"
                                />
                            </div>
                        </div>

                        {/* Vedomost Table */}
                        <div className="flex-1 overflow-y-auto p-6">
                            <table className="w-full text-sm text-left border-collapse">
                                <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 z-10">
                                    <tr>
                                        <th className="px-4 py-3 rounded-l-xl w-8 text-center">#</th>
                                        <th className="px-4 py-3">Mahsulot nomi</th>
                                        <th className="px-4 py-3">Turi</th>
                                        <th className="px-4 py-3 text-right">Tizimdagi qoldiq</th>
                                        <th className="px-4 py-3 w-40 text-center">Haqiqiy sanalgan</th>
                                        <th className="px-4 py-3 text-right rounded-r-xl">Farq</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {filteredVedomostRows.map((row, idx) => {
                                        const actual = Number(row.actualStock || 0);
                                        const diff = actual - row.systemStock;
                                        const isPlus = diff > 0;
                                        const isMinus = diff < 0;

                                        return (
                                            <tr key={row.productId} className={`hover:bg-purple-50/20 transition-colors ${isMinus ? "bg-red-50/20" : isPlus ? "bg-emerald-50/20" : ""}`}>
                                                <td className="px-4 py-2.5 text-center text-xs text-slate-400 font-medium">{idx + 1}</td>
                                                <td className="px-4 py-2.5 font-bold text-slate-800">{row.productName}</td>
                                                <td className="px-4 py-2.5">
                                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                                        {row.productType}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5 text-right font-medium text-slate-600">
                                                    {row.systemStock.toFixed(2)} <span className="text-xs text-slate-400">{row.unit}</span>
                                                </td>
                                                <td className="px-4 py-2.5 text-center">
                                                    <input
                                                        type="number"
                                                        step="any"
                                                        value={row.actualStock}
                                                        onChange={e => handleActualChange(row.productId, e.target.value)}
                                                        className={`w-32 px-3 py-1.5 text-center font-bold text-sm rounded-xl border outline-none focus:ring-2 focus:ring-purple-400 ${
                                                            isMinus ? "border-red-400 bg-red-50 text-red-700" : isPlus ? "border-emerald-400 bg-emerald-50 text-emerald-700" : "border-slate-300"
                                                        }`}
                                                    />
                                                </td>
                                                <td className="px-4 py-2.5 text-right whitespace-nowrap">
                                                    <span className={`text-xs font-black px-2 py-1 rounded-lg ${
                                                        diff === 0 ? "text-slate-400" : isPlus ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                                                    }`}>
                                                        {diff === 0 ? "0" : (isPlus ? `+${diff.toFixed(2)}` : diff.toFixed(2))} {row.unit}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Vedomost Footer with summary and save button */}
                        <div className="p-6 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="flex items-center gap-6 text-xs font-bold">
                                <div>
                                    <span className="text-slate-400">Farqli pozitsiyalar: </span>
                                    <strong className="text-purple-700 text-sm">{vedomostStats.diffCount} ta</strong>
                                </div>
                                <div>
                                    <span className="text-slate-400">Jami ortiqlik: </span>
                                    <strong className="text-emerald-600 text-sm">+{vedomostStats.totalGain.toLocaleString()} UZS</strong>
                                </div>
                                <div>
                                    <span className="text-slate-400">Jami kamomad: </span>
                                    <strong className="text-red-600 text-sm">-{vedomostStats.totalLoss.toLocaleString()} UZS</strong>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => setIsVedomostOpen(false)}
                                    className="px-5 py-2.5 text-slate-600 font-bold hover:bg-slate-200 rounded-xl text-sm transition-all"
                                >
                                    Bekor qilish
                                </button>
                                <button
                                    onClick={submitVedomost}
                                    disabled={isSavingVedomost}
                                    className="px-6 py-2.5 bg-purple-600 text-white rounded-xl text-sm font-bold hover:bg-purple-700 transition-all shadow-lg shadow-purple-500/30 flex items-center gap-2"
                                >
                                    {isSavingVedomost ? <RotateCw className="animate-spin" size={18} /> : <Check size={18} />}
                                    Inventarizatsiyani Tasdiqlash
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── QUICK SINGLE ITEM MODAL ─────────────────────────────────────── */}
            {isSingleModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                            <h2 className="text-lg font-bold text-slate-800">Yakka mahsulot sanoqi</h2>
                            <button onClick={() => setIsSingleModalOpen(false)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleSingleSave} className="p-6 space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-600">Mahsulot</label>
                                <select
                                    value={formData.productId}
                                    onChange={e => {
                                        const p = allProducts.find(item => item.id === e.target.value);
                                        if (p) {
                                            setFormData({
                                                ...formData,
                                                productId: p.id,
                                                productName: p.name,
                                                systemStock: String(p.stock || 0),
                                                unit: p.unit || "kg",
                                                productType: p.type
                                            });
                                        }
                                    }}
                                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium outline-none focus:border-purple-500"
                                >
                                    <option value="">Mahsulotni tanlang...</option>
                                    {allProducts.map(p => (
                                        <option key={p.id} value={p.id}>{p.name} ({p.stock} {p.unit})</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-600">Tizimda ({formData.unit || "kg"})</label>
                                    <input
                                        type="text"
                                        readOnly
                                        value={formData.systemStock}
                                        className="w-full mt-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-500"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-600">Haqiqiy sanalgan</label>
                                    <input
                                        type="number"
                                        step="any"
                                        required
                                        value={formData.actualStock}
                                        onChange={e => setFormData({ ...formData, actualStock: e.target.value })}
                                        className="w-full mt-1 px-4 py-2.5 rounded-xl border border-purple-300 text-sm font-bold text-purple-700 outline-none focus:ring-2 focus:ring-purple-200"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-600">Ombor</label>
                                <select
                                    value={formData.warehouse}
                                    onChange={e => setFormData({ ...formData, warehouse: e.target.value })}
                                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium outline-none"
                                >
                                    {WAREHOUSES.map(w => (
                                        <option key={w} value={w}>{w}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3">
                                <button type="button" onClick={() => setIsSingleModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-500">
                                    Bekor qilish
                                </button>
                                <button type="submit" disabled={isSaving} className="px-5 py-2.5 bg-purple-600 text-white rounded-xl text-sm font-bold hover:bg-purple-700 shadow-lg shadow-purple-500/30">
                                    {isSaving ? "Saqlanmoqda..." : "Saqlash"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
