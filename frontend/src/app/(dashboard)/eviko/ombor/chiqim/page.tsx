"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
    Plus, Search, FileSpreadsheet, X, Check, ArrowUpRight,
    RotateCw, AlertTriangle, ChevronDown, ChevronUp, Trash2, Calendar, TrendingDown,
    Printer, Layers, Package
} from "lucide-react";
import { useLang } from "@/lib/LangContext";
import * as XLSX from "xlsx";

interface Product {
    id: string;
    name: string;
    unit: string;
    stock: number;
    price: number;
    productType: "xomashyo" | "polfabrikat" | "mahsulot" | "taom";
}

interface FormRowItem {
    productId: string;
    productName: string;
    productType: string;
    quantity: string;
    unit: string;
    currentStock: number;
    search: string;
    isOpen: boolean;
}

const emptyRow = (): FormRowItem => ({
    productId: "",
    productName: "",
    productType: "xomashyo",
    quantity: "",
    unit: "kg",
    currentStock: 0,
    search: "",
    isOpen: false,
});

const WAREHOUSES = ["Asosiy Ombor", "Oshxona Ombori", "Bar Ombori", "Filial Ombori"];

export default function OmborChiqimPage() {
    const { t } = useLang();
    const [searchQuery, setSearchQuery] = useState("");
    const [chiqimlar, setChiqimlar] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

    // ── Mahsulotlar ro'yxati (API dan) ─────────────────────────────────────
    const [allProducts, setAllProducts] = useState<Product[]>([]);
    const [productsLoading, setProductsLoading] = useState(true);

    const loadProducts = useCallback(async () => {
        try {
            setProductsLoading(true);
            const [xomRes, menuRes] = await Promise.all([
                fetch("/api/eviko/xomashyo"),
                fetch("/api/eviko/menu?all=1"),
            ]);
            const xomData = xomRes.ok ? await xomRes.json() : [];
            const menuData = menuRes.ok ? await menuRes.json() : { items: [] };
            const menuItems: any[] = Array.isArray(menuData.items) ? menuData.items : [];

            const xomashyo: Product[] = (Array.isArray(xomData) ? xomData : []).map((x: any) => ({
                id: x.id,
                name: x.name,
                unit: x.unit || "kg",
                stock: Number(x.stock) || 0,
                price: Number(x.price) || 0,
                productType: x.type === "polfabrikat" ? "polfabrikat" : "xomashyo",
            }));

            const mahsulot: Product[] = menuItems
                .filter((m: any) => m.type === "mahsulot" || !m.type)
                .map((m: any) => ({
                    id: m.id,
                    name: m.name,
                    unit: m.unit || "dona",
                    stock: Number(m.stock) || 0,
                    price: Number(m.cost || m.price) || 0,
                    productType: "mahsulot" as const,
                }));

            setAllProducts([...xomashyo, ...mahsulot]);
        } catch (e) {
            console.error("Mahsulotlar yuklanmadi:", e);
        } finally {
            setProductsLoading(false);
        }
    }, []);

    // ── Xodimlar ro'yxati ──────────────────────────────────────────────────
    const [staffList, setStaffList] = useState<string[]>([]);
    const fetchStaff = async () => {
        try {
            const res = await fetch("/api/eviko/staff");
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) {
                    setStaffList(data.map((s: any) => s.name || s.fullName).filter(Boolean));
                }
            }
        } catch (e) {
            console.error(e);
        }
    };

    const fetchChiqimlar = async () => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/eviko/ombor/chiqim");
            if (res.ok) {
                const data = await res.json();
                setChiqimlar(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error("Chiqimlar yuklanmadi:", e);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchChiqimlar();
        loadProducts();
        fetchStaff();
    }, [loadProducts]);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formHeader, setFormHeader] = useState({
        reason: "prep",
        fromWarehouse: "Asosiy Ombor",
        employee: "Omborchi",
        notes: "",
    });
    const [formRows, setFormRows] = useState<FormRowItem[]>([emptyRow()]);
    const [isSaving, setIsSaving] = useState(false);

    const openModal = () => {
        setIsModalOpen(true);
        setFormRows([emptyRow()]);
        loadProducts();
    };

    const updateRow = (index: number, patch: Partial<FormRowItem>) => {
        setFormRows(prev => prev.map((r, i) => i === index ? { ...r, ...patch } : r));
    };

    const addRow = () => {
        setFormRows(prev => [...prev, emptyRow()]);
    };

    const removeRow = (index: number) => {
        if (formRows.length === 1) return;
        setFormRows(prev => prev.filter((_, i) => i !== index));
    };

    const selectProductForRow = (index: number, prod: Product) => {
        updateRow(index, {
            productId: prod.id,
            productName: prod.name,
            productType: prod.productType,
            unit: prod.unit,
            currentStock: prod.stock,
            search: prod.name,
            isOpen: false
        });
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        const validRows = formRows.filter(r => r.productId && Number(r.quantity) > 0);
        if (!validRows.length) return alert("Kamida bitta mahsulot va uning miqdorini kiriting.");

        // Tekshirish: ombor qoldig'idan ko'p kiritilmaganmi
        for (const r of validRows) {
            if (r.currentStock > 0 && Number(r.quantity) > r.currentStock) {
                return alert(`"${r.productName}" uchun omborda faqat ${r.currentStock} ${r.unit} mavjud!`);
            }
        }

        setIsSaving(true);
        try {
            const res = await fetch("/api/eviko/ombor/chiqim", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...formHeader,
                    date: new Date(),
                    items: validRows.map(r => ({
                        productId: r.productId,
                        productName: r.productName,
                        productType: r.productType,
                        quantity: Number(r.quantity),
                        unit: r.unit
                    }))
                })
            });

            if (res.ok) {
                setIsModalOpen(false);
                setFormRows([emptyRow()]);
                await Promise.all([fetchChiqimlar(), loadProducts()]);
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.error || "Xatolik yuz berdi");
            }
        } catch (error) {
            console.error(error);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (docId: string, docTitle: string) => {
        if (!confirm(`Haqiqatan ham "${docTitle}" chiqim hujjatini bekor qilib, barcha tovarlarni ombor zaxirasiga qaytarmoqchimisiz?`)) return;
        try {
            const res = await fetch("/api/eviko/ombor/chiqim", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ documentId: docId })
            });
            if (res.ok) {
                await Promise.all([fetchChiqimlar(), loadProducts()]);
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.error || "O'chirishda xatolik");
            }
        } catch (e) {
            console.error(e);
        }
    };

    const getReasonLabel = (r: string) => {
        switch (r) {
            case 'prep': return "🍳 Oshxonaga (Tayyorgarlik)";
            case 'sale': return "🛒 Sotuv";
            case 'damage': return "⚠️ Yaroqsiz / Buzilgan";
            case 'writeoff': return "📋 Hisobdan chiqarish";
            case 'staff_meal': return "🍲 Xodimlar ovqati";
            default: return r || "Boshqa";
        }
    };

    const handlePrintNakladnoy = (doc: any) => {
        const items = Array.isArray(doc.items) && doc.items.length > 0 ? doc.items : [doc];
        const dateStr = new Date(doc.date || doc.createdAt).toLocaleString("uz-UZ");
        const docNo = doc.documentId ? doc.documentId.slice(-8).toUpperCase() : doc.id.slice(-8).toUpperCase();
        const reasonLabel = getReasonLabel(doc.reason);

        const rows = items.map((item: any, i: number) => `
            <tr>
                <td style="text-align:center;">${i + 1}</td>
                <td><b>${item.productName}</b></td>
                <td style="text-align:center;"><span style="text-transform:uppercase;font-size:11px;background:#f3f4f6;padding:2px 6px;border-radius:4px;">${item.itemType || "xomashyo"}</span></td>
                <td style="text-align:center;">${item.unit}</td>
                <td style="text-align:right;"><b>${Number(item.quantity).toLocaleString()}</b></td>
                <td style="text-align:right;">${item.totalCost && item.quantity ? Math.round(item.totalCost / item.quantity).toLocaleString() : "—"} so'm</td>
                <td style="text-align:right;"><b>${Number(item.totalCost || 0).toLocaleString()} so'm</b></td>
            </tr>`).join("");

        const totalSum = items.reduce((s: number, it: any) => s + Number(it.totalCost || 0), 0);
        const totalQty = items.reduce((s: number, it: any) => s + Number(it.quantity || 0), 0);

        const win = window.open("", "_blank", "width=860,height=680");
        if (!win) return alert("Pop-up oynalarga ruxsat bering");
        win.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Chiqim Nakladnoyi № ${docNo}</title>
                <style>
                    body { font-family: 'Segoe UI', Arial, sans-serif; padding: 28px; color: #1e293b; line-height: 1.4; }
                    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
                    .logo { font-size: 22px; font-weight: 900; letter-spacing: -0.5px; color: #0f172a; }
                    .title { font-size: 18px; font-weight: 800; text-align: center; text-transform: uppercase; margin: 16px 0; color: #0f172a; }
                    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; font-size: 13px; margin-bottom: 20px; background: #f8fafc; padding: 12px 16px; border-radius: 8px; border: 1px solid #e2e8f0; }
                    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
                    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; }
                    th { background: #f1f5f9; font-weight: 700; text-transform: uppercase; font-size: 11px; color: #475569; }
                    .signatures { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-top: 50px; font-size: 12px; }
                    .sign-line { border-top: 1px solid #334155; margin-top: 36px; padding-top: 6px; text-align: center; font-weight: 600; color: #475569; }
                    @media print {
                        body { padding: 0; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <div>
                        <div class="logo">EVIKO SMART POS</div>
                        <div style="font-size:12px;color:#64748b;">Avtomatlashtirilgan Ombor Tizimi</div>
                    </div>
                    <div style="text-align:right;font-size:12px;color:#64748b;">
                        <div>Chop etilgan sana: ${new Date().toLocaleString("uz-UZ")}</div>
                    </div>
                </div>

                <div class="title">CHIQIM NAKLADNOYI / SARF DALOLATNOMASI № ${docNo}</div>

                <div class="meta-grid">
                    <div><b>Hujjat sanasi:</b> ${dateStr}</div>
                    <div><b>Chiqaruvchi ombor:</b> ${doc.fromWarehouse || "Asosiy Ombor"}</div>
                    <div><b>Sarf sababi:</b> ${reasonLabel}</div>
                    <div><b>Mas'ul xodim:</b> ${doc.employee || "—"}</div>
                    ${doc.notes ? `<div style="grid-column: span 2;"><b>Izoh:</b> ${doc.notes}</div>` : ""}
                </div>

                <table>
                    <thead>
                        <tr>
                            <th style="width:36px;">№</th>
                            <th>Mahsulot / Xomashyo nomi</th>
                            <th style="width:90px;text-align:center;">Turi</th>
                            <th style="width:60px;text-align:center;">Birlik</th>
                            <th style="width:80px;text-align:right;">Miqdori</th>
                            <th style="width:110px;text-align:right;">Tannarx</th>
                            <th style="width:120px;text-align:right;">Jami Qiymat</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                    </tbody>
                    <tfoot>
                        <tr style="background:#f8fafc;font-weight:bold;">
                            <td colspan="4" style="text-align:right;">JAMI:</td>
                            <td style="text-align:right;">${totalQty.toLocaleString()}</td>
                            <td></td>
                            <td style="text-align:right;color:#0f172a;">${totalSum.toLocaleString()} so'm</td>
                        </tr>
                    </tfoot>
                </table>

                <div class="signatures">
                    <div>
                        <div>Ruxsat berdi (Menejer):</div>
                        <div class="sign-line">Imzo / F.I.SH</div>
                    </div>
                    <div>
                        <div>Topshirdi (Omborchi):</div>
                        <div class="sign-line">Imzo / F.I.SH</div>
                    </div>
                    <div>
                        <div>Qabul qildi (Mas'ul / Oshpaz):</div>
                        <div class="sign-line">Imzo / F.I.SH</div>
                    </div>
                </div>

                <script>
                    window.onload = () => { window.print(); };
                </script>
            </body>
            </html>
        `);
        win.document.close();
    };

    const exportToExcel = () => {
        try {
            const dataToExport: any[] = [];
            filtered.forEach((doc, docIdx) => {
                const items = Array.isArray(doc.items) && doc.items.length > 0 ? doc.items : [doc];
                items.forEach((item: any, itIdx: number) => {
                    dataToExport.push({
                        "№": `${docIdx + 1}.${itIdx + 1}`,
                        "Hujjat №": doc.documentId ? doc.documentId.slice(-8).toUpperCase() : doc.id.slice(-8).toUpperCase(),
                        "Sana": new Date(doc.date || doc.createdAt).toLocaleString("ru-RU"),
                        "Chiqaruvchi Ombor": doc.fromWarehouse,
                        "Sarf Sababi": getReasonLabel(doc.reason),
                        "Mahsulot Nomi": item.productName,
                        "Turi": item.itemType || "xomashyo",
                        "Chiqim Miqdori": item.quantity,
                        "Birligi": item.unit,
                        "Jami Qiymati (UZS)": item.totalCost || 0,
                        "Mas'ul Xodim": doc.employee,
                        "Izoh": doc.notes || item.notes || ""
                    });
                });
            });
            const ws = XLSX.utils.json_to_sheet(dataToExport);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Chiqimlar");
            XLSX.writeFile(wb, `Chiqim_Nakladnoylari_${new Date().toISOString().slice(0, 10)}.xlsx`);
        } catch (e) {
            console.error("Excel eksport xatosi:", e);
        }
    };

    const filtered = useMemo(() => {
        return chiqimlar.filter(c => {
            const matchHeader =
                c.documentId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.reason?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.fromWarehouse?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.employee?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.notes?.toLowerCase().includes(searchQuery.toLowerCase());

            const matchItems = Array.isArray(c.items) && c.items.some((it: any) =>
                it.productName?.toLowerCase().includes(searchQuery.toLowerCase())
            );

            return matchHeader || matchItems;
        });
    }, [chiqimlar, searchQuery]);

    const totalCostSum = useMemo(() => {
        return chiqimlar.reduce((sum, c) => sum + (Number(c.totalCost) || 0), 0);
    }, [chiqimlar]);

    const totalItemsCount = useMemo(() => {
        return chiqimlar.reduce((sum, c) => sum + (Array.isArray(c.items) ? c.items.length : 1), 0);
    }, [chiqimlar]);

    return (
        <div className="animate-fade-in relative bg-slate-50 min-h-full flex flex-col">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 px-6 py-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Ombor Chiqimi Nakladnoylari</h1>
                            <span className="px-3 py-1 bg-amber-50 text-amber-700 text-xs font-bold rounded-lg border border-amber-200">
                                3-Bosqich: Guruhli Nakladnoy & Pechat
                            </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">Oshxona, bar yoki boshqa ehtiyojlar uchun ombordan chiqarilgan hujjatlar va sarf dalolatnomalari</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                        <button
                            onClick={exportToExcel}
                            className="flex items-center gap-2 px-4 py-2.5 bg-white border-2 border-emerald-500 text-emerald-600 rounded-xl text-sm font-bold hover:bg-emerald-50 transition-all shadow-sm"
                        >
                            <FileSpreadsheet size={18} /> Excel Eksport
                        </button>
                        <button
                            onClick={openModal}
                            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-orange-500/30 hover:-translate-y-0.5 transition-all"
                        >
                            <Plus size={18} strokeWidth={2.5} /> Yangi Chiqim Nakladnoyi
                        </button>
                    </div>
                </div>
            </div>

            {/* Metrics */}
            <div className="px-6 py-4 grid sm:grid-cols-3 gap-4 border-b border-slate-200 bg-white/50">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-slate-500 font-medium mb-1">Jami Chiqim Hujjatlari</p>
                        <h3 className="text-xl font-black text-slate-800">
                            {isLoading ? "..." : chiqimlar.length} <span className="text-sm font-semibold text-slate-400">hujjat ({totalItemsCount} ta tovar)</span>
                        </h3>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                        <Layers size={22} />
                    </div>
                </div>

                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-slate-500 font-medium mb-1">Chiqim Qilingan Jami Qiymat</p>
                        <h3 className="text-xl font-black text-amber-600">
                            {isLoading ? "..." : Math.round(totalCostSum).toLocaleString()} <span className="text-sm font-semibold text-slate-400">UZS</span>
                        </h3>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                        <TrendingDown size={22} />
                    </div>
                </div>

                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-slate-500 font-medium mb-1">Asosiy Chiqim Ombori</p>
                        <h3 className="text-lg font-bold text-slate-800">Asosiy Ombor</h3>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                        <ArrowUpRight size={22} />
                    </div>
                </div>
            </div>

            {/* Table Area */}
            <div className="flex-1 p-6">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between mb-4 bg-white p-2 rounded-xl border border-slate-200 shadow-sm gap-4">
                    <div className="w-full sm:flex-1 sm:max-w-md relative">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
                        <input
                            type="text"
                            placeholder="Qidiruv (hujjat raqami, mahsulot, sabab, ombor yoki xodim)..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-amber-200 text-slate-700 transition-all"
                        />
                    </div>
                    <button onClick={fetchChiqimlar} className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500 shadow-sm">
                        <RotateCw size={17} className={isLoading ? "animate-spin text-amber-500" : ""} />
                    </button>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold sticky top-0">
                                <tr>
                                    <th className="px-5 py-4 w-12 text-center">#</th>
                                    <th className="px-5 py-4">Hujjat № & Sana</th>
                                    <th className="px-5 py-4">Chiqaruvchi Ombor</th>
                                    <th className="px-5 py-4">Sarf Sababi</th>
                                    <th className="px-5 py-4">Tovarlar Soni</th>
                                    <th className="px-5 py-4 text-right">Jami Qiymat</th>
                                    <th className="px-5 py-4">Mas'ul Xodim</th>
                                    <th className="px-5 py-4 text-center">Amallar</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={8} className="py-16 text-center">
                                            <div className="flex flex-col items-center gap-3 text-slate-400">
                                                <div className="w-8 h-8 border-4 border-amber-200 border-t-amber-500 rounded-full animate-spin" />
                                                <span className="text-sm font-medium">Yuklanmoqda...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-16 text-center text-slate-400">
                                            Chiqim nakladnoylari topilmadi.
                                        </td>
                                    </tr>
                                ) : (
                                    filtered.map((doc, idx) => {
                                        const docId = doc.documentId || doc.id;
                                        const isExpanded = expandedDocId === docId;
                                        const items = Array.isArray(doc.items) && doc.items.length > 0 ? doc.items : [doc];
                                        const docNo = doc.documentId ? doc.documentId.slice(-8).toUpperCase() : doc.id.slice(-8).toUpperCase();

                                        return (
                                            <>
                                                <tr key={docId} className="hover:bg-amber-50/20 transition-colors group">
                                                    <td className="px-5 py-4 text-center">
                                                        <button
                                                            onClick={() => setExpandedDocId(isExpanded ? null : docId)}
                                                            className="p-1 rounded-md text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-all"
                                                        >
                                                            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                                        </button>
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                                                #{docNo}
                                                            </span>
                                                        </div>
                                                        <div className="text-xs text-slate-400 mt-1">
                                                            {new Date(doc.date || doc.createdAt).toLocaleString("ru-RU", { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                        </div>
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold">
                                                            {doc.fromWarehouse || "Asosiy Ombor"}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-4 text-xs font-semibold text-slate-700">
                                                        {getReasonLabel(doc.reason)}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <button
                                                            onClick={() => setExpandedDocId(isExpanded ? null : docId)}
                                                            className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-lg text-xs font-bold transition-all"
                                                        >
                                                            <Package size={13} /> {items.length} ta tovar
                                                            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                                        </button>
                                                    </td>
                                                    <td className="px-5 py-4 text-right font-black text-amber-600">
                                                        {Math.round(doc.totalCost || 0).toLocaleString()} <span className="text-xs font-semibold text-slate-400">UZS</span>
                                                    </td>
                                                    <td className="px-5 py-4 text-xs font-medium text-slate-600">
                                                        {doc.employee || "—"}
                                                    </td>
                                                    <td className="px-5 py-4 text-center">
                                                        <div className="flex items-center justify-center gap-1.5">
                                                            <button
                                                                onClick={() => handlePrintNakladnoy(doc)}
                                                                className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-bold transition-all shadow-sm"
                                                                title="Chiqim nakladnoyini chop etish"
                                                            >
                                                                <Printer size={14} /> Chop etish
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(docId, `#${docNo}`)}
                                                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                                                title="Hujjatni bekor qilish va tovarlarni zaxiraga qaytarish"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>

                                                {/* Expanded Details Drawer */}
                                                {isExpanded && (
                                                    <tr className="bg-slate-50/80 border-b border-amber-100">
                                                        <td colSpan={8} className="px-8 py-4">
                                                            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-inner">
                                                                <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                                                                    <div className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-2">
                                                                        <Layers size={14} className="text-amber-500" />
                                                                        Hujjat tarkibidagi tovarlar ({items.length} ta)
                                                                    </div>
                                                                    {doc.notes && (
                                                                        <div className="text-xs text-slate-500 italic">
                                                                            <b>Izoh:</b> {doc.notes}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <table className="w-full text-xs">
                                                                    <thead>
                                                                        <tr className="text-slate-400 border-b border-slate-100">
                                                                            <th className="py-2 text-left">№</th>
                                                                            <th className="py-2 text-left">Mahsulot nomi</th>
                                                                            <th className="py-2 text-center">Turi</th>
                                                                            <th className="py-2 text-right">Miqdori</th>
                                                                            <th className="py-2 text-right">Tannarx</th>
                                                                            <th className="py-2 text-right">Jami Summa</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody className="divide-y divide-slate-50 text-slate-700">
                                                                        {items.map((it: any, itemIdx: number) => (
                                                                            <tr key={it.id || itemIdx} className="hover:bg-slate-50">
                                                                                <td className="py-2.5 text-slate-400 font-mono">{itemIdx + 1}</td>
                                                                                <td className="py-2.5 font-bold text-slate-800">{it.productName}</td>
                                                                                <td className="py-2.5 text-center">
                                                                                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold uppercase">
                                                                                        {it.itemType || "xomashyo"}
                                                                                    </span>
                                                                                </td>
                                                                                <td className="py-2.5 text-right font-black text-amber-600">
                                                                                    {Number(it.quantity).toFixed(2)} <span className="font-normal text-slate-500">{it.unit}</span>
                                                                                </td>
                                                                                <td className="py-2.5 text-right text-slate-600">
                                                                                    {it.totalCost && it.quantity ? Math.round(it.totalCost / it.quantity).toLocaleString() : "—"} so'm
                                                                                </td>
                                                                                <td className="py-2.5 text-right font-bold text-slate-900">
                                                                                    {Number(it.totalCost || 0).toLocaleString()} so'm
                                                                                </td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* ── MULTI-ITEM CHIQIM MODAL ─────────────────────────────────────── */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Modal Header */}
                        <div className="p-6 border-b border-amber-100 bg-amber-50/60 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/30">
                                    <ArrowUpRight size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-slate-900">Yangi Chiqim Nakladnoyi</h2>
                                    <p className="text-xs text-slate-500 font-medium">Bir nechta mahsulotni bitta sarf hujjati bilan chiqarish</p>
                                </div>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
                            {/* Header fields */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Chiqaruvchi Ombor</label>
                                    <select
                                        value={formHeader.fromWarehouse}
                                        onChange={(e) => setFormHeader({ ...formHeader, fromWarehouse: e.target.value })}
                                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-amber-300"
                                    >
                                        {WAREHOUSES.map(w => <option key={w} value={w}>{w}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Sarf Sababi</label>
                                    <select
                                        value={formHeader.reason}
                                        onChange={(e) => setFormHeader({ ...formHeader, reason: e.target.value })}
                                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-amber-300"
                                    >
                                        <option value="prep">🍳 Oshxonaga (Tayyorgarlik)</option>
                                        <option value="staff_meal">🍲 Xodimlar ovqati</option>
                                        <option value="damage">⚠️ Yaroqsiz / Buzilgan</option>
                                        <option value="writeoff">📋 Hisobdan chiqarish</option>
                                        <option value="other">Boshqa ehtiyoj</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Mas'ul Xodim</label>
                                    {staffList.length > 0 ? (
                                        <select
                                            value={formHeader.employee}
                                            onChange={(e) => setFormHeader({ ...formHeader, employee: e.target.value })}
                                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-amber-300"
                                        >
                                            {staffList.map(s => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    ) : (
                                        <input
                                            type="text"
                                            value={formHeader.employee}
                                            onChange={(e) => setFormHeader({ ...formHeader, employee: e.target.value })}
                                            placeholder="Mas'ul ism-familiyasi"
                                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-amber-300"
                                        />
                                    )}
                                </div>

                                <div className="sm:col-span-3">
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Umumiy Izoh (ixtiyoriy)</label>
                                    <input
                                        type="text"
                                        value={formHeader.notes}
                                        onChange={(e) => setFormHeader({ ...formHeader, notes: e.target.value })}
                                        placeholder="Masalan: Tushlik tayyorlash uchun ertalab olingan xomashyolar"
                                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-300"
                                    />
                                </div>
                            </div>

                            {/* Dynamic Items Builder */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
                                        <Layers size={16} className="text-amber-500" />
                                        Chiqarilayotgan Mahsulotlar Ro'yxati ({formRows.length} ta)
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={addRow}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 rounded-xl text-xs font-bold hover:bg-amber-100 transition-all"
                                    >
                                        <Plus size={14} /> Qator qo'shish
                                    </button>
                                </div>

                                <div className="space-y-2.5">
                                    {formRows.map((row, index) => {
                                        const filteredProd = allProducts.filter(p =>
                                            p.name.toLowerCase().includes(row.search.toLowerCase())
                                        );

                                        return (
                                            <div key={index} className="p-3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                                                <span className="text-xs font-bold text-slate-400 w-5 text-center hidden sm:block">
                                                    {index + 1}
                                                </span>

                                                {/* Combobox Search */}
                                                <div className="relative flex-1">
                                                    <input
                                                        type="text"
                                                        value={row.search}
                                                        placeholder="Mahsulot yoki xomashyo qidiring..."
                                                        onFocus={() => updateRow(index, { isOpen: true })}
                                                        onChange={(e) => updateRow(index, { search: e.target.value, isOpen: true })}
                                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-amber-300"
                                                        required
                                                    />
                                                    {row.isOpen && (
                                                        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-48 overflow-y-auto z-30 divide-y divide-slate-100">
                                                            {productsLoading ? (
                                                                <div className="p-3 text-center text-xs text-slate-400">Yuklanmoqda...</div>
                                                            ) : filteredProd.length === 0 ? (
                                                                <div className="p-3 text-center text-xs text-slate-400">Topilmadi</div>
                                                            ) : (
                                                                filteredProd.map(prod => (
                                                                    <div
                                                                        key={prod.id}
                                                                        onClick={() => selectProductForRow(index, prod)}
                                                                        className="p-2.5 hover:bg-amber-50 cursor-pointer flex items-center justify-between transition-colors"
                                                                    >
                                                                        <div>
                                                                            <span className="text-sm font-bold text-slate-800">{prod.name}</span>
                                                                            <span className="ml-2 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                                                                                {prod.productType}
                                                                            </span>
                                                                        </div>
                                                                        <div className="text-xs font-bold text-amber-600">
                                                                            Zaxira: {prod.stock} {prod.unit}
                                                                        </div>
                                                                    </div>
                                                                ))
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Quantity & Unit */}
                                                <div className="flex items-center gap-2">
                                                    <div className="w-28 relative">
                                                        <input
                                                            type="number"
                                                            step="any"
                                                            min="0.001"
                                                            value={row.quantity}
                                                            onChange={(e) => updateRow(index, { quantity: e.target.value })}
                                                            placeholder="Miqdor"
                                                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-amber-600 outline-none focus:bg-white focus:ring-2 focus:ring-amber-300"
                                                            required
                                                        />
                                                    </div>
                                                    <span className="text-xs font-bold text-slate-500 w-12 text-center bg-slate-100 py-2 rounded-xl">
                                                        {row.unit}
                                                    </span>

                                                    {/* Current stock hint */}
                                                    {row.productId && (
                                                        <span className={`text-[11px] font-semibold px-2 py-1 rounded-lg ${
                                                            row.currentStock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                                                        }`}>
                                                            {row.currentStock} mavjud
                                                        </span>
                                                    )}

                                                    {/* Remove Button */}
                                                    <button
                                                        type="button"
                                                        onClick={() => removeRow(index)}
                                                        disabled={formRows.length === 1}
                                                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                                <div className="text-xs text-slate-500">
                                    Jami: <b>{formRows.filter(r => r.productId).length} ta</b> tanlangan mahsulot
                                </div>

                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all"
                                    >
                                        Bekor qilish
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSaving}
                                        className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-orange-500/30 hover:opacity-95 disabled:opacity-50 transition-all"
                                    >
                                        {isSaving ? "Saqlanmoqda..." : "Nakladnoyni Tasdiqlash"}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
