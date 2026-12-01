"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
    Plus, Search, FileSpreadsheet, X, Check, ArrowRightLeft,
    RotateCw, AlertTriangle, ChevronDown, ChevronUp, Trash2, Printer, Layers, Package
} from "lucide-react";
import { useLang } from "@/lib/LangContext";
import * as XLSX from "xlsx";

interface Product {
    id: string;
    name: string;
    unit: string;
    stock: number;
    productType: "xomashyo" | "polfabrikat" | "mahsulot";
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

export default function OmborKochirishPage() {
    const { t } = useLang();
    const [allProducts, setAllProducts] = useState<Product[]>([]);
    const [productsLoading, setProductsLoading] = useState(true);
    const [transfers, setTransfers] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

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
                productType: x.type === "polfabrikat" ? "polfabrikat" : "xomashyo",
            }));

            const mahsulot: Product[] = menuItems
                .filter((m: any) => m.type === "mahsulot" || !m.type)
                .map((m: any) => ({
                    id: m.id,
                    name: m.name,
                    unit: m.unit || "dona",
                    stock: Number(m.stock) || 0,
                    productType: "mahsulot" as const,
                }));

            setAllProducts([...xomashyo, ...mahsulot]);
        } catch (e) {
            console.error("Mahsulotlar yuklanmadi:", e);
        } finally {
            setProductsLoading(false);
        }
    }, []);

    const fetchTransfers = async () => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/eviko/ombor/kochirish");
            if (res.ok) {
                const data = await res.json();
                setTransfers(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error("Ko'chirishlar yuklanmadi:", e);
        } finally {
            setIsLoading(false);
        }
    };

    const [staffList, setStaffList] = useState<any[]>([]);

    const fetchStaff = async () => {
        try {
            const res = await fetch("/api/eviko/staff");
            if (res.ok) {
                const data = await res.json();
                const list = data.staff || (Array.isArray(data) ? data : []);
                setStaffList(list);
            }
        } catch (e) { console.error(e); }
    };

    useEffect(() => {
        fetchTransfers();
        loadProducts();
        fetchStaff();
    }, [loadProducts]);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formHeader, setFormHeader] = useState({
        fromWarehouse: "Asosiy Ombor",
        toWarehouse: "Oshxona Ombori",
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
        if (formHeader.fromWarehouse === formHeader.toWarehouse) {
            return alert("Chiqaruvchi va qabul qiluvchi ombor bir xil bo'lishi mumkin emas!");
        }

        const validRows = formRows.filter(r => r.productId && Number(r.quantity) > 0);
        if (!validRows.length) return alert("Kamida bitta mahsulot va uning miqdorini kiriting.");

        // Qoldiqdan ko'p kiritilmaganligini tekshirish
        for (const r of validRows) {
            if (r.currentStock > 0 && Number(r.quantity) > r.currentStock) {
                return alert(`"${r.productName}" uchun tanlangan omborda faqat ${r.currentStock} ${r.unit} mavjud!`);
            }
        }

        setIsSaving(true);
        try {
            const res = await fetch("/api/eviko/ombor/kochirish", {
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
                await Promise.all([fetchTransfers(), loadProducts()]);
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
        if (!confirm(`Haqiqatan ham "${docTitle}" ko'chirish hujjatini bekor qilib, tovarlarni chiqaruvchi omborga qaytarmoqchimisiz?`)) return;
        try {
            const res = await fetch("/api/eviko/ombor/kochirish", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ documentId: docId })
            });
            if (res.ok) {
                await Promise.all([fetchTransfers(), loadProducts()]);
            } else {
                const err = await res.json().catch(() => ({}));
                alert(err.error || "O'chirishda xatolik");
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handlePrintNakladnoy = (doc: any) => {
        const items = Array.isArray(doc.items) && doc.items.length > 0 ? doc.items : [doc];
        const dateStr = new Date(doc.date || doc.createdAt).toLocaleString("uz-UZ");
        const docNo = doc.documentId ? doc.documentId.slice(-8).toUpperCase() : doc.id.slice(-8).toUpperCase();

        const rows = items.map((item: any, i: number) => `
            <tr>
                <td style="text-align:center;">${i + 1}</td>
                <td><b>${item.productName}</b></td>
                <td style="text-align:center;"><span style="text-transform:uppercase;font-size:11px;background:#f3f4f6;padding:2px 6px;border-radius:4px;">${item.itemType || "xomashyo"}</span></td>
                <td style="text-align:center;">${item.unit}</td>
                <td style="text-align:right;"><b>${Number(item.quantity).toLocaleString()}</b></td>
            </tr>`).join("");

        const totalQty = items.reduce((s: number, it: any) => s + Number(it.quantity || 0), 0);

        const win = window.open("", "_blank", "width=860,height=650");
        if (!win) return alert("Pop-up oynalarga ruxsat bering");
        win.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Ko'chirish Dalolatnomasi № ${docNo}</title>
                <style>
                    body { font-family: 'Segoe UI', Arial, sans-serif; padding: 28px; color: #1e293b; line-height: 1.4; }
                    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
                    .logo { font-size: 22px; font-weight: 900; letter-spacing: -0.5px; color: #0f172a; }
                    .title { font-size: 18px; font-weight: 800; text-align: center; text-transform: uppercase; margin: 16px 0; color: #0f172a; }
                    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; font-size: 13px; margin-bottom: 20px; background: #f8fafc; padding: 12px 16px; border-radius: 8px; border: 1px solid #e2e8f0; }
                    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
                    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; }
                    th { background: #f1f5f9; font-weight: 700; text-transform: uppercase; font-size: 11px; color: #475569; }
                    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 50px; font-size: 12px; }
                    .sign-line { border-top: 1px solid #334155; margin-top: 36px; padding-top: 6px; text-align: center; font-weight: 600; color: #475569; }
                    @media print { body { padding: 0; } }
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

                <div class="title">OMBORLARARO KO'CHIRISH DALOLATNOMASI № ${docNo}</div>

                <div class="meta-grid">
                    <div><b>Hujjat sanasi:</b> ${dateStr}</div>
                    <div><b>Mas'ul xodim:</b> ${doc.employee || "—"}</div>
                    <div><b>Chiqaruvchi ombor (Qayerdan):</b> ${doc.fromWarehouse}</div>
                    <div><b>Qabul qiluvchi ombor (Qayerga):</b> ${doc.toWarehouse}</div>
                    ${doc.notes ? `<div style="grid-column: span 2;"><b>Izoh:</b> ${doc.notes}</div>` : ""}
                </div>

                <table>
                    <thead>
                        <tr>
                            <th style="width:36px;">№</th>
                            <th>Mahsulot / Xomashyo nomi</th>
                            <th style="width:100px;text-align:center;">Turi</th>
                            <th style="width:80px;text-align:center;">Birlik</th>
                            <th style="width:110px;text-align:right;">Ko'chirilgan Miqdor</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                    </tbody>
                    <tfoot>
                        <tr style="background:#f8fafc;font-weight:bold;">
                            <td colspan="4" style="text-align:right;">JAMI MIQDOR:</td>
                            <td style="text-align:right;color:#0f172a;">${totalQty.toLocaleString()}</td>
                        </tr>
                    </tfoot>
                </table>

                <div class="signatures">
                    <div>
                        <div>Topshirdi (${doc.fromWarehouse} omborchisi):</div>
                        <div class="sign-line">Imzo / F.I.SH</div>
                    </div>
                    <div>
                        <div>Qabul qildi (${doc.toWarehouse} omborchisi):</div>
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
                        "Qabul Qiluvchi Ombor": doc.toWarehouse,
                        "Mahsulot Nomi": item.productName,
                        "Turi": item.itemType || "xomashyo",
                        "Miqdori": item.quantity,
                        "Birligi": item.unit,
                        "Mas'ul": doc.employee,
                        "Izoh": doc.notes || ""
                    });
                });
            });
            const ws = XLSX.utils.json_to_sheet(dataToExport);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Ko'chirishlar");
            XLSX.writeFile(wb, `Omborlararo_Kochirishlar_${new Date().toISOString().slice(0, 10)}.xlsx`);
        } catch (e) {
            console.error("Excel eksport xatosi:", e);
        }
    };

    const filtered = useMemo(() => {
        return transfers.filter(t => {
            const matchHeader =
                t.documentId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.fromWarehouse?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.toWarehouse?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.employee?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.notes?.toLowerCase().includes(searchQuery.toLowerCase());

            const matchItems = Array.isArray(t.items) && t.items.some((it: any) =>
                it.productName?.toLowerCase().includes(searchQuery.toLowerCase())
            );

            return matchHeader || matchItems;
        });
    }, [transfers, searchQuery]);

    const totalItemsCount = useMemo(() => {
        return transfers.reduce((sum, t) => sum + (Array.isArray(t.items) ? t.items.length : 1), 0);
    }, [transfers]);

    return (
        <div className="animate-fade-in relative bg-slate-50 min-h-full flex flex-col">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 px-6 py-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Omborlararo Ko'chirish</h1>
                            <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg border border-blue-200">
                                3-Bosqich: Guruhli Transfer & Pechat
                            </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">Omborlar o'rtasida tovarlarni ichki harakatlantirish va rasmiy ko'chirish dalolatnomalari</p>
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
                            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-500/30 hover:-translate-y-0.5 transition-all"
                        >
                            <Plus size={18} strokeWidth={2.5} /> Yangi Ko'chirish Nakladnoyi
                        </button>
                    </div>
                </div>
            </div>

            {/* Metrics */}
            <div className="px-6 py-4 grid sm:grid-cols-3 gap-4 border-b border-slate-200 bg-white/50">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-slate-500 font-medium mb-1">Jami Ko'chirish Hujjatlari</p>
                        <h3 className="text-xl font-black text-slate-800">
                            {isLoading ? "..." : transfers.length} <span className="text-sm font-semibold text-slate-400">hujjat ({totalItemsCount} ta tovar)</span>
                        </h3>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                        <ArrowRightLeft size={22} />
                    </div>
                </div>

                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-slate-500 font-medium mb-1">Asosiy Yo'nalish</p>
                        <h3 className="text-base font-bold text-slate-800">Asosiy Ombor ➔ Oshxona</h3>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <ArrowRightLeft size={22} />
                    </div>
                </div>

                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-xs text-slate-500 font-medium mb-1">Harakat Turi</p>
                        <h3 className="text-base font-bold text-indigo-600">Ichki Ombor Transferi</h3>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Layers size={22} />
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
                            placeholder="Qidiruv (hujjat raqami, mahsulot, omborlar yoki xodim)..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-blue-200 text-slate-700 transition-all"
                        />
                    </div>
                    <button onClick={fetchTransfers} className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500 shadow-sm">
                        <RotateCw size={17} className={isLoading ? "animate-spin text-blue-500" : ""} />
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
                                    <th className="px-5 py-4 text-center">Yo'nalish</th>
                                    <th className="px-5 py-4">Qabul Qiluvchi Ombor</th>
                                    <th className="px-5 py-4">Tovarlar Soni</th>
                                    <th className="px-5 py-4">Mas'ul Xodim</th>
                                    <th className="px-5 py-4 text-center">Amallar</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={8} className="py-16 text-center">
                                            <div className="flex flex-col items-center gap-3 text-slate-400">
                                                <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin" />
                                                <span className="text-sm font-medium">Yuklanmoqda...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-16 text-center text-slate-400">
                                            Ko'chirish hujjatlari topilmadi.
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
                                                <tr key={docId} className="hover:bg-blue-50/20 transition-colors group">
                                                    <td className="px-5 py-4 text-center">
                                                        <button
                                                            onClick={() => setExpandedDocId(isExpanded ? null : docId)}
                                                            className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all"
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
                                                        <span className="px-2.5 py-1 bg-red-50 text-red-700 rounded-lg text-xs font-bold border border-red-100">
                                                            {doc.fromWarehouse}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-4 text-center">
                                                        <ArrowRightLeft size={16} className="inline text-slate-400" />
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-100">
                                                            {doc.toWarehouse}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <button
                                                            onClick={() => setExpandedDocId(isExpanded ? null : docId)}
                                                            className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition-all"
                                                        >
                                                            <Package size={13} /> {items.length} ta tovar
                                                            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                                        </button>
                                                    </td>
                                                    <td className="px-5 py-4 text-xs font-medium text-slate-600">
                                                        {doc.employee || "—"}
                                                    </td>
                                                    <td className="px-5 py-4 text-center">
                                                        <div className="flex items-center justify-center gap-1.5">
                                                            <button
                                                                onClick={() => handlePrintNakladnoy(doc)}
                                                                className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-bold transition-all shadow-sm"
                                                                title="Ko'chirish dalolatnomasini chop etish"
                                                            >
                                                                <Printer size={14} /> Chop etish
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(docId, `#${docNo}`)}
                                                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                                                title="Ko'chirishni bekor qilish va tovarlarni qaytarish"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>

                                                {/* Expanded Details Drawer */}
                                                {isExpanded && (
                                                    <tr className="bg-slate-50/80 border-b border-blue-100">
                                                        <td colSpan={8} className="px-8 py-4">
                                                            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-inner">
                                                                <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                                                                    <div className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-2">
                                                                        <Layers size={14} className="text-blue-500" />
                                                                        Ko'chirilgan tovarlar ro'yxati ({items.length} ta)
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
                                                                            <th className="py-2 text-right">Ko'chirilgan Miqdor</th>
                                                                            <th className="py-2 text-center">Birlik</th>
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
                                                                                <td className="py-2.5 text-right font-black text-blue-600">
                                                                                    {Number(it.quantity).toFixed(2)}
                                                                                </td>
                                                                                <td className="py-2.5 text-center text-slate-500 font-semibold">
                                                                                    {it.unit}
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

            {/* ── MULTI-ITEM KO'CHIRISH MODAL ─────────────────────────────────── */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Modal Header */}
                        <div className="p-6 border-b border-blue-100 bg-blue-50/60 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30">
                                    <ArrowRightLeft size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-slate-900">Yangi Ko'chirish Nakladnoyi</h2>
                                    <p className="text-xs text-slate-500 font-medium">Bir nechta mahsulotni bitta ombordan ikkinchisiga ko'chirish</p>
                                </div>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-5">
                            {/* Header fields */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Chiqaruvchi Ombor (Qayerdan)</label>
                                    <select
                                        value={formHeader.fromWarehouse}
                                        onChange={(e) => setFormHeader({ ...formHeader, fromWarehouse: e.target.value })}
                                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-300"
                                    >
                                        {WAREHOUSES.map(w => <option key={w} value={w}>{w}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Qabul Qiluvchi Ombor (Qayerga)</label>
                                    <select
                                        value={formHeader.toWarehouse}
                                        onChange={(e) => setFormHeader({ ...formHeader, toWarehouse: e.target.value })}
                                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-300"
                                    >
                                        {WAREHOUSES.map(w => <option key={w} value={w}>{w}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Mas'ul Xodim</label>
                                    {staffList.length > 0 ? (
                                        <select
                                            value={formHeader.employee}
                                            onChange={(e) => setFormHeader({ ...formHeader, employee: e.target.value })}
                                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-300"
                                        >
                                            {staffList.map((s: any) => {
                                                const name = s.name || s.fullName || s.username;
                                                return <option key={s.id || name} value={name}>{name}</option>;
                                            })}
                                        </select>
                                    ) : (
                                        <input
                                            type="text"
                                            value={formHeader.employee}
                                            onChange={(e) => setFormHeader({ ...formHeader, employee: e.target.value })}
                                            placeholder="Mas'ul ism-familiyasi"
                                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-300"
                                        />
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Izoh (ixtiyoriy)</label>
                                    <input
                                        type="text"
                                        value={formHeader.notes}
                                        onChange={(e) => setFormHeader({ ...formHeader, notes: e.target.value })}
                                        placeholder="Ko'chirish sababi yoki qisqa izoh"
                                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-300"
                                    />
                                </div>
                            </div>

                            {/* Dynamic Items Builder */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
                                        <Layers size={16} className="text-blue-500" />
                                        Ko'chirilayotgan Mahsulotlar Ro'yxati ({formRows.length} ta)
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={addRow}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold hover:bg-blue-100 transition-all"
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
                                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:bg-white focus:ring-2 focus:ring-blue-300"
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
                                                                        className="p-2.5 hover:bg-blue-50 cursor-pointer flex items-center justify-between transition-colors"
                                                                    >
                                                                        <div>
                                                                            <span className="text-sm font-bold text-slate-800">{prod.name}</span>
                                                                            <span className="ml-2 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                                                                                {prod.productType}
                                                                            </span>
                                                                        </div>
                                                                        <div className="text-xs font-bold text-blue-600">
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
                                                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-blue-600 outline-none focus:bg-white focus:ring-2 focus:ring-blue-300"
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
                                    Jami: <b>{formRows.filter(r => r.productId).length} ta</b> ko'chiriladigan tovar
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
                                        className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-500/30 hover:opacity-95 disabled:opacity-50 transition-all"
                                    >
                                        {isSaving ? "Ko'chirilmoqda..." : "Transferni Tasdiqlash"}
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
