"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { 
    Plus, Search, Pencil, Trash2, X, CheckCircle, AlertCircle, FileSpreadsheet, 
    ChevronRight, ChevronsUpDown, List, RotateCw, Image as ImageIcon, Layers, Check,
    UtensilsCrossed, Package, Coins, Barcode, Calculator, ChefHat, Printer, Scale,
    ArrowUpDown, Tag, Sparkles, FolderOpen, Power, SlidersHorizontal, Warehouse,
    Soup, Flame, Scissors
} from "lucide-react";
import { useStore, NomenklaturaTaom, RecipeIngredient } from "@/lib/store";
import { formatCurrency } from "@/lib/mockData";
import { useLang } from "@/lib/LangContext";


interface ModifierItem {
    id: string;
    name: string;
}
interface ModifierGroup {
    id: string;
    name: string;
    items: ModifierItem[];
}

export default function TaomlarPage() {
    const { t } = useLang();
    // ── DB-backed state (same source as POS) ────────────────────────────────
    const { addNomenklaturaTaom, updateNomenklaturaTaom, deleteNomenklaturaTaom } = useStore();
    const [dbItems, setDbItems] = useState<any[]>([]);
    const [dbCategories, setDbCategories] = useState<{ id: string; name: string }[]>([]);
    const [dbXomashyo, setDbXomashyo] = useState<{ id: string; name: string; unit: string; price: number; type?: string }[]>([]);
    const [dbLoading, setDbLoading] = useState(true);

    const loadFromDB = async () => {
        try {
            const res = await fetch("/api/eviko/menu");
            const data = await res.json();
            setDbItems(data.items ?? []);
            setDbCategories(data.categories ?? []);
            
            // Fetch both xomashyo and polfabrikat
            const [ingRes, polfRes] = await Promise.all([
                fetch("/api/eviko/xomashyo"),
                fetch("/api/eviko/xomashyo?type=polfabrikat")
            ]);
            const ingData = await ingRes.json();
            const polfData = await polfRes.json();
            const allIngredients = [
                ...(Array.isArray(ingData) ? ingData.map((x: any) => ({ ...x, type: x.type || "xomashyo" })) : []),
                ...(Array.isArray(polfData) ? polfData.map((x: any) => ({ ...x, type: "polfabrikat" })) : [])
            ];
            setDbXomashyo(allIngredients);
        } catch {}
        setDbLoading(false);
    };

    useEffect(() => { loadFromDB(); }, []);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [printersList, setprintersList] = useState<{ id: string; name: string; ipAddress: string; port: number }[]>([]);

    useEffect(() => {
        fetch("/api/eviko/printers")
            .then(r => r.json())
            .then(d => setprintersList(Array.isArray(d) ? d : []))
            .catch(() => {});
    }, []);

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
    const [recipeForm, setRecipeForm] = useState({ 
        ombor: "main", 
        turi: "xomashyo",       // xomashyo | polfabrikat
        ingredientType: "xomashyo",  // actual saved type
        xomashyoId: "", 
        brutto: "", 
        lossPercent: "0", 
        netto: "",
        cookingLossPercent: "0",
        vixod: ""
    });
    const [isNewMenuModalOpen, setIsNewMenuModalOpen] = useState(false);
    const [newMenuName, setNewMenuName] = useState("");
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    type BulkRow = { name: string; categoryId: string; price: string; printer: string; unit: string; type: string; sortOrder: string; image: string | null; warehouse: string };
    const emptyBulkRow = (): BulkRow => ({ name: "", categoryId: "", price: "", printer: "", unit: "dona", type: "taom", sortOrder: "", image: null, warehouse: "" });
    const [bulkRows, setBulkRows] = useState<BulkRow[]>([emptyBulkRow()]);
    const [bulkSaving, setBulkSaving] = useState(false);

    // Modifier state
    const [isModifierModalOpen, setIsModifierModalOpen] = useState(false);
    const [editingModifierGroupIdx, setEditingModifierGroupIdx] = useState<number | null>(null);
    const [modifierGroupForm, setModifierGroupForm] = useState<{ name: string; items: ModifierItem[] }>({
        name: "",
        items: []
    });
    const [modifierItemSearch, setModifierItemSearch] = useState("");

    const [editingItem, setEditingItem] = useState<NomenklaturaTaom | null>(null);
    const [formData, setFormData] = useState<Partial<NomenklaturaTaom> & { modifiers?: ModifierGroup[]; warehouse?: string; isBatchCooked?: boolean; barcode?: string }>({
        name: "", categoryId: "", price: 0, cost: 0,
        type: "taom", sortOrder: "", stock: 0, unit: "", printer: "", printers: "",
        inStock: true, hasBarcode: false, barcode: "", autoCalculate: true, isSetMenu: false, isBatchCooked: false, image: null, recipes: [], modifiers: [],
        warehouse: ""
    });

    // Image compression helper (resizes to max 400x400 JPEG 0.8 quality to prevent DB bloat)
    const compressImage = (file: File): Promise<string> => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (e) => {
                const img = new Image();
                img.src = e.target?.result as string;
                img.onload = () => {
                    const maxDim = 400;
                    let width = img.width;
                    let height = img.height;
                    if (width > maxDim || height > maxDim) {
                        if (width > height) {
                            height = Math.round((height * maxDim) / width);
                            width = maxDim;
                        } else {
                            width = Math.round((width * maxDim) / height);
                            height = maxDim;
                        }
                    }
                    const canvas = document.createElement("canvas");
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext("2d");
                    if (ctx) {
                        ctx.drawImage(img, 0, 0, width, height);
                        resolve(canvas.toDataURL("image/jpeg", 0.8));
                    } else {
                        resolve(e.target?.result as string);
                    }
                };
                img.onerror = () => resolve(e.target?.result as string);
            };
            reader.onerror = () => resolve("");
        });
    };

    // Filter — over DB items (search by name OR barcode)
    const filteredTaomlar = useMemo(() => dbItems.filter(t => {
        const q = searchQuery.toLowerCase().trim();
        const matchesSearch = !q || t.name.toLowerCase().includes(q) || (t.barcode && String(t.barcode).toLowerCase().includes(q));
        const matchesCat = selectedCategory ? (dbCategories.find(c => c.id === selectedCategory)?.name === dbCategories.find(c => c.id === t.categoryId)?.name) : true;
        return matchesSearch && matchesCat;
    }), [dbItems, dbCategories, searchQuery, selectedCategory]);

    // Auto-calculate cost based on Brutto (warehouse consumption)
    const updateCalculatedCost = (recipes: RecipeIngredient[], shouldCalc: boolean) => {
        if (!shouldCalc) return;
        const newCost = recipes.reduce((sum, r) => {
            const xItem = dbXomashyo.find(x => x.id === r.xomashyoId);
            const rawQty = r.brutto ?? r.amount ?? 0;
            return sum + ((xItem?.price || 0) * rawQty);
        }, 0);
        setFormData(prev => ({ ...prev, cost: Math.round(newCost) }));
    };

    // Culinary math helpers: Bidirectional Brutto / Chiqit % / Netto
    const handleBruttoChange = (valStr: string) => {
        const bruttoNum = parseFloat(valStr);
        const loss = parseFloat(recipeForm.lossPercent) || 0;
        const computedNetto = (!isNaN(bruttoNum) && bruttoNum >= 0)
            ? (bruttoNum * (1 - loss / 100)).toFixed(3).replace(/\.?0+$/, '')
            : "";
        setRecipeForm(prev => ({
            ...prev,
            brutto: valStr,
            netto: computedNetto
        }));
    };

    const handleLossPercentChange = (valStr: string) => {
        const lossNum = parseFloat(valStr) || 0;
        const bruttoNum = parseFloat(recipeForm.brutto);
        const computedNetto = (!isNaN(bruttoNum) && bruttoNum >= 0)
            ? (bruttoNum * (1 - lossNum / 100)).toFixed(3).replace(/\.?0+$/, '')
            : "";
        setRecipeForm(prev => ({
            ...prev,
            lossPercent: valStr,
            netto: computedNetto
        }));
    };

    const handleNettoChange = (valStr: string) => {
        const nettoNum = parseFloat(valStr);
        const loss = parseFloat(recipeForm.lossPercent) || 0;
        const computedBrutto = (!isNaN(nettoNum) && nettoNum >= 0 && loss < 100)
            ? (nettoNum / (1 - loss / 100)).toFixed(3).replace(/\.?0+$/, '')
            : "";
        setRecipeForm(prev => ({
            ...prev,
            netto: valStr,
            brutto: computedBrutto
        }));
    };

    const handleOpenModal = (item?: NomenklaturaTaom) => {
        if (item) {
            const hasBc = Boolean(item.hasBarcode || (item as any).barcode);
            const bcStr = (item as any).barcode || "";
            setEditingItem(item);
            setFormData({
                name: item.name, categoryId: item.categoryId, price: item.price, cost: item.cost,
                type: item.type || "taom", sortOrder: item.sortOrder || "", stock: item.stock || 0,
                unit: item.unit || "", printer: (item as any).printerIp || item.printer || "", printers: item.printers || "",
                inStock: item.inStock ?? true,
                hasBarcode: hasBc,
                barcode: bcStr,
                autoCalculate: item.autoCalculate ?? true, isSetMenu: item.isSetMenu ?? false,
                isBatchCooked: item.isBatchCooked ?? ((item as any).sku === "batch_cooked"),
                image: item.image || null,
                recipes: item.recipes || [],
                modifiers: (item as any).modifiers || [],
                warehouse: (item as any).warehouse || "",
                ...({ printerIp: (item as any).printerIp || item.printer || "" } as any)
            });
        } else {
            setEditingItem(null);
            setFormData({
                name: "", categoryId: "", price: 0, cost: 0,
                type: "taom", sortOrder: "", stock: 0, unit: "", printer: "", printers: "",
                inStock: true, hasBarcode: false, barcode: "", autoCalculate: true, isSetMenu: false,
                isBatchCooked: false, image: null,
                recipes: [], modifiers: [],
                warehouse: ""
            });
        }
        setIsModalOpen(true);
    };

    // Modifier helpers
    const openModifierModal = (idx?: number) => {
        if (idx !== undefined) {
            const g = (formData.modifiers || [])[idx];
            setModifierGroupForm({ name: g.name, items: [...g.items] });
            setEditingModifierGroupIdx(idx);
        } else {
            setModifierGroupForm({ name: "", items: [] });
            setEditingModifierGroupIdx(null);
        }
        setModifierItemSearch("");
        setIsModifierModalOpen(true);
    };

    const saveModifierGroup = () => {
        if (!modifierGroupForm.name.trim()) return;
        const current: ModifierGroup[] = [...(formData.modifiers || [])];
        if (editingModifierGroupIdx !== null) {
            current[editingModifierGroupIdx] = { id: current[editingModifierGroupIdx].id, name: modifierGroupForm.name, items: modifierGroupForm.items };
        } else {
            current.push({ id: `mg_${Date.now()}`, name: modifierGroupForm.name, items: modifierGroupForm.items });
        }
        setFormData({ ...formData, modifiers: current });
        setIsModifierModalOpen(false);
    };

    const removeModifierGroup = (idx: number) => {
        const current = [...(formData.modifiers || [])];
        current.splice(idx, 1);
        setFormData({ ...formData, modifiers: current });
    };

    const toggleModifierItem = (item: ModifierItem) => {
        const exists = modifierGroupForm.items.some(i => i.id === item.id);
        if (exists) {
            setModifierGroupForm({ ...modifierGroupForm, items: modifierGroupForm.items.filter(i => i.id !== item.id) });
        } else {
            setModifierGroupForm({ ...modifierGroupForm, items: [...modifierGroupForm.items, item] });
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        const categoryName = dbCategories.find(k => k.id === formData.categoryId)?.name || "Umumiy";

        const taomData: NomenklaturaTaom = {
            id: editingItem ? editingItem.id : `T${Date.now()}`,
            name: formData.name || "",
            categoryId: formData.categoryId || "",
            price: formData.price || 0,
            cost: formData.cost || 0,
            type: formData.type as "taom" | "mahsulot",
            sortOrder: formData.sortOrder,
            stock: formData.stock,
            unit: formData.unit,
            printer: formData.printer,
            printers: formData.printers,
            inStock: formData.inStock ?? true,
            hasBarcode: formData.hasBarcode,
            autoCalculate: formData.autoCalculate,
            isSetMenu: formData.isSetMenu,
            isBatchCooked: formData.isBatchCooked ?? false,
            image: formData.image,
            recipes: formData.recipes || []
        };

        // 1. Persist to DB first so we can catch active order validation errors
        try {
            const res = await fetch("/api/eviko/menu", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: editingItem?.id || undefined,
                    name: taomData.name,
                    category: categoryName,
                    sellingPrice: taomData.price,
                    costPrice: taomData.cost,
                    type: taomData.type || "taom",
                    warehouse: (formData as any).warehouse || null,
                    stock: taomData.stock || 0,
                    unit: taomData.unit || "dona",
                    image: taomData.image || null,
                    printerIp: (formData as any).printerIp || formData.printer || null,
                    isSetMenu: taomData.isSetMenu || false,
                    isBatchCooked: formData.isBatchCooked ?? false,
                    inStock: formData.inStock ?? true,
                    hasBarcode: formData.hasBarcode ?? false,
                    barcode: (formData.hasBarcode && formData.barcode) ? formData.barcode.trim() : null,
                    autoCalculate: formData.autoCalculate ?? true,
                    modifiers: formData.modifiers || [],
                    recipes: formData.recipes || []
                }),
            });
            if (!res.ok) {
                const data = await res.json();
                alert(data.error || "Saqlashda xatolik yuz berdi");
                return;
            }
        } catch (err) {
            console.error("Menu API fetch error:", err);
            alert("Tizim bilan ulanishda xatolik");
            return;
        }

        // 2. Save to local Zustand state ONLY IF DB SAVED SUCCESSFULLY
        if (editingItem) {
            updateNomenklaturaTaom(editingItem.id, taomData);
        } else {
            addNomenklaturaTaom(taomData);
        }

        // 🔄 Reload admin list from DB so it matches POS
        await loadFromDB();

        setIsModalOpen(false);
    };

    const handleToggleStatus = async (item: any) => {
        const newStatus = !item.inStock;
        try {
            const res = await fetch("/api/eviko/menu", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: item.id,
                    name: item.name,
                    category: item.category || "",
                    sellingPrice: item.sellingPrice ?? item.price ?? 0,
                    costPrice: item.costPrice ?? item.cost ?? 0,
                    type: item.type || "taom",
                    warehouse: item.warehouse || null,
                    stock: item.stock || 0,
                    unit: item.unit || "dona",
                    image: item.image || null,
                    printerIp: item.printerIp || item.printer || null,
                    isSetMenu: item.isSetMenu || false,
                    inStock: newStatus,
                    hasBarcode: item.hasBarcode ?? false,
                    barcode: item.barcode || null,
                    autoCalculate: item.autoCalculate ?? true,
                    modifiers: item.modifiers || []
                }),
            });
            if (!res.ok) {
                const data = await res.json();
                alert(data.error || "Xatolik yuz berdi");
                return;
            }
            await loadFromDB();
        } catch (err) {
            alert("Tizim bilan ulanishda xatolik");
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Haqiqatan ham bu taomni o'chirmoqchimisiz?")) return;
        // Find in DB items first, fallback to id as name
        const taom = dbItems.find((t: any) => t.id === id);
        if (taom) {
            try {
                const res = await fetch("/api/eviko/menu", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: taom.id, name: taom.name }),
                });
                if (!res.ok) {
                    const data = await res.json();
                    alert(data.error || "O'chirishda xatolik yuz berdi");
                    return; // Halt execution if active order blocks deletion
                }
            } catch (err) {
                alert("Tizim bilan ulanishda xatolik");
                return;
            }
        }
        deleteNomenklaturaTaom(id);
        // Reload from DB to sync admin list
        await loadFromDB();
    };

    const handleBulkSave = async () => {
        const validRows = bulkRows.filter(r => r.name.trim());
        if (validRows.length === 0) { alert("Kamida 1 ta taom nomi kiriting!"); return; }
        setBulkSaving(true);
        let count = 0;
        for (const row of validRows) {
            const catName = dbCategories.find(c => c.id === row.categoryId)?.name || "Umumiy";
            await fetch("/api/eviko/menu", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: row.name.trim(),
                    category: catName,
                    sellingPrice: Number(row.price) || 0,
                    costPrice: 0,
                    type: row.type,
                    unit: row.unit || "dona",
                    printerIp: row.printer || null,
                    image: row.image || null,
                    sortOrder: row.sortOrder || "",
                    warehouse: row.type === "mahsulot" ? (row.warehouse || null) : null,
                    inStock: true,
                    autoCalculate: true,
                    hasBarcode: false,
                })
            });
            count++;
        }
        setBulkSaving(false);
        setIsBulkModalOpen(false);
        setBulkRows([emptyBulkRow()]);
        await loadFromDB();
        alert(`${count} ta taom muvaffaqiyatli qo'shildi!`);
    };

    return (
        <div className="animate-fade-in relative bg-white border border-slate-200">
            {/* Header Top */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 border-b border-slate-100 gap-4">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <div className="w-2.5 h-7 bg-blue-500 rounded text-transparent">|</div>
                        <h1 className="text-xl sm:text-[22px] font-bold text-slate-900">{t('nav.nom_dishes')}</h1>
                    </div>
                    <button className="flex items-center gap-2 px-3 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm hover:bg-slate-200 transition font-bold border border-slate-300 shadow-sm">
                        <Trash2 size={16} /> Arxivga o'ting
                    </button>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                    <button
                        onClick={() => { setBulkRows([emptyBulkRow()]); setIsBulkModalOpen(true); }}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 text-white rounded-lg text-sm hover:bg-emerald-600 transition font-bold shadow-md w-full sm:w-auto"
                    >
                        <Plus size={16} /> Ko'plikda qo'shish
                    </button>
                    <button onClick={() => handleOpenModal()} className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition font-bold shadow-md w-full sm:w-auto">
                        {t('common.add')} <Plus size={18} />
                    </button>
                </div>
            </div>

            {/* Filter */}
            <div className="px-6 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1">
                    <div className="w-full sm:flex-1 sm:max-w-[300px]">
                        <input
                            type="text"
                            placeholder={t('common.search')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 placeholder:text-slate-400 font-medium transition-all"
                        />
                    </div>
                    <div className="flex-1 max-w-[300px] relative text-slate-600 font-bold">
                        <select className="w-full px-4 py-2 border border-slate-200 rounded text-sm outline-none focus:border-blue-500 text-slate-700 appearance-none bg-white font-bold placeholder:text-slate-400">
                            <option value="">Oshpazni tanlang</option>
                        </select>
                        <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90" size={16} />
                    </div>
                    <div className="flex-1 max-w-[300px] relative text-slate-600 font-bold">
                        <select 
                            value={selectedCategory} 
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className="w-full px-4 py-2 border border-slate-200 rounded text-sm outline-none focus:border-blue-500 text-slate-800 appearance-none bg-white font-bold"
                        >
                            <option value="">Kategoriya</option>
                            {dbCategories.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                        </select>
                        <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90" size={16} />
                    </div>
                </div>
                <div className="flex items-center gap-3 w-full lg:w-auto">
                    <button onClick={() => { setSearchQuery(""); setSelectedCategory(""); }} className="w-full lg:w-auto px-6 py-2.5 border border-red-200 text-red-500 rounded-lg text-sm hover:bg-red-50 hover:border-red-300 transition font-bold shadow-sm">
                        {t('common.filter') + ' ' + t('common.delete') || 'Tozalash'}
                    </button>
                </div>
            </div>

            {/* Content area */}
            <div className="p-2 overflow-x-auto">
                <table className="w-full text-sm text-left border-separate border-spacing-y-2">
                    <thead className="bg-slate-50 text-slate-500 font-bold text-xs uppercase tracking-wider">
                        <tr>
                            <th className="px-3 py-3 rounded-l-xl font-bold text-center">№</th>
                            <th className="px-3 py-3 font-bold">Rasm</th>
                            <th className="px-3 py-3 font-bold">{t('common.name')}</th>
                            <th className="px-3 py-3 font-bold">Turi</th>
                            <th className="px-3 py-3 font-bold text-center">Birlik</th>
                            <th className="px-3 py-3 font-bold text-right">Tannarx</th>
                            <th className="px-3 py-3 font-bold text-right">Narx</th>
                            <th className="px-3 py-3 font-bold">Menyu</th>
                            <th className="px-3 py-3 font-bold">Printer</th>
                            <th className="px-3 py-3 font-bold">Retseptlar</th>
                            <th className="px-3 py-3 font-bold text-center">Qoldiq</th>
                            <th className="px-3 py-3 text-center font-bold">
                                Avto
                            </th>
                            <th className="px-3 py-3 font-bold text-center">{t('common.status')}</th>
                            <th className="px-3 py-3 rounded-r-xl font-bold"></th>
                        </tr>
                    </thead>
                    <tbody className="text-slate-700">
                        {dbLoading ? (
                            <tr><td colSpan={14} className="text-center py-12 text-slate-400">
                                <div className="flex items-center justify-center gap-2"><RotateCw size={16} className="animate-spin" /> {t('common.loading')}</div>
                            </td></tr>
                        ) : filteredTaomlar.map((item: any) => {
                            const category = dbCategories.find(c => c.id === item.categoryId);
                            return (
                                <tr key={item.id} className="bg-white hover:bg-slate-50 border border-slate-100 shadow-sm transition text-slate-800 font-medium rounded-xl group">
                                    <td className="px-3 py-2.5 rounded-l-xl">
                                        <input type="text" value={item.sortOrder || "1"} readOnly className="w-8 h-8 px-1 bg-slate-50 border border-slate-200 rounded-lg text-center text-xs outline-none text-slate-700 font-bold" />
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <div className="w-10 h-10 bg-slate-100 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 relative overflow-hidden">
                                            {item.image ? (
                                                <img src={item.image} alt="dish" className="w-full h-full object-contain p-0.5" />
                                            ) : (
                                                <ImageIcon size={18} />
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5 font-bold text-sm max-w-[170px]">
                                        <div className="truncate">{item.name}</div>
                                        {item.barcode && (
                                            <div className="mt-0.5">
                                                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                                                    📟 {item.barcode}
                                                </span>
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-3 py-2.5 text-slate-500">{item.type === "mahsulot" ? "Mahsulot" : "Taomlar"}</td>
                                    <td className="px-3 py-2.5 text-center font-semibold text-slate-500">{item.unit || "np"}</td>
                                    <td className="px-3 py-2.5 text-right text-slate-500">{formatCurrency(item.cost).replace("so'm", "UZS")}</td>
                                    <td className="px-3 py-2.5 text-right font-black text-emerald-600">{formatCurrency(item.price).replace("so'm", "UZS")}</td>
                                    <td className="px-3 py-2.5 text-slate-600 font-semibold">{category?.name || ""}</td>
                                    <td className="px-3 py-2.5 leading-snug font-bold">
                                        {(() => {
                                            const ip = (item as any).printerIp || item.printer;
                                            if (!ip) return <span className="text-slate-300">-</span>;
                                            const found = printersList.find(p => p.ipAddress === ip);
                                            return <span className="px-2 py-1 bg-blue-50 text-blue-600 rounded-md text-[11px]">{found ? found.name : ip}</span>;
                                        })()}
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <div className="flex items-center gap-1.5 font-bold whitespace-nowrap text-slate-600">
                                            <div className="p-1 bg-slate-100 rounded-md">
                                                <List size={14} className="text-slate-500" />
                                            </div>
                                            Retsept ({item.recipes?.length || 0} ta)
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <div className="flex items-center bg-blue-50 border border-blue-200 rounded-lg text-blue-600 overflow-hidden w-16 h-8">
                                            <input type="text" value={item.stock || "-"} readOnly className="w-10 bg-transparent px-2 text-center text-xs outline-none font-black flex-1" />
                                            <button className="pr-2 bg-transparent hover:opacity-80"><RotateCw size={13} /></button>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5 text-center">
                                        <div className={`w-5 h-5 rounded-full mx-auto shadow-inner ${item.autoCalculate ? "bg-emerald-500" : "bg-slate-300"}`} />
                                    </td>
                                    <td className="px-3 py-2.5 text-center">
                                        {item.inStock ? (
                                            <span onClick={() => handleToggleStatus(item)} className="cursor-pointer select-none bg-emerald-50 border border-emerald-200 text-emerald-600 px-2.5 py-1 rounded-md text-[11px] font-bold w-max mx-auto hover:bg-emerald-100 transition-colors">#faol</span>
                                        ) : (
                                            <span onClick={() => handleToggleStatus(item)} className="cursor-pointer select-none bg-slate-50 border border-slate-200 text-slate-500 px-2.5 py-1 rounded-md text-[11px] font-bold w-max mx-auto hover:bg-slate-100 transition-colors">#nofaol</span>
                                        )}
                                    </td>
                                    <td className="px-3 py-2.5 rounded-r-xl space-x-2 text-right opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => handleOpenModal(item)} className="p-2 border border-blue-200 text-blue-600 hover:bg-blue-50 bg-white rounded-lg transition shadow-sm"><Pencil size={14} /></button>
                                        <button onClick={() => handleDelete(item.id)} className="p-2 border border-red-200 text-red-600 hover:bg-red-50 bg-white rounded-lg transition shadow-sm"><Trash2 size={14} /></button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {filteredTaomlar.length === 0 && (
                    <div className="text-center py-10 text-slate-500">{t('common.noData')}</div>
                )}
            </div>

            {/* Single Screen Modal: Add / Edit Dish (Premium SaaS UI) */}
            {isModalOpen && createPortal(
                <div className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-xs flex flex-col justify-center items-center p-2 sm:p-4 md:p-6 animate-fade-in">
                    <div className="bg-slate-50/95 w-full max-w-6xl max-h-[94vh] rounded-3xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden">
                        {/* Modal Header */}
                        <div className="bg-white px-6 py-3.5 border-b border-slate-200/80 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
                                    <UtensilsCrossed size={20} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-base font-black text-slate-900 tracking-tight">
                                            {editingItem ? t('common.edit') + ' ' + t('nav.nom_dishes') : t('common.add') + ' ' + t('nav.nom_dishes')}
                                        </h2>
                                        <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border ${formData.type === "taom" ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"}`}>
                                            {formData.type === "taom" ? "🍲 Taom" : "📦 Mahsulot"}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 font-medium">Barcha parametrlar va retseptlar bitta ekranda</p>
                                </div>
                            </div>
                            <button 
                                type="button" 
                                onClick={() => setIsModalOpen(false)} 
                                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition border border-slate-200/60"
                            >
                                <X size={18} strokeWidth={2.5} />
                            </button>
                        </div>

                        {/* Modal Body: Balanced 2-column Layout */}
                        <form onSubmit={handleSave} className="flex-1 flex flex-col justify-between overflow-hidden">
                            <div className="flex-1 overflow-y-auto p-4 md:p-5">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">

                                    {/* Left Column: Asosiy Ma'lumotlar & Narxlar (7 cols) */}
                                    <div className="lg:col-span-7 flex flex-col justify-between">
                                        <div className="bg-white rounded-2xl p-4.5 border border-slate-200/90 shadow-xs space-y-4">
                                            
                                            {/* Photo + Core Inputs */}
                                            <div className="flex flex-col sm:flex-row gap-4">
                                                {/* Image upload box - 3x4 format */}
                                                <div className="shrink-0 flex flex-col">
                                                    <label className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                                                        <ImageIcon size={13} className="text-blue-600" /> Rasm (3x4)
                                                    </label>
                                                    <div
                                                        className={`relative w-32 h-44 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden group shadow-2xs
                                                            ${formData.image ? "border-blue-400 bg-blue-50" : "border-slate-300 bg-gradient-to-b from-slate-50 to-slate-100/70 hover:border-blue-500 hover:from-blue-50/40 hover:to-indigo-50/40"}`}
                                                        onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("border-blue-500", "bg-blue-100"); }}
                                                        onDragLeave={(e) => { e.currentTarget.classList.remove("border-blue-500", "bg-blue-100"); }}
                                                        onDrop={(e) => {
                                                            e.preventDefault();
                                                            e.currentTarget.classList.remove("border-blue-500", "bg-blue-100");
                                                            
                                                            const file = e.dataTransfer.files?.[0];
                                                            if (file && file.type.startsWith("image/")) {
                                                                compressImage(file).then(compressed => {
                                                                    if (compressed) setFormData(prev => ({ ...prev, image: compressed }));
                                                                });
                                                                return;
                                                            }
                                                            
                                                            const html = e.dataTransfer.getData("text/html");
                                                            if (html) {
                                                                const srcMatch = html.match(/src=["'](.*?)["']/);
                                                                if (srcMatch && srcMatch[1]) {
                                                                    setFormData({ ...formData, image: srcMatch[1] });
                                                                    return;
                                                                }
                                                            }
                                                            
                                                            const uri = e.dataTransfer.getData("text/uri-list");
                                                            if (uri && (uri.startsWith("http") || uri.startsWith("data:image/"))) {
                                                                setFormData({ ...formData, image: uri });
                                                                return;
                                                            }
                                                            
                                                            const text = e.dataTransfer.getData("text/plain");
                                                            if (text && (text.startsWith("http") || text.startsWith("data:image/"))) {
                                                                setFormData({ ...formData, image: text });
                                                            }
                                                        }}
                                                        onClick={() => fileInputRef.current?.click()}
                                                    >
                                                        {formData.image ? (
                                                            <>
                                                                <img src={formData.image} alt="taom rasmi" className="absolute inset-0 w-full h-full object-cover" />
                                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex flex-col items-center justify-center gap-1.5 backdrop-blur-2xs">
                                                                    <div className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-slate-800">
                                                                        <ImageIcon size={15} />
                                                                    </div>
                                                                    <span className="text-white text-[11px] font-bold">O'zgartirish</span>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => { e.stopPropagation(); setFormData({ ...formData, image: null }); }}
                                                                    className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center shadow-md z-10 transition"
                                                                >
                                                                    <X size={11} strokeWidth={2.5} />
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <div className="flex flex-col items-center gap-2 pointer-events-none text-slate-400 px-2 text-center">
                                                                <div className="w-10 h-10 rounded-xl bg-white shadow-xs border border-slate-200/80 flex items-center justify-center text-blue-600 group-hover:scale-105 transition">
                                                                    <ImageIcon size={20} />
                                                                </div>
                                                                <div>
                                                                    <p className="text-xs font-bold text-slate-700">Rasm yuklash</p>
                                                                    <p className="text-[10px] text-slate-400 mt-0.5">3:4 nisbatda</p>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <input
                                                        ref={fileInputRef}
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={(e) => {
                                                            const file = e.target.files?.[0];
                                                            if (file) {
                                                                compressImage(file).then(compressed => {
                                                                    if (compressed) setFormData(prev => ({ ...prev, image: compressed }));
                                                                });
                                                            }
                                                        }}
                                                    />
                                                </div>

                                                {/* Core Inputs */}
                                                <div className="flex-1 space-y-3">
                                                    
                                                    {/* Row 1: Turi & Sotish Narxi (& Qo'lda Tannarx) */}
                                                    <div className={`grid ${!formData.autoCalculate ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2"} gap-3`}>
                                                        <div>
                                                            <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                                                                <Tag size={13} className="text-blue-600" /> Turi
                                                            </label>
                                                            <div className="flex p-1 bg-slate-100 border border-slate-200/90 rounded-xl h-[38px] items-center">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setFormData({ ...formData, type: "taom" })}
                                                                    className={`flex-1 h-full flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all ${formData.type === "taom" ? "bg-white text-blue-700 shadow-xs border border-slate-200" : "text-slate-500 hover:text-slate-800"}`}
                                                                >
                                                                    <UtensilsCrossed size={12} /> Taom
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setFormData({ ...formData, type: "mahsulot" })}
                                                                    className={`flex-1 h-full flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all ${formData.type === "mahsulot" ? "bg-white text-emerald-700 shadow-xs border border-slate-200" : "text-slate-500 hover:text-slate-800"}`}
                                                                >
                                                                    <Package size={12} /> Mahsulot
                                                                </button>
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                                                                <Coins size={13} className="text-amber-500" /> Sotish narxi <span className="text-red-500">*</span>
                                                            </label>
                                                            <div className="relative">
                                                                <input
                                                                    type="number"
                                                                    placeholder="0"
                                                                    value={formData.price || ""}
                                                                    onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                                                                    required
                                                                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-3 pr-12 h-[38px] text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/10 transition"
                                                                />
                                                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 select-none">so'm</span>
                                                            </div>
                                                        </div>

                                                        {!formData.autoCalculate && (
                                                            <div>
                                                                <label className="block text-xs font-bold text-amber-700 mb-1 flex items-center gap-1.5">
                                                                    <Calculator size={13} className="text-amber-600" /> Tannarx (qo'lda)
                                                                </label>
                                                                <div className="relative">
                                                                    <input
                                                                        type="number"
                                                                        placeholder="0"
                                                                        value={formData.cost !== undefined ? formData.cost : ""}
                                                                        onChange={e => setFormData({ ...formData, cost: Number(e.target.value) })}
                                                                        className="w-full bg-amber-50/60 border border-amber-300 rounded-xl pl-3 pr-12 h-[38px] text-xs font-bold text-amber-900 outline-none focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition"
                                                                    />
                                                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-amber-600/70 select-none">so'm</span>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Row 2: Nomi */}
                                                    <div>
                                                        <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                                                            <UtensilsCrossed size={13} className="text-blue-600" /> Nomi <span className="text-red-500">*</span>
                                                        </label>
                                                        <input
                                                            type="text"
                                                            placeholder="Masalan: Osh, Palov, Choy, Coca Cola..."
                                                            value={formData.name}
                                                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                                                            required
                                                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 h-[38px] text-xs font-bold text-slate-900 outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/10 transition"
                                                        />
                                                    </div>

                                                    {/* Row 3: Menyu & Saralashtirish */}
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div>
                                                            <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                                                                <FolderOpen size={13} className="text-indigo-500" /> Menyu (Kategoriya)
                                                            </label>
                                                            <select
                                                                value={formData.categoryId}
                                                                onChange={e => {
                                                                    if (e.target.value === "ADD_NEW") {
                                                                        setIsNewMenuModalOpen(true);
                                                                    } else {
                                                                        setFormData({ ...formData, categoryId: e.target.value });
                                                                    }
                                                                }}
                                                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 h-[38px] text-xs outline-none focus:bg-white focus:border-blue-600 font-bold text-slate-800 transition"
                                                            >
                                                                <option value="">Menyuni tanlang</option>
                                                                {dbCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                                                                <option value="ADD_NEW" className="font-bold text-blue-600 bg-blue-50">+ Yangi menyu</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                                                                <ArrowUpDown size={13} className="text-slate-500" /> Saralashtirish
                                                            </label>
                                                            <input
                                                                type="text"
                                                                placeholder="Tartib raqami"
                                                                value={formData.sortOrder || ""}
                                                                onChange={e => setFormData({ ...formData, sortOrder: e.target.value })}
                                                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 h-[38px] text-xs outline-none focus:bg-white focus:border-blue-600 font-bold text-slate-800 transition"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Secondary Parameters */}
                                            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-3">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                                                        <Scale size={13} className="text-slate-500" /> O'lchov birligi
                                                    </label>
                                                    <select
                                                        value={formData.unit || ""}
                                                        onChange={e => setFormData({ ...formData, unit: e.target.value })}
                                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 h-[38px] text-xs outline-none focus:bg-white focus:border-blue-600 font-bold text-slate-800 transition"
                                                    >
                                                        <option value="">Tanlang</option>
                                                        <option value="dona">Dona</option>
                                                        <option value="kg">Kg</option>
                                                        <option value="litr">Litr</option>
                                                        <option value="porsiya">Porsiya</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                                                        <Printer size={13} className="text-orange-500" /> Oshxona printeri
                                                    </label>
                                                    <select
                                                        value={(formData as any).printerIp || formData.printer || ""}
                                                        onChange={e => setFormData({ ...formData, printer: e.target.value, ...({ printerIp: e.target.value } as any) })}
                                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 h-[38px] text-xs outline-none focus:bg-white focus:border-orange-500 font-bold text-slate-800 transition"
                                                    >
                                                        <option value="">Tanlanmagan</option>
                                                        {printersList.map(p => (
                                                            <option key={p.id} value={`${p.ipAddress}`}>{p.name} ({p.ipAddress}:{p.port})</option>
                                                        ))}
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                                                        <List size={13} className="text-slate-500" /> Printer guruhi
                                                    </label>
                                                    <select
                                                        value={formData.printers || ""}
                                                        onChange={e => setFormData({ ...formData, printers: e.target.value })}
                                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 h-[38px] text-xs outline-none focus:bg-white focus:border-blue-600 font-bold text-slate-800 transition"
                                                    >
                                                        <option value="">Tanlang</option>
                                                        <option value="all">Barchasi</option>
                                                    </select>
                                                </div>

                                                {/* Ombor & Qoldiq if Mahsulot */}
                                                {formData.type === "mahsulot" && (
                                                    <>
                                                        <div className="col-span-2">
                                                            <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                                                                <Warehouse size={13} className="text-blue-600" /> Sarflanish ombori
                                                            </label>
                                                            <div className="flex gap-2">
                                                                <select
                                                                    value={(formData as any).warehouse || ""}
                                                                    onChange={e => setFormData({ ...formData, warehouse: e.target.value } as any)}
                                                                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 h-[38px] text-xs outline-none focus:bg-white focus:border-blue-600 font-bold text-slate-800 transition"
                                                                >
                                                                    <option value="">Ombor tanlanmagan</option>
                                                                    <option value="Asosiy Ombor">Asosiy Ombor (Glavniy)</option>
                                                                    <option value="Zaxira Ombor">Zaxira Ombor</option>
                                                                    <option value="Bufet Ombor">Bufet Ombor</option>
                                                                </select>
                                                                {!(formData as any).warehouse && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setFormData({ ...formData, warehouse: "Asosiy Ombor" } as any)}
                                                                        className="px-3 h-[38px] bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition shadow-xs shrink-0"
                                                                    >
                                                                        Glavniy
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-bold text-slate-600 mb-1">Qoldiq miqdori</label>
                                                            <input
                                                                type="number"
                                                                placeholder="0"
                                                                value={formData.stock || ""}
                                                                onChange={e => setFormData({ ...formData, stock: Number(e.target.value) })}
                                                                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 h-[38px] text-xs outline-none focus:bg-white focus:border-blue-600 font-bold text-slate-900 transition"
                                                            />
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Column: Sozlamalar, Retseptlar & Modifikatorlar (5 cols) */}
                                    <div className="lg:col-span-5 flex flex-col justify-between gap-3">
                                        
                                        {/* Sozlamalar 2x2 interactive cards */}
                                        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs">
                                            <div className="flex items-center gap-2 mb-3 text-xs font-bold text-slate-500 uppercase tracking-wider">
                                                <SlidersHorizontal size={13} className="text-slate-400" />
                                                <span>Holat va Sozlamalar</span>
                                            </div>
                                            
                                            <div className="grid grid-cols-2 gap-2">
                                                {/* 1. Holat */}
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData(prev => ({ ...prev, inStock: !prev.inStock }))}
                                                    className={`p-2 rounded-xl border transition-all flex items-center justify-between text-left ${formData.inStock ? 'border-emerald-300 bg-emerald-50/50 ring-1 ring-emerald-500/20' : 'border-slate-200/90 bg-slate-50/60 hover:bg-slate-100/70'}`}
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${formData.inStock ? 'bg-emerald-500 text-white shadow-xs' : 'bg-slate-200 text-slate-500'}`}>
                                                            <Power size={12} strokeWidth={2.5} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-[11px] font-bold text-slate-800 leading-tight">Holat</p>
                                                            <p className="text-[9px] text-slate-400 font-medium truncate">{formData.inStock ? "Faol sotuvda" : "Nofaol"}</p>
                                                        </div>
                                                    </div>
                                                    <div className={`w-8 h-4.5 rounded-full transition-colors relative shrink-0 ml-1.5 ${formData.inStock ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                                                        <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform shadow-xs absolute top-0.5 left-0.5 ${formData.inStock ? 'translate-x-3.5' : 'translate-x-0'}`} />
                                                    </div>
                                                </button>

                                                {/* 2. Shtrix-kod */}
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData(prev => ({ ...prev, hasBarcode: !prev.hasBarcode }))}
                                                    className={`p-2 rounded-xl border transition-all flex items-center justify-between text-left ${formData.hasBarcode ? 'border-blue-300 bg-blue-50/50 ring-1 ring-blue-500/20' : 'border-slate-200/90 bg-slate-50/60 hover:bg-slate-100/70'}`}
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${formData.hasBarcode ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-200 text-slate-500'}`}>
                                                            <Barcode size={12} strokeWidth={2.5} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-[11px] font-bold text-slate-800 leading-tight">Shtrix-kod</p>
                                                            <p className="text-[9px] text-slate-400 font-medium truncate">{formData.hasBarcode ? "Mavjud" : "Yo'q"}</p>
                                                        </div>
                                                    </div>
                                                    <div className={`w-8 h-4.5 rounded-full transition-colors relative shrink-0 ml-1.5 ${formData.hasBarcode ? 'bg-blue-600' : 'bg-slate-300'}`}>
                                                        <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform shadow-xs absolute top-0.5 left-0.5 ${formData.hasBarcode ? 'translate-x-3.5' : 'translate-x-0'}`} />
                                                    </div>
                                                </button>

                                                {/* 3. Avto tannarx */}
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData(prev => { 
                                                        const newVal = !prev.autoCalculate; 
                                                        updateCalculatedCost(prev.recipes || [], newVal); 
                                                        return { ...prev, autoCalculate: newVal }; 
                                                    })}
                                                    className={`p-2 rounded-xl border transition-all flex items-center justify-between text-left ${formData.autoCalculate ? 'border-amber-300 bg-amber-50/50 ring-1 ring-amber-500/20' : 'border-slate-200/90 bg-slate-50/60 hover:bg-slate-100/70'}`}
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${formData.autoCalculate ? 'bg-amber-500 text-white shadow-xs' : 'bg-slate-200 text-slate-500'}`}>
                                                            <Calculator size={12} strokeWidth={2.5} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-[11px] font-bold text-slate-800 leading-tight">Tannarx</p>
                                                            <p className="text-[9px] text-slate-400 font-medium truncate">{formData.autoCalculate ? "Avto hisob" : "Qo'lda"}</p>
                                                        </div>
                                                    </div>
                                                    <div className={`w-8 h-4.5 rounded-full transition-colors relative shrink-0 ml-1.5 ${formData.autoCalculate ? 'bg-amber-500' : 'bg-slate-300'}`}>
                                                        <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform shadow-xs absolute top-0.5 left-0.5 ${formData.autoCalculate ? 'translate-x-3.5' : 'translate-x-0'}`} />
                                                    </div>
                                                </button>

                                                {/* 4. Set-menyu */}
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData(prev => ({ ...prev, isSetMenu: !prev.isSetMenu }))}
                                                    className={`p-2 rounded-xl border transition-all flex items-center justify-between text-left ${formData.isSetMenu ? 'border-purple-300 bg-purple-50/50 ring-1 ring-purple-500/20' : 'border-slate-200/90 bg-slate-50/60 hover:bg-slate-100/70'}`}
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${formData.isSetMenu ? 'bg-purple-600 text-white shadow-xs' : 'bg-slate-200 text-slate-500'}`}>
                                                            <Layers size={12} strokeWidth={2.5} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-[11px] font-bold text-slate-800 leading-tight">Set-menyu</p>
                                                            <p className="text-[9px] text-slate-400 font-medium truncate">{formData.isSetMenu ? "Kombo faol" : "Oddiy"}</p>
                                                        </div>
                                                    </div>
                                                    <div className={`w-8 h-4.5 rounded-full transition-colors relative shrink-0 ml-1.5 ${formData.isSetMenu ? 'bg-purple-600' : 'bg-slate-300'}`}>
                                                        <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform shadow-xs absolute top-0.5 left-0.5 ${formData.isSetMenu ? 'translate-x-3.5' : 'translate-x-0'}`} />
                                                    </div>
                                                </button>

                                                {/* 5. Qozonli taom (Partiyali pishirish) */}
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData(prev => ({ ...prev, isBatchCooked: !prev.isBatchCooked }))}
                                                    className={`col-span-2 p-2 rounded-xl border transition-all flex items-center justify-between text-left ${formData.isBatchCooked ? 'border-orange-300 bg-orange-50/70 ring-1 ring-orange-500/25' : 'border-slate-200/90 bg-slate-50/60 hover:bg-slate-100/70'}`}
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${formData.isBatchCooked ? 'bg-gradient-to-tr from-amber-600 to-orange-500 text-white shadow-xs' : 'bg-slate-200 text-slate-500'}`}>
                                                            <Soup size={13} strokeWidth={2.5} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5">
                                                                <p className="text-[11px] font-bold text-slate-800 leading-tight">Qozonli taom (Partiya)</p>
                                                                {formData.isBatchCooked && (
                                                                    <span className="text-[8px] font-black uppercase tracking-wider bg-orange-100 text-orange-700 px-1 py-0.2 rounded">Qozon</span>
                                                                )}
                                                            </div>
                                                            <p className="text-[9px] text-slate-400 font-medium truncate">
                                                                {formData.isBatchCooked ? "Pishirish akty orqali ombordan yechiladi, qoldiq qozonda hisoblanadi" : "Kassadan har bir chek sotilganda ombordan yechiladi"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className={`w-8 h-4.5 rounded-full transition-colors relative shrink-0 ml-1.5 ${formData.isBatchCooked ? 'bg-orange-500' : 'bg-slate-300'}`}>
                                                        <div className={`w-3.5 h-3.5 rounded-full bg-white transition-transform shadow-xs absolute top-0.5 left-0.5 ${formData.isBatchCooked ? 'translate-x-3.5' : 'translate-x-0'}`} />
                                                    </div>
                                                </button>

                                                {/* Barcode input field if hasBarcode is true */}
                                                {formData.hasBarcode && (
                                                    <div className="col-span-2 mt-1 p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 animate-fade-in">
                                                        <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
                                                            <span className="flex items-center gap-1.5 text-blue-700">
                                                                <Barcode size={13} className="text-blue-600" /> Shtrix-kod raqami
                                                            </span>
                                                            <span className="text-[9px] text-slate-400 font-normal">Skaner orqali yoki qo'lda</span>
                                                        </label>
                                                        <div className="relative">
                                                            <input
                                                                type="text"
                                                                placeholder="Shtrix-kodni skanerlang yoki yozing..."
                                                                value={formData.barcode || ""}
                                                                onChange={e => setFormData({ ...formData, barcode: e.target.value })}
                                                                className="w-full bg-white border border-blue-300 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/20"
                                                                autoFocus
                                                            />
                                                            {formData.barcode && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setFormData({ ...formData, barcode: "" })}
                                                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                                                                >
                                                                    ✕
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Retseptlar (Tarkibi) */}
                                        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex-1 flex flex-col justify-between">
                                            <div>
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200/60">
                                                            <ChefHat size={14} />
                                                        </div>
                                                        <div>
                                                            <span className="text-xs font-bold text-slate-800">Retsept (Kalkulyatsiya)</span>
                                                            <span className="text-[10px] text-slate-400 block -mt-0.5">Xomashyolar, Brutto/Netto va tannarx</span>
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setIsRecipeModalOpen(true)}
                                                        className="text-xs text-blue-600 hover:text-white hover:bg-blue-600 border border-blue-300/80 font-bold flex items-center gap-1 px-2.5 py-1 rounded-lg transition shadow-2xs"
                                                    >
                                                        <Plus size={13} strokeWidth={2.5} /> Masalliq qo'shish
                                                    </button>
                                                </div>

                                                {formData.recipes && formData.recipes.length > 0 ? (
                                                    <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-2 max-h-36 overflow-y-auto space-y-1.5">
                                                        {formData.recipes.map((r, idx) => {
                                                            const found = dbXomashyo.find(x => x.id === r.xomashyoId);
                                                            const brutto = r.brutto ?? r.amount ?? 0;
                                                            const loss = r.lossPercent ?? 0;
                                                            const netto = r.netto ?? (loss > 0 ? (brutto * (1 - loss / 100)) : brutto);
                                                            const ingCost = r.cost ?? (Math.round(brutto * (found?.price || 0)));
                                                            return (
                                                                <div key={idx} className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/80 shadow-2xs hover:border-blue-300 transition">
                                                                    <div className="flex items-center gap-2 min-w-0 mr-2">
                                                                        <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${ (r as any).ingredientType === 'polfabrikat' ? 'bg-orange-500' : 'bg-blue-500' }`}></div>
                                                                        <div className="min-w-0">
                                                                            <div className="flex items-center gap-1.5">
                                                                                <span className="font-bold text-slate-800 text-[11px] truncate block">{found?.name || 'Topilmadi'}</span>
                                                                                {(r as any).ingredientType === 'polfabrikat' && (
                                                                                    <span className="text-[8px] font-black bg-orange-100 text-orange-700 px-1 py-0.5 rounded shrink-0">POLF</span>
                                                                                )}
                                                                            </div>
                                                                            <div className="flex items-center gap-2 text-[10px] text-slate-400">
                                                                                <span>Brutto: <b className="text-slate-700 font-semibold">{brutto} {found?.unit}</b></span>
                                                                                {loss > 0 && <span className="text-amber-600 font-bold bg-amber-50 px-1 rounded">-{loss}% chiqit</span>}
                                                                                <span>Netto: <b className="text-emerald-700 font-semibold">{Number(netto).toFixed(3).replace(/\.?0+$/, '')} {found?.unit}</b></span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex items-center gap-2 shrink-0">
                                                                        <span className="text-slate-800 font-extrabold text-[11px] bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded">
                                                                            {ingCost.toLocaleString("uz-UZ")} so'm
                                                                        </span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                const newRecipes = [...(formData.recipes || [])];
                                                                                newRecipes.splice(idx, 1);
                                                                                setFormData({ ...formData, recipes: newRecipes });
                                                                                updateCalculatedCost(newRecipes, formData.autoCalculate ?? true);
                                                                            }}
                                                                            className="text-red-400 hover:text-red-600 p-1 hover:bg-red-50 rounded-lg transition"
                                                                            title="O'chirish"
                                                                        >
                                                                            <Trash2 size={12} />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                ) : (
                                                    <div
                                                        onClick={() => setIsRecipeModalOpen(true)}
                                                        className="text-center py-3.5 px-4 bg-slate-50/60 hover:bg-blue-50/30 rounded-xl border border-dashed border-slate-200 hover:border-blue-300 transition cursor-pointer group"
                                                    >
                                                        <ChefHat size={22} className="mx-auto text-slate-300 group-hover:text-blue-500 transition mb-1" />
                                                        <p className="text-xs font-bold text-slate-600 group-hover:text-blue-600 transition">Hali retsept qo'shilmagan</p>
                                                        <p className="text-[10px] text-slate-400">Tannarxni hisoblash va ombor nazorati uchun xomashyo biriktiring</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Modifikatorlar - only for Set-menu */}
                                        {formData.isSetMenu && (
                                            <div className="bg-purple-50/60 rounded-2xl p-3.5 border border-purple-200 shadow-xs">
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
                                                        <Layers size={14} className="text-purple-600" />
                                                        Modifikatorlar guruhi
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => openModifierModal()}
                                                        className="text-[11px] text-purple-700 hover:text-white hover:bg-purple-600 border border-purple-300 font-bold flex items-center gap-1 px-2.5 py-0.5 rounded-lg transition shadow-2xs"
                                                    >
                                                        <Plus size={12} strokeWidth={2.5} /> Guruh qo'shish
                                                    </button>
                                                </div>
                                                {formData.modifiers && formData.modifiers.length > 0 ? (
                                                    <div className="space-y-1.5 max-h-28 overflow-y-auto">
                                                        {formData.modifiers.map((group, idx) => (
                                                            <div key={group.id} className="bg-white border border-purple-200/80 rounded-xl p-2.5 text-xs shadow-2xs">
                                                                <div className="flex items-center justify-between mb-1.5">
                                                                    <span className="font-bold text-purple-900 flex items-center gap-1.5">
                                                                        <div className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                                                                        {group.name}
                                                                    </span>
                                                                    <div className="flex items-center gap-1">
                                                                        <button type="button" onClick={() => openModifierModal(idx)} className="p-1 text-purple-600 hover:bg-purple-50 rounded-md transition">
                                                                            <Pencil size={11} />
                                                                        </button>
                                                                        <button type="button" onClick={() => removeModifierGroup(idx)} className="p-1 text-red-500 hover:bg-red-50 rounded-md transition">
                                                                            <Trash2 size={11} />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                                <div className="flex flex-wrap gap-1">
                                                                    {group.items.map(item => (
                                                                        <span key={item.id} className="px-2 py-0.5 bg-purple-50 border border-purple-200 rounded-md text-[10px] font-semibold text-purple-800">
                                                                            {item.name}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div
                                                        className="text-[11px] text-purple-600 italic text-center py-2 bg-white/80 rounded-xl border border-purple-200 border-dashed cursor-pointer hover:bg-purple-100/40 transition font-medium"
                                                        onClick={() => openModifierModal()}
                                                    >
                                                        + Guruh qo'shish uchun bosing
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Modal Sticky Footer (Financial Overview & Actions) */}
                            <div className="bg-white px-6 py-3 border-t border-slate-200/80 flex items-center justify-between shrink-0 shadow-lg shadow-slate-900/5">
                                {/* Left: Financial indicators */}
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs">
                                        <span className="text-slate-500 font-medium">Tannarx:</span>
                                        {!formData.autoCalculate ? (
                                            <div className="flex items-center gap-1">
                                                <input
                                                    type="number"
                                                    value={formData.cost !== undefined ? formData.cost : ""}
                                                    onChange={e => setFormData({ ...formData, cost: Number(e.target.value) })}
                                                    placeholder="0"
                                                    className="w-20 bg-white border border-amber-300 rounded px-1.5 py-0.5 text-xs font-black text-amber-900 outline-none focus:ring-1 focus:ring-amber-500"
                                                />
                                                <span className="text-[10px] text-amber-700 font-bold bg-amber-100 px-1 py-0.2 rounded">Qo'lda</span>
                                            </div>
                                        ) : (
                                            <span className="font-extrabold text-slate-900">
                                                {formData.cost ? formData.cost.toLocaleString("uz-UZ") : "0"} so'm
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50/80 border border-blue-200 text-xs">
                                        <span className="text-blue-600 font-medium">Sotish:</span>
                                        <span className="font-extrabold text-blue-700">
                                            {formData.price ? formData.price.toLocaleString("uz-UZ") : "0"} so'm
                                        </span>
                                    </div>

                                    {/* Profit margin pill */}
                                    {formData.price && formData.price > 0 && formData.cost !== undefined ? (
                                        <div className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
                                            (formData.price - (formData.cost || 0)) >= 0 
                                                ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                                                : "bg-red-50 text-red-700 border-red-200"
                                        }`}>
                                            <Sparkles size={12} />
                                            <span>Foyda: {(((formData.price - (formData.cost || 0)) / formData.price) * 100).toFixed(0)}%</span>
                                        </div>
                                    ) : null}
                                </div>

                                {/* Right: Action buttons */}
                                <div className="flex items-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-bold transition border border-slate-200"
                                    >
                                        Bekor qilish
                                    </button>
                                    <button
                                        type="submit"
                                        className="px-6 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-blue-500/25 hover:shadow-lg transition flex items-center gap-1.5"
                                    >
                                        <Check size={15} strokeWidth={2.5} />
                                        <span>{editingItem ? t('common.edit') : t('common.add')}</span>
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* Sub Modal: Modifikator Guruhi qo'shish */}
            {isModifierModalOpen && createPortal(
                <div className="fixed inset-0 z-[130] flex items-start justify-center pt-[10vh] bg-black/40 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col border border-purple-200">
                        {/* Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-purple-50 shrink-0">
                            <div className="flex items-center gap-2">
                                <Layers size={18} className="text-purple-500" />
                                <h3 className="text-base font-black text-slate-900">
                                    {editingModifierGroupIdx !== null ? "Modifikatorni tahrirlash" : "Yangi modifikator guruhi"}
                                </h3>
                            </div>
                            <button onClick={() => setIsModifierModalOpen(false)} className="w-8 h-8 flex items-center justify-center bg-white text-slate-600 hover:bg-slate-100 rounded-full transition border border-slate-200">
                                <X size={16} strokeWidth={2.5} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 overflow-y-auto flex-1">
                            {/* Group name */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">Guruh nomi <span className="text-red-500">*</span></label>
                                <input
                                    type="text"
                                    placeholder="Masalan: Ichimlik tanlang"
                                    value={modifierGroupForm.name}
                                    onChange={e => setModifierGroupForm({ ...modifierGroupForm, name: e.target.value })}
                                    className="w-full border border-slate-300 focus:border-purple-500 rounded-xl px-4 py-2.5 text-sm outline-none font-medium placeholder:text-slate-300 transition"
                                />
                            </div>

                            {/* Selected items chips */}
                            {modifierGroupForm.items.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {modifierGroupForm.items.map(item => (
                                        <span key={item.id} className="flex items-center gap-1.5 px-2 py-1 bg-purple-100 border border-purple-300 rounded-full text-xs font-semibold text-purple-800">
                                            {item.name}
                                            <button type="button" onClick={() => toggleModifierItem(item)} className="text-purple-500 hover:text-red-500 transition">
                                                <X size={11} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}

                            {/* Search + list of dbItems */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">Mahsulotlarni tanlang</label>
                                <input
                                    type="text"
                                    placeholder="Qidiruv..."
                                    value={modifierItemSearch}
                                    onChange={e => setModifierItemSearch(e.target.value)}
                                    className="w-full border border-slate-200 focus:border-purple-400 rounded-lg px-2 py-2 text-sm outline-none mb-2 placeholder:text-slate-300 transition"
                                />
                                <div className="max-h-52 overflow-y-auto space-y-1 border border-slate-200 rounded-xl p-2 bg-slate-50">
                                    {dbItems
                                        .filter(it => it.name.toLowerCase().includes(modifierItemSearch.toLowerCase()))
                                        .map((it: any) => {
                                            const selected = modifierGroupForm.items.some(i => i.id === it.id);
                                            return (
                                                <button
                                                    key={it.id}
                                                    type="button"
                                                    onClick={() => toggleModifierItem({ id: it.id, name: it.name })}
                                                    className={`w-full flex items-center justify-between px-2 py-2 rounded-lg text-sm font-medium transition ${
                                                        selected
                                                            ? "bg-purple-100 text-purple-900 border border-purple-300"
                                                            : "bg-white text-slate-700 border border-slate-200 hover:border-purple-300 hover:bg-purple-50"
                                                    }`}
                                                >
                                                    <span>{it.name}</span>
                                                    {selected && <Check size={14} className="text-purple-600" />}
                                                </button>
                                            );
                                        })
                                    }
                                    {dbItems.filter(it => it.name.toLowerCase().includes(modifierItemSearch.toLowerCase())).length === 0 && (
                                        <p className="text-center text-xs text-slate-400 py-4">Mahsulot topilmadi</p>
                                    )}
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center justify-end gap-3 pt-2">
                                <button type="button" onClick={() => setIsModifierModalOpen(false)} className="px-5 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100 transition">Bekor qilish</button>
                                <button
                                    type="button"
                                    onClick={saveModifierGroup}
                                    disabled={!modifierGroupForm.name.trim() || modifierGroupForm.items.length === 0}
                                    className="px-6 py-2 bg-purple-600 text-white rounded-lg text-sm font-bold hover:bg-purple-700 transition disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                                >
                                    Saqlash
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Sub Modal: Kulinar Tex-karta va Retsept Qo'shish */}
            {isRecipeModalOpen && createPortal(
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col border border-slate-200 overflow-hidden">
                        {/* Header Box */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/40">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
                                    <ChefHat size={20} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-base font-extrabold text-slate-900">Kulinar Tex-Karta</h3>
                                        <span className="text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                                            Brutto / Netto
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                                        Taom: <b className="text-slate-800">{formData.name || "Nomsiz taom"}</b>
                                    </p>
                                </div>
                            </div>
                            <button onClick={() => setIsRecipeModalOpen(false)} className="w-8 h-8 flex items-center justify-center bg-white text-slate-600 hover:bg-slate-100 rounded-full transition border border-slate-200">
                                <X size={16} strokeWidth={2.5} />
                            </button>
                        </div>

                        {/* Form Content */}
                        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                            {/* Row 1: Ingredient Type Toggle + Ingredient selector */}
                            <div className="space-y-3">
                                {/* Type Toggle */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">Masalliq turi</label>
                                    <div className="flex bg-slate-100 p-0.5 rounded-xl text-xs font-bold w-full">
                                        <button
                                            type="button"
                                            onClick={() => setRecipeForm(prev => ({ ...prev, ingredientType: "xomashyo", turi: "xomashyo", xomashyoId: "" }))}
                                            className={`flex-1 py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
                                                recipeForm.ingredientType === "xomashyo"
                                                    ? "bg-white text-blue-700 shadow-sm border border-blue-200"
                                                    : "text-slate-500 hover:text-slate-700"
                                            }`}
                                        >
                                            <span>🥕</span> Xomashyo (Xom mahsulot)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setRecipeForm(prev => ({ ...prev, ingredientType: "polfabrikat", turi: "polfabrikat", xomashyoId: "" }))}
                                            className={`flex-1 py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
                                                recipeForm.ingredientType === "polfabrikat"
                                                    ? "bg-white text-orange-700 shadow-sm border border-orange-200"
                                                    : "text-slate-500 hover:text-slate-700"
                                            }`}
                                        >
                                            <span>🍲</span> Polfabrikat (Tayyorlangan)
                                        </button>
                                    </div>
                                    {recipeForm.ingredientType === "polfabrikat" && (
                                        <p className="text-[10px] text-orange-600 font-semibold mt-1 bg-orange-50 px-2 py-1 rounded-lg border border-orange-100">
                                            ⚡ Polfabrikat tanlanganda, ishlab chiqarish aktida polfabrikat ombori ayiriladi va porsiya soni avtomatik hisoblanadi
                                        </p>
                                    )}
                                </div>

                                {/* Ingredient Selector */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                            {recipeForm.ingredientType === "polfabrikat" ? "Polfabrikat" : "Xomashyo"}{" "}
                                            <span className="text-red-500">*</span>
                                        </label>
                                        <select
                                            value={recipeForm.xomashyoId}
                                            onChange={e => {
                                                const newId = e.target.value;
                                                setRecipeForm(prev => {
                                                    const bNum = parseFloat(prev.brutto);
                                                    const lNum = parseFloat(prev.lossPercent) || 0;
                                                    const nNum = (!isNaN(bNum) && bNum >= 0) ? (bNum * (1 - lNum / 100)).toFixed(3).replace(/\.?0+$/, '') : "";
                                                    return { ...prev, xomashyoId: newId, netto: nNum };
                                                });
                                            }}
                                            className={`w-full bg-slate-50 border rounded-xl px-3.5 py-2.5 text-xs outline-none font-bold text-slate-900 transition shadow-xs ${
                                                recipeForm.ingredientType === "polfabrikat"
                                                    ? "border-orange-300 focus:bg-white focus:border-orange-500"
                                                    : "border-slate-300 focus:bg-white focus:border-blue-600"
                                            }`}
                                        >
                                            <option value="">{recipeForm.ingredientType === "polfabrikat" ? "Polfabrikatni" : "Xomashyoni"} tanlang...</option>
                                            {dbXomashyo
                                                .filter(x => {
                                                    if (recipeForm.ingredientType === "polfabrikat") return x.type === "polfabrikat";
                                                    return x.type !== "polfabrikat";
                                                })
                                                .map(x => (
                                                    <option key={x.id} value={x.id}>
                                                        {x.name} ({x.price ? x.price.toLocaleString("uz-UZ") : 0} so'm / {x.unit})
                                                    </option>
                                                ))
                                            }
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Ombor</label>
                                        <select
                                            value={recipeForm.ombor}
                                            onChange={e => setRecipeForm({ ...recipeForm, ombor: e.target.value })}
                                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-xs outline-none focus:bg-white focus:border-blue-600 font-medium text-slate-700 transition shadow-xs"
                                        >
                                            <option value="main">Asosiy Ombor</option>
                                            <option value="zaxira">Zaxira Ombor</option>
                                            <option value="kuxnya">Oshxona Ombori</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Row 2: 3-Tier Culinary Engine (Brutto -> Chiqit % -> Netto) */}
                            <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-4">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                                        <Scale size={14} className="text-blue-600" />
                                        Og'irlik va Tozalash Me'yorlari (Tex-karta)
                                    </span>
                                    <span className="text-[10px] text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                                        Avto-kalkulyatsiya
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {/* 1. Brutto */}
                                    <div className="bg-white p-3 rounded-xl border border-blue-200 shadow-2xs">
                                        <div className="flex items-center justify-between mb-1">
                                            <label className="text-[11px] font-extrabold text-blue-900">
                                                1. Brutto (Xom) <span className="text-red-500">*</span>
                                            </label>
                                            <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded">
                                                Ombor sarfi
                                            </span>
                                        </div>
                                        <div className="flex items-center mt-1.5">
                                            <input
                                                type="number"
                                                step="any"
                                                placeholder="0.000"
                                                value={recipeForm.brutto}
                                                onChange={e => handleBruttoChange(e.target.value)}
                                                className="w-full text-sm font-extrabold text-slate-900 outline-none placeholder:text-slate-300"
                                            />
                                            <span className="text-xs font-bold text-slate-400 shrink-0 ml-1">
                                                {recipeForm.xomashyoId ? (dbXomashyo.find(x => x.id === recipeForm.xomashyoId)?.unit || 'kg') : 'kg'}
                                            </span>
                                        </div>
                                        <p className="text-[9px] text-slate-400 mt-1">Ombordan yechiladigan xom vazn</p>
                                    </div>

                                    {/* 2. Chiqit % */}
                                    <div className="bg-white p-3 rounded-xl border border-amber-200 shadow-2xs">
                                        <div className="flex items-center justify-between mb-1">
                                            <label className="text-[11px] font-extrabold text-amber-900">
                                                2. Chiqit / Yo'qotish
                                            </label>
                                            <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.2 rounded">
                                                Sovuq ishlov
                                            </span>
                                        </div>
                                        <div className="flex items-center mt-1.5">
                                            <input
                                                type="number"
                                                step="any"
                                                placeholder="0"
                                                value={recipeForm.lossPercent}
                                                onChange={e => handleLossPercentChange(e.target.value)}
                                                className="w-full text-sm font-extrabold text-amber-900 outline-none placeholder:text-slate-300"
                                            />
                                            <span className="text-xs font-extrabold text-amber-600 shrink-0 ml-1">%</span>
                                        </div>
                                        {/* Quick preset chips */}
                                        <div className="flex flex-wrap gap-1 mt-1.5">
                                            {[0, 10, 15, 20, 25].map(pct => (
                                                <button
                                                    key={pct}
                                                    type="button"
                                                    onClick={() => handleLossPercentChange(String(pct))}
                                                    className={`text-[9px] px-1.5 py-0.5 rounded font-bold transition ${
                                                        recipeForm.lossPercent === String(pct)
                                                            ? 'bg-amber-500 text-white'
                                                            : 'bg-slate-100 text-slate-600 hover:bg-amber-100'
                                                    }`}
                                                >
                                                    {pct}%
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* 3. Netto */}
                                    <div className="bg-white p-3 rounded-xl border border-emerald-200 shadow-2xs">
                                        <div className="flex items-center justify-between mb-1">
                                            <label className="text-[11px] font-extrabold text-emerald-900">
                                                3. Netto (Sof)
                                            </label>
                                            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                                                Taomdagi vazn
                                            </span>
                                        </div>
                                        <div className="flex items-center mt-1.5">
                                            <input
                                                type="number"
                                                step="any"
                                                placeholder="0.000"
                                                value={recipeForm.netto}
                                                onChange={e => handleNettoChange(e.target.value)}
                                                className="w-full text-sm font-extrabold text-emerald-800 outline-none placeholder:text-slate-300"
                                            />
                                            <span className="text-xs font-bold text-emerald-600 shrink-0 ml-1">
                                                {recipeForm.xomashyoId ? (dbXomashyo.find(x => x.id === recipeForm.xomashyoId)?.unit || 'kg') : 'kg'}
                                            </span>
                                        </div>
                                        <p className="text-[9px] text-slate-400 mt-1">Tozalangan sof mahsulot</p>
                                    </div>
                                </div>
                            </div>

                            {/* Row 3: Live Executive Calculation Card */}
                            {recipeForm.xomashyoId && (
                                (() => {
                                    const selX = dbXomashyo.find(x => x.id === recipeForm.xomashyoId);
                                    const b = parseFloat(recipeForm.brutto) || 0;
                                    const l = parseFloat(recipeForm.lossPercent) || 0;
                                    const n = parseFloat(recipeForm.netto) || (b * (1 - l / 100));
                                    const cost = Math.round(b * (selX?.price || 0));
                                    const waste = (b - n) > 0 ? (b - n) : 0;
                                    return (
                                        <div className="bg-gradient-to-r from-blue-50/70 via-indigo-50/50 to-slate-50 border border-blue-200/70 rounded-2xl p-3.5">
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                                                <div className="bg-white/80 p-2 rounded-xl border border-blue-100">
                                                    <span className="text-[10px] text-slate-500 font-semibold block">Ombor chiqimi (Brutto)</span>
                                                    <span className="text-xs font-black text-blue-700">
                                                        {b} {selX?.unit}
                                                    </span>
                                                </div>
                                                <div className="bg-white/80 p-2 rounded-xl border border-amber-100">
                                                    <span className="text-[10px] text-slate-500 font-semibold block">Chiqit (Yo'qotish)</span>
                                                    <span className="text-xs font-black text-amber-700">
                                                        {waste.toFixed(3).replace(/\.?0+$/, '')} {selX?.unit} ({l}%)
                                                    </span>
                                                </div>
                                                <div className="bg-white/80 p-2 rounded-xl border border-emerald-100">
                                                    <span className="text-[10px] text-slate-500 font-semibold block">Sof vazn (Netto)</span>
                                                    <span className="text-xs font-black text-emerald-700">
                                                        {Number(n).toFixed(3).replace(/\.?0+$/, '')} {selX?.unit}
                                                    </span>
                                                </div>
                                                <div className="bg-white/80 p-2 rounded-xl border border-indigo-100">
                                                    <span className="text-[10px] text-slate-500 font-semibold block">Masalliq tannarxi</span>
                                                    <span className="text-xs font-black text-indigo-700">
                                                        {cost.toLocaleString("uz-UZ")} so'm
                                                    </span>
                                                </div>
                                            </div>
                                            <p className="text-[10px] text-slate-500 text-center mt-2.5">
                                                💡 <b>Kulinar qoida:</b> Tannarx <b>Brutto ({b} {selX?.unit}) × Narx ({selX?.price?.toLocaleString("uz-UZ")} so'm)</b> bo'yicha hisoblanadi, chunki restoran to'liq xom mahsulotni sotib oladi.
                                            </p>
                                        </div>
                                    );
                                })()
                            )}
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-end gap-3 px-6 py-3.5 border-t border-slate-100 bg-slate-50 shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsRecipeModalOpen(false)}
                                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200/70 rounded-xl transition"
                            >
                                Bekor qilish
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!recipeForm.xomashyoId || (!recipeForm.brutto && !recipeForm.netto)) {
                                        alert("Iltimos, xomashyo va miqdorini (Brutto yoki Netto) kiriting!");
                                        return;
                                    }
                                    const bruttoVal = parseFloat(recipeForm.brutto) || parseFloat(recipeForm.netto) || 0;
                                    const lossVal = parseFloat(recipeForm.lossPercent) || 0;
                                    const nettoVal = parseFloat(recipeForm.netto) || (bruttoVal * (1 - lossVal / 100));
                                    const selX = dbXomashyo.find(x => x.id === recipeForm.xomashyoId);
                                    const ingCost = Math.round(bruttoVal * (selX?.price || 0));

                                    const newIngredient: RecipeIngredient = {
                                        xomashyoId: recipeForm.xomashyoId,
                                        amount: bruttoVal,
                                        brutto: bruttoVal,
                                        lossPercent: lossVal,
                                        netto: Number(nettoVal.toFixed(3)),
                                        cost: ingCost,
                                        ingredientType: recipeForm.ingredientType || "xomashyo"  // polfabrikat | xomashyo
                                    } as any;

                                    const current = formData.recipes || [];
                                    const existingIdx = current.findIndex(r => r.xomashyoId === recipeForm.xomashyoId);
                                    let newRecipes: RecipeIngredient[];
                                    if (existingIdx >= 0) {
                                        newRecipes = [...current];
                                        newRecipes[existingIdx] = newIngredient;
                                    } else {
                                        newRecipes = [...current, newIngredient];
                                    }

                                    setFormData({ ...formData, recipes: newRecipes });
                                    updateCalculatedCost(newRecipes, formData.autoCalculate ?? true);
                                    setRecipeForm({
                                        ombor: "main",
                                        turi: "xomashyo",
                                        ingredientType: "xomashyo",
                                        xomashyoId: "",
                                        brutto: "",
                                        lossPercent: "0",
                                        netto: "",
                                        cookingLossPercent: "0",
                                        vixod: "",
                                    });
                                    setIsRecipeModalOpen(false);
                                }}
                                className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-black shadow-md shadow-blue-500/25 hover:shadow-lg transition flex items-center gap-1.5"
                            >
                                <Check size={14} strokeWidth={2.5} />
                                <span>Retseptga kiritish</span>
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Sub Modal: Yangi menyu qo'shish */}
            {isNewMenuModalOpen && createPortal(
                <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in px-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm flex flex-col border border-slate-200">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 shrink-0">
                            <h3 className="text-base font-black text-slate-900">Yangi menyu qo'shish</h3>
                            <button onClick={() => setIsNewMenuModalOpen(false)} className="w-8 h-8 flex items-center justify-center bg-white text-slate-600 hover:bg-slate-100 rounded-full transition border border-slate-200">
                                <X size={16} strokeWidth={2.5} />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-2">Menyu nomi</label>
                                <input
                                    type="text"
                                    placeholder="Masalan: Milliy taomlar"
                                    value={newMenuName}
                                    onChange={e => setNewMenuName(e.target.value)}
                                    autoFocus
                                    className="w-full border border-slate-300 focus:border-blue-500 rounded-xl px-4 py-3 text-sm outline-none font-bold placeholder:text-slate-300 transition"
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-2">
                                <button type="button" onClick={() => setIsNewMenuModalOpen(false)} className="px-4 py-2.5 rounded-xl text-slate-700 hover:bg-slate-100 text-sm font-bold transition">
                                    Bekor qilish
                                </button>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        const trimmed = newMenuName.trim();
                                        if (!trimmed) return;
                                        try {
                                            const res = await fetch("/api/eviko/categories", {
                                                method: "POST",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify({ name: trimmed, type: "taom" })
                                            });
                                            const resData = await res.json();
                                            const newId = resData.id || ("cat_" + Date.now());
                                            const newCat = { id: newId, name: trimmed };
                                            setDbCategories(prev => {
                                                const exists = prev.some(c => c.id === newId || c.name.toLowerCase() === trimmed.toLowerCase());
                                                if (exists) return prev;
                                                return [...prev, newCat];
                                            });
                                            setFormData(prev => ({ ...prev, categoryId: newId }));
                                            setNewMenuName("");
                                            setIsNewMenuModalOpen(false);
                                        } catch (err) {
                                            console.error("Yangi menyu qo'shishda xato:", err);
                                            const fallbackId = "cat_" + Date.now();
                                            setDbCategories(prev => [...prev, { id: fallbackId, name: trimmed }]);
                                            setFormData(prev => ({ ...prev, categoryId: fallbackId }));
                                            setNewMenuName("");
                                            setIsNewMenuModalOpen(false);
                                        }
                                    }}
                                    className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition shadow-sm"
                                >
                                    Qo'shish
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Bulk Add Modal */}
            {isBulkModalOpen && createPortal(
                <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl flex flex-col border border-slate-200 max-h-[90vh]">
                        {/* Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 shrink-0 rounded-t-2xl">
                            <div className="flex items-center gap-3">
                                <div className="w-2 h-7 bg-emerald-500 rounded"></div>
                                <div>
                                    <h3 className="text-base font-black text-slate-900">Ko'plikda taom qo'shish</h3>
                                    <p className="text-xs text-slate-500 font-medium mt-0.5">Har bir qatorga taom ma'lumotlarini kiriting, tayyor bo'lgach "Saqlash" tugmasini bosing</p>
                                </div>
                            </div>
                            <button onClick={() => setIsBulkModalOpen(false)} className="w-8 h-8 flex items-center justify-center bg-white text-slate-600 hover:bg-slate-100 rounded-full transition border border-slate-200">
                                <X size={16} strokeWidth={2.5} />
                            </button>
                        </div>

                        {/* Table */}
                        <div className="overflow-x-auto overflow-y-auto flex-1 px-4 py-4">
                            {/* Column Headers */}
                            <div className="grid gap-2 mb-2 px-2 min-w-[1050px]" style={{gridTemplateColumns: '2fr 1.1fr 0.85fr 1.1fr 0.75fr 0.75fr 1fr 0.6fr 44px 32px'}}>
                                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Taom nomi <span className="text-red-500">*</span></span>
                                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Menyu</span>
                                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Sotish narxi</span>
                                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Printer</span>
                                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">O'lchov</span>
                                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Turi</span>
                                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Sklad</span>
                                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Sort</span>
                                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Rasm</span>
                                <span className="w-8"></span>
                            </div>

                            <div className="space-y-2 min-w-[1050px]">
                                {bulkRows.map((row, idx) => (
                                    <div key={idx} className="grid gap-2 items-center bg-slate-50 border border-slate-200 rounded-xl px-2 py-2 hover:border-blue-300 transition" style={{gridTemplateColumns: '2fr 1.1fr 0.85fr 1.1fr 0.75fr 0.75fr 1fr 0.6fr 44px 32px'}}>
                                        {/* Nomi */}
                                        <input
                                            type="text"
                                            placeholder={`${idx + 1}. Taom nomi...`}
                                            value={row.name}
                                            onChange={e => {
                                                const updated = [...bulkRows];
                                                updated[idx] = { ...updated[idx], name: e.target.value };
                                                setBulkRows(updated);
                                                // Auto-add new row when typing in the last row
                                                if (idx === bulkRows.length - 1 && e.target.value.trim()) {
                                                    setBulkRows([...updated, emptyBulkRow()]);
                                                }
                                            }}
                                            className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 font-bold placeholder:text-slate-300 bg-white transition"
                                        />
                                        {/* Menyu */}
                                        <select
                                            value={row.categoryId}
                                            onChange={e => {
                                                const updated = [...bulkRows];
                                                updated[idx] = { ...updated[idx], categoryId: e.target.value };
                                                setBulkRows(updated);
                                            }}
                                            className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 font-medium bg-white appearance-none transition"
                                        >
                                            <option value="">Tanlang</option>
                                            {dbCategories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                                        </select>
                                        {/* Narx */}
                                        <input
                                            type="number"
                                            placeholder="0"
                                            value={row.price}
                                            onChange={e => {
                                                const updated = [...bulkRows];
                                                updated[idx] = { ...updated[idx], price: e.target.value };
                                                setBulkRows(updated);
                                            }}
                                            className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 font-bold placeholder:text-slate-300 bg-white transition"
                                        />
                                        {/* Printer */}
                                        <select
                                            value={row.printer}
                                            onChange={e => {
                                                const updated = [...bulkRows];
                                                updated[idx] = { ...updated[idx], printer: e.target.value };
                                                setBulkRows(updated);
                                            }}
                                            className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 font-medium bg-white appearance-none transition w-full"
                                        >
                                            <option value="">Printer yo'q</option>
                                            {printersList.map(p => (
                                                <option key={p.id} value={p.ipAddress}>{p.name}</option>
                                            ))}
                                        </select>
                                        {/* O'lchov */}
                                        <select
                                            value={row.unit}
                                            onChange={e => {
                                                const updated = [...bulkRows];
                                                updated[idx] = { ...updated[idx], unit: e.target.value };
                                                setBulkRows(updated);
                                            }}
                                            className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 font-medium bg-white appearance-none transition"
                                        >
                                            <option value="dona">Dona</option>
                                            <option value="kg">Kg</option>
                                            <option value="litr">Litr</option>
                                            <option value="porsiya">Porsiya</option>
                                        </select>
                                        {/* Turi */}
                                        <select
                                            value={row.type}
                                            onChange={e => {
                                                const updated = [...bulkRows];
                                                updated[idx] = { ...updated[idx], type: e.target.value, warehouse: e.target.value === "taom" ? "" : updated[idx].warehouse };
                                                setBulkRows(updated);
                                            }}
                                            className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 font-medium bg-white appearance-none transition"
                                        >
                                            <option value="taom">Taom</option>
                                            <option value="mahsulot">Mahsulot</option>
                                        </select>
                                        {/* Sklad — only when mahsulot */}
                                        {row.type === "mahsulot" ? (
                                            <select
                                                value={row.warehouse}
                                                onChange={e => {
                                                    const updated = [...bulkRows];
                                                    updated[idx] = { ...updated[idx], warehouse: e.target.value };
                                                    setBulkRows(updated);
                                                }}
                                                className="border-2 border-orange-300 rounded-lg px-2 py-2 text-xs outline-none focus:border-orange-500 font-bold bg-orange-50 appearance-none transition w-full"
                                            >
                                                <option value="">Sklad yo'q</option>
                                                <option value="Asosiy Ombor">Asosiy Ombor</option>
                                                <option value="Zaxira Ombor">Zaxira Ombor</option>
                                                <option value="Bufet Ombor">Bufet Ombor</option>
                                            </select>
                                        ) : (
                                            <div className="flex items-center justify-center text-slate-300 text-xs font-medium">—</div>
                                        )}
                                        {/* Sort Order */}
                                        <input
                                            type="number"
                                            placeholder="0"
                                            value={row.sortOrder}
                                            onChange={e => {
                                                const updated = [...bulkRows];
                                                updated[idx] = { ...updated[idx], sortOrder: e.target.value };
                                                setBulkRows(updated);
                                            }}
                                            className="border border-slate-300 rounded-lg px-2 py-2 text-sm outline-none focus:border-blue-500 font-bold placeholder:text-slate-300 bg-white transition text-center"
                                        />
                                        {/* Rasm */}
                                        <label className="relative w-10 h-10 flex items-center justify-center cursor-pointer rounded-lg border-2 border-dashed border-slate-300 hover:border-blue-400 overflow-hidden group transition shrink-0">
                                            {row.image ? (
                                                <>
                                                    <img src={row.image} alt="" className="absolute inset-0 w-full h-full object-cover" />
                                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                                        <ImageIcon size={12} className="text-white" />
                                                    </div>
                                                </>
                                            ) : (
                                                <ImageIcon size={16} className="text-slate-400 group-hover:text-blue-500 transition" />
                                            )}
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={e => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                        const reader = new FileReader();
                                                        reader.onloadend = () => {
                                                            const updated = [...bulkRows];
                                                            updated[idx] = { ...updated[idx], image: reader.result as string };
                                                            setBulkRows(updated);
                                                        };
                                                        reader.readAsDataURL(file);
                                                    }
                                                }}
                                            />
                                        </label>
                                        {/* Delete row */}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (bulkRows.length === 1) return;
                                                setBulkRows(bulkRows.filter((_, i) => i !== idx));
                                            }}
                                            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition shrink-0"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            {/* Add row manually */}
                            <button
                                type="button"
                                onClick={() => setBulkRows([...bulkRows, emptyBulkRow()])}
                                className="mt-3 flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-emerald-600 border border-dashed border-emerald-300 rounded-xl w-full justify-center hover:bg-emerald-50 transition"
                            >
                                <Plus size={16} /> Yangi qator qo'shish
                            </button>
                        </div>

                        {/* Footer */}
                        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between shrink-0 bg-slate-50 rounded-b-2xl">
                            <span className="text-sm text-slate-500 font-medium">
                                {bulkRows.filter(r => r.name.trim()).length} ta taom saqlashga tayyor
                            </span>
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsBulkModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl text-slate-700 hover:bg-slate-200 text-sm font-bold transition border border-slate-300"
                                >
                                    Bekor qilish
                                </button>
                                <button
                                    type="button"
                                    onClick={handleBulkSave}
                                    disabled={bulkSaving}
                                    className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-black hover:bg-emerald-700 transition shadow-md disabled:opacity-60 flex items-center gap-2"
                                >
                                    {bulkSaving ? (
                                        <><RotateCw size={16} className="animate-spin" /> Saqlanmoqda...</>
                                    ) : (
                                        <><Check size={16} /> Hammasini saqlash</>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
