"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { 
    Soup, Flame, Plus, RotateCw, Check, X, AlertCircle, ChefHat, 
    Scale, Package, Layers, Calendar, Clock, DollarSign, ArrowRight,
    TrendingUp, AlertTriangle, CheckCircle2, ChevronDown, ChevronUp,
    FileSpreadsheet, Sparkles, Filter, Trash2, Utensils, RefreshCw,
    SlidersHorizontal, HelpCircle, Info
} from "lucide-react";
import { createPortal } from "react-dom";

interface BatchIngredient {
    id: string;
    name: string;
    unit: string;
    type?: "polfabrikat" | "xomashyo";
    bruttoPerPortion: number;
    lossPercent: number;
    nettoPerPortion: number;
    totalBrutto: number;
    unitPrice: number;
    cost: number;
}

interface CookingBatch {
    id: string;
    batchNumber: string;
    dishId: string;
    dishName: string;
    portionsCooked: number;
    portionsSold: number;
    portionsRemaining: number;
    manualLoss?: number;
    chefName: string;
    warehouse: string;
    cookedAt: string;
    status: "active" | "closed";
    costPerPortion: number;
    totalCost: number;
    notes?: string;
    ingredientsUsed?: BatchIngredient[];
    closeAction?: "carried_forward" | "staff_meal" | "spisaniye";
    closedAt?: string;
    closingNotes?: string;
}

export default function IshlabChiqarishPage() {
    const [dishes, setDishes] = useState<any[]>([]);
    const [ingredients, setIngredients] = useState<any[]>([]);
    const [batches, setBatches] = useState<CookingBatch[]>([]);
    const [stats, setStats] = useState({
        activePotsCount: 0,
        totalPortionsRemaining: 0,
        todayCookedPortions: 0,
        todaySoldPortions: 0,
        todayCookedCost: 0
    });
    const [loading, setLoading] = useState(true);
    const [expandedBatchId, setExpandedBatchId] = useState<string | null>(null);

    // Modals
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
    const [selectedBatchForClose, setSelectedBatchForClose] = useState<CookingBatch | null>(null);

    // Create batch form
    const [createForm, setCreateForm] = useState({
        dishId: "",
        portions: "30",
        chefName: "Bosh oshpaz",
        warehouse: "Asosiy Ombor",
        notes: ""
    });
    // Maps ingredient ID -> actual taken brutto entered by the chef
    const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
    const [creatingBatch, setCreatingBatch] = useState(false);

    // Close batch form
    const [closeAction, setCloseAction] = useState<"carried_forward" | "staff_meal" | "spisaniye">("carried_forward");
    const [closeNotes, setCloseNotes] = useState("");
    const [closingBatch, setClosingBatch] = useState(false);

    // Filter
    const [filterTab, setFilterTab] = useState<"all" | "active" | "closed">("active");
    const [searchQuery, setSearchQuery] = useState("");

    const loadData = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/eviko/ombor/ishlab-chiqarish");
            const data = await res.json();
            setDishes(data.dishes || []);
            setIngredients(data.ingredients || []);
            setBatches(data.batches || []);
            if (data.stats) setStats(data.stats);
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    };

    useEffect(() => {
        loadData();
    }, []);

    // Filtered Batches
    const filteredBatches = useMemo(() => {
        return batches.filter(b => {
            const matchesTab = filterTab === "all" ? true : b.status === filterTab;
            const matchesSearch = (b.dishName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                (b.batchNumber || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                (b.chefName || "").toLowerCase().includes(searchQuery.toLowerCase());
            return matchesTab && matchesSearch;
        });
    }, [batches, filterTab, searchQuery]);

    const activeBatches = useMemo(() => batches.filter(b => b.status === "active"), [batches]);

    // Selected dish object
    const selectedDishObj = useMemo(() => {
        return dishes.find(d => d.id === createForm.dishId);
    }, [dishes, createForm.dishId]);

    // When dish changes, reset and initialize customAmounts based on default 30 portions
    const handleDishSelect = (dishId: string) => {
        const dish = dishes.find(d => d.id === dishId);
        const defaultPortions = 30;
        setCreateForm(prev => ({
            ...prev,
            dishId,
            portions: String(defaultPortions)
        }));

        if (dish?.recipes) {
            try {
                const parsed = JSON.parse(dish.recipes);
                const initAmounts: Record<string, string> = {};
                parsed.forEach((r: any) => {
                    const brutto = r.brutto ?? r.amount ?? 0;
                    const totalNeeded = brutto * defaultPortions;
                    initAmounts[r.xomashyoId] = String(Math.round(totalNeeded * 1000) / 1000);
                });
                setCustomAmounts(initAmounts);
            } catch {
                setCustomAmounts({});
            }
        } else {
            setCustomAmounts({});
        }
    };

    // When portions input changes, sync all ingredient quantities
    const handlePortionsChange = (newPortionsStr: string) => {
        setCreateForm(prev => ({ ...prev, portions: newPortionsStr }));
        const pNum = parseFloat(newPortionsStr) || 0;

        if (selectedDishObj?.recipes) {
            try {
                const parsed = JSON.parse(selectedDishObj.recipes);
                const updated: Record<string, string> = {};
                parsed.forEach((r: any) => {
                    const brutto = r.brutto ?? r.amount ?? 0;
                    const total = brutto * pNum;
                    updated[r.xomashyoId] = String(Math.round(total * 1000) / 1000);
                });
                setCustomAmounts(updated);
            } catch {}
        }
    };

    // When chef edits individual taken quantity of an ingredient
    const handleIngredientAmountChange = (ingId: string, valStr: string) => {
        setCustomAmounts(prev => ({ ...prev, [ingId]: valStr }));
    };

    // Calculate recipe details & bidirectional portions
    const recipeCalculations = useMemo(() => {
        if (!selectedDishObj?.recipes) return { items: [], bottleneck: null, minPortions: 0 };
        let parsed: any[] = [];
        try { parsed = JSON.parse(selectedDishObj.recipes); } catch { return { items: [], bottleneck: null, minPortions: 0 }; }

        const currentPortions = parseFloat(createForm.portions) || 0;

        const items = parsed.map((r: any) => {
            const ing = ingredients.find(i => i.id === r.xomashyoId);
            const standardBrutto = r.brutto ?? r.amount ?? 0;
            const loss = r.lossPercent ?? 0;
            const netto = r.netto ?? (standardBrutto * (1 - loss / 100));
            const isPolfabrikat = ing?.type === "polfabrikat" || (r as any).ingredientType === "polfabrikat";
            const currentStock = ing ? Number(ing.stock) : 0;

            // Chef entered taken amount or fallback
            const entered = customAmounts[r.xomashyoId] !== undefined
                ? parseFloat(customAmounts[r.xomashyoId])
                : (standardBrutto * currentPortions);
            const actualTaken = isNaN(entered) ? 0 : entered;

            // How many portions this quantity yields
            const portionsFromThis = standardBrutto > 0 ? (actualTaken / standardBrutto) : 0;
            const isSufficient = currentStock >= actualTaken;
            const cost = Math.round(actualTaken * (ing?.price || 0));

            return {
                id: r.xomashyoId,
                name: ing?.name || "Masalliq",
                unit: ing?.unit || "kg",
                isPolfabrikat,
                standardBrutto,
                loss,
                netto,
                actualTaken,
                portionsFromThis,
                currentStock,
                isSufficient,
                unitPrice: ing?.price || 0,
                cost
            };
        });

        // Find bottleneck (limiting ingredient)
        const validItems = items.filter(it => it.standardBrutto > 0);
        let bottleneck: any = null;
        let minPortions = 0;

        if (validItems.length > 0) {
            bottleneck = validItems.reduce((min, cur) => cur.portionsFromThis < min.portionsFromThis ? cur : min, validItems[0]);
            minPortions = Math.floor(bottleneck.portionsFromThis);
        }

        return { items, bottleneck, minPortions };
    }, [selectedDishObj, ingredients, createForm.portions, customAmounts]);

    const totalCalculatedBatchCost = useMemo(() => {
        return recipeCalculations.items.reduce((sum, item) => sum + item.cost, 0);
    }, [recipeCalculations.items]);

    const costPerPortion = useMemo(() => {
        const p = parseFloat(createForm.portions) || 0;
        return p > 0 ? Math.round(totalCalculatedBatchCost / p) : 0;
    }, [totalCalculatedBatchCost, createForm.portions]);

    // Sync all ingredients to bottleneck portions
    const syncAllToBottleneck = () => {
        if (!recipeCalculations.minPortions || recipeCalculations.minPortions <= 0) return;
        handlePortionsChange(String(recipeCalculations.minPortions));
    };

    // Handle create new batch
    const handleCreateBatch = async (e: React.FormEvent) => {
        e.preventDefault();
        const portionNum = Number(createForm.portions);
        if (!createForm.dishId || portionNum <= 0) {
            alert("Iltimos, taom va porsiya miqdorini to'g'ri kiriting!");
            return;
        }

        // Check if any ingredient is critically insufficient
        const insufficientItems = recipeCalculations.items.filter(it => !it.isSufficient);
        if (insufficientItems.length > 0) {
            const names = insufficientItems.map(i => `${i.name} (Kerak: ${i.actualTaken} ${i.unit}, Omborda: ${i.currentStock} ${i.unit})`).join("\n• ");
            const proceed = confirm(`⚠️ DIQQAT! Quyidagi masalliqlar omborda yetarli emas:\n• ${names}\n\nBaribir ombordan yechib, pishirishni tasdiqlaysizmi?`);
            if (!proceed) return;
        }

        setCreatingBatch(true);
        try {
            const customIngredients = recipeCalculations.items.map(it => ({
                id: it.id,
                actualBrutto: it.actualTaken,
                name: it.name
            }));

            const res = await fetch("/api/eviko/ombor/ishlab-chiqarish", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "create_batch",
                    dishId: createForm.dishId,
                    portions: portionNum,
                    chefName: createForm.chefName,
                    warehouse: createForm.warehouse,
                    notes: createForm.notes,
                    customIngredients
                })
            });

            if (!res.ok) {
                const err = await res.json();
                alert(err.error || "Pishirish aktini yaratishda xatolik");
                setCreatingBatch(false);
                return;
            }

            setIsCreateModalOpen(false);
            setCreateForm({
                dishId: "",
                portions: "30",
                chefName: "Bosh oshpaz",
                warehouse: "Asosiy Ombor",
                notes: ""
            });
            setCustomAmounts({});
            await loadData();
        } catch (e) {
            alert("Tizim bilan ulanishda xatolik");
        }
        setCreatingBatch(false);
    };

    // Handle close batch
    const handleCloseBatchSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedBatchForClose) return;

        setClosingBatch(true);
        try {
            const res = await fetch("/api/eviko/ombor/ishlab-chiqarish", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "close_batch",
                    batchId: selectedBatchForClose.id,
                    closeAction,
                    closingNotes: closeNotes
                })
            });

            if (!res.ok) {
                const err = await res.json();
                alert(err.error || "Qozonni yopishda xatolik");
                setClosingBatch(false);
                return;
            }

            setIsCloseModalOpen(false);
            setSelectedBatchForClose(null);
            setCloseNotes("");
            await loadData();
        } catch (e) {
            alert("Tizim bilan ulanishda xatolik");
        }
        setClosingBatch(false);
    };

    // Handle portion quick adjustment (+1 / -1)
    const handleAdjustPortion = async (batch: CookingBatch, delta: number) => {
        const reason = delta > 0 ? "Qo'shimcha porsiya chiqdi" : "To'kildi / yaroqsiz bo'ldi";
        try {
            const res = await fetch("/api/eviko/ombor/ishlab-chiqarish", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "adjust_portion",
                    batchId: batch.id,
                    change: delta,
                    reason
                })
            });
            if (res.ok) {
                await loadData();
            } else {
                const err = await res.json();
                alert(err.error || "Porsiyani o'zgartirishda xatolik");
            }
        } catch (e) {
            alert("Aloqa xatosi");
        }
    };

    return (
        <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div>
                    <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/25">
                            <Soup size={22} strokeWidth={2.5} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                                    Ishlab Chiqarish va Qozon Nazorati
                                </h1>
                                <span className="bg-orange-100 text-orange-700 font-extrabold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full">
                                    Polfabrikat & Qozon
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium mt-0.5">
                                Olingan polfabrikat miqdori ↔ porsiya avtohisobi, qozondagi real vaqt qoldig'i va smena yakuni
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        onClick={loadData}
                        disabled={loading}
                        className="p-2.5 bg-slate-100 hover:bg-slate-200/90 text-slate-600 rounded-xl transition text-xs font-bold flex items-center gap-1.5"
                        title="Yangilash"
                    >
                        <RotateCw size={14} className={loading ? "animate-spin" : ""} />
                        <span className="hidden sm:inline">Yangilash</span>
                    </button>
                    <button
                        onClick={() => {
                            setIsCreateModalOpen(true);
                            if (dishes.length > 0 && !createForm.dishId) {
                                handleDishSelect(dishes[0].id);
                            }
                        }}
                        className="px-5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white rounded-xl text-xs font-black shadow-md shadow-orange-500/25 hover:shadow-lg transition flex items-center gap-2"
                    >
                        <Flame size={16} strokeWidth={2.5} />
                        <span>+ Yangi Qozon Ochish (Pishirish Akty)</span>
                    </button>
                </div>
            </div>

            {/* Quick KPI Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {/* 1. Faol Qozonlar */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Faol Qozonlar</p>
                        <h3 className="text-2xl font-black text-slate-900 mt-1">
                            {stats.activePotsCount} <span className="text-xs font-semibold text-slate-400">ta qozon</span>
                        </h3>
                        <p className="text-[10px] text-emerald-600 font-bold mt-1 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Ayni paytda sotuvda
                        </p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-200/60">
                        <Soup size={22} />
                    </div>
                </div>

                {/* 2. Qoldiq Porsiyalar */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Qozonlardagi Qoldiq</p>
                        <h3 className="text-2xl font-black text-amber-600 mt-1">
                            {stats.totalPortionsRemaining} <span className="text-xs font-semibold text-slate-400">porsiya</span>
                        </h3>
                        <p className="text-[10px] text-slate-400 font-medium mt-1">
                            Kassada sotilishi mumkin bo'lgan
                        </p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200/60">
                        <Layers size={22} />
                    </div>
                </div>

                {/* 3. Bugun Pishirildi */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Bugun Pishirildi</p>
                        <h3 className="text-2xl font-black text-blue-600 mt-1">
                            {stats.todayCookedPortions} <span className="text-xs font-semibold text-slate-400">porsiya</span>
                        </h3>
                        <p className="text-[10px] text-blue-600 font-bold mt-1">
                            Tannarx: {stats.todayCookedCost.toLocaleString("uz-UZ")} so'm
                        </p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200/60">
                        <ChefHat size={22} />
                    </div>
                </div>

                {/* 4. Bugun Sotildi */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Bugun Sotilgan</p>
                        <h3 className="text-2xl font-black text-emerald-600 mt-1">
                            {stats.todaySoldPortions} <span className="text-xs font-semibold text-slate-400">porsiya</span>
                        </h3>
                        <p className="text-[10px] text-slate-400 font-medium mt-1">
                            Kassadan yechilgan porsiyalar
                        </p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/60">
                        <TrendingUp size={22} />
                    </div>
                </div>
            </div>

            {/* Section 1: Hozirgi Faol Qozonlar (Active Pots) */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                            <Flame size={18} className="text-orange-500" />
                            Ayni Paytda Oshxonada Faol Qozonlar
                        </h2>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                            Kassadan sotilganda porsiya avtomatik kamayadi. Smena yakunida qozon yopiladi.
                        </p>
                    </div>
                    <span className="text-xs font-extrabold text-orange-700 bg-orange-50 px-3 py-1 rounded-xl border border-orange-200">
                        {activeBatches.length} ta faol partiya
                    </span>
                </div>

                {activeBatches.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {activeBatches.map(batch => {
                            const percentSold = batch.portionsCooked > 0
                                ? Math.round((batch.portionsSold / batch.portionsCooked) * 100)
                                : 0;
                            const isLow = batch.portionsRemaining <= 5 && batch.portionsRemaining > 0;
                            const isEmpty = batch.portionsRemaining <= 0;

                            return (
                                <div
                                    key={batch.id}
                                    className={`bg-white rounded-2xl p-5 border transition shadow-xs hover:shadow-md flex flex-col justify-between ${
                                        isEmpty ? 'border-red-200 bg-red-50/20' : isLow ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200/90'
                                    }`}
                                >
                                    <div>
                                        {/* Card Top: Batch Code & Status */}
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs font-black bg-slate-900 text-white px-2 py-0.5 rounded-lg shadow-2xs">
                                                    #{batch.batchNumber}
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                                                    <Clock size={11} />
                                                    {batch.cookedAt ? new Date(batch.cookedAt).toLocaleTimeString("ru-RU", { hour: '2-digit', minute: '2-digit' }) : "—"}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                    Qozonda faol
                                                </span>
                                            </div>
                                        </div>

                                        {/* Dish Name & Chef */}
                                        <div className="mb-4">
                                            <h3 className="text-lg font-black text-slate-900 tracking-tight leading-snug">
                                                {batch.dishName}
                                            </h3>
                                            <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                                                <ChefHat size={13} className="text-slate-400" />
                                                <span>{batch.chefName}</span>
                                                <span className="text-slate-300">•</span>
                                                <span>{batch.warehouse}</span>
                                            </p>
                                        </div>

                                        {/* Portion Counter Visuals */}
                                        <div className="bg-slate-50/90 rounded-xl p-3 border border-slate-200/80 mb-3">
                                            <div className="flex items-baseline justify-between mb-1.5">
                                                <span className="text-xs font-bold text-slate-600">Qozondagi qoldiq:</span>
                                                <div className="flex items-baseline gap-1">
                                                    <span className={`text-2xl font-black ${
                                                        isEmpty ? 'text-red-500' : isLow ? 'text-amber-600' : 'text-emerald-700'
                                                    }`}>
                                                        {batch.portionsRemaining}
                                                    </span>
                                                    <span className="text-xs font-bold text-slate-400">/ {batch.portionsCooked} porsiya</span>
                                                </div>
                                            </div>

                                            {/* Progress Bar */}
                                            <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                                                <div
                                                    className={`h-full transition-all rounded-full ${
                                                        isEmpty ? 'bg-red-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500'
                                                    }`}
                                                    style={{ width: `${Math.max(0, 100 - percentSold)}%` }}
                                                />
                                            </div>

                                            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5 font-medium">
                                                <span>Sotildi: <b className="text-slate-700">{batch.portionsSold} ta ({percentSold}%)</b></span>
                                                <span>Tannarx: <b className="text-slate-700">{batch.costPerPortion?.toLocaleString("uz-UZ")} so'm</b></span>
                                            </div>
                                        </div>

                                        {/* Quick Portion Stepper (+1 / -1) */}
                                        <div className="flex items-center justify-between bg-white border border-slate-200/80 rounded-xl px-3 py-1.5 mb-3 text-xs">
                                            <span className="text-[11px] font-bold text-slate-500">Porsiya to'g'rilash:</span>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => handleAdjustPortion(batch, -1)}
                                                    className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-red-50 hover:text-red-600 font-black text-slate-600 flex items-center justify-center transition border border-slate-200"
                                                    title="1 porsiya kamaytirish (to'kildi)"
                                                >
                                                    -1
                                                </button>
                                                <span className="font-mono font-bold text-slate-700 text-xs px-1">
                                                    {batch.portionsRemaining} ta
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleAdjustPortion(batch, 1)}
                                                    className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-600 font-black text-slate-600 flex items-center justify-center transition border border-slate-200"
                                                    title="1 porsiya qo'shish"
                                                >
                                                    +1
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div>
                                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedBatchForClose(batch);
                                                    setIsCloseModalOpen(true);
                                                }}
                                                className="flex-1 py-2 px-3 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                                            >
                                                <CheckCircle2 size={14} className="text-emerald-400" />
                                                <span>Qozonni Yopish (Smena yakuni)</span>
                                            </button>

                                            {batch.ingredientsUsed && batch.ingredientsUsed.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setExpandedBatchId(expandedBatchId === batch.id ? null : batch.id)}
                                                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition border border-slate-200"
                                                    title="Sarflangan polfabrikat/xomashyolar"
                                                >
                                                    {expandedBatchId === batch.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                                </button>
                                            )}
                                        </div>

                                        {/* Accordion: Ingredients Used (Brutto) */}
                                        {expandedBatchId === batch.id && batch.ingredientsUsed && (
                                            <div className="mt-3 pt-3 border-t border-slate-200/70 text-xs space-y-1.5 bg-slate-50/80 -mx-5 -mb-5 p-3.5 rounded-b-2xl">
                                                <div className="flex items-center justify-between">
                                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                                                        Ombordan yechilgan polfabrikat/xomashyo:
                                                    </p>
                                                    <span className="text-[10px] font-black text-slate-700">
                                                        Jami: {batch.totalCost?.toLocaleString("uz-UZ")} so'm
                                                    </span>
                                                </div>
                                                <div className="space-y-1 max-h-36 overflow-y-auto">
                                                    {batch.ingredientsUsed.map((ing, idx) => (
                                                        <div key={idx} className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                                                            <div className="flex items-center gap-1.5 min-w-0">
                                                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${ing.type === 'polfabrikat' ? 'bg-orange-500' : 'bg-blue-500'}`} />
                                                                <span className="font-semibold text-slate-800 truncate">{ing.name}</span>
                                                                {ing.type === 'polfabrikat' && (
                                                                    <span className="text-[8px] font-black bg-orange-100 text-orange-700 px-1 py-0.2 rounded shrink-0">
                                                                        POLF
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-2 text-slate-500 font-mono shrink-0">
                                                                <span>{ing.totalBrutto} {ing.unit}</span>
                                                                <span className="font-bold text-slate-700">{ing.cost?.toLocaleString("uz-UZ")} so'm</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl p-8 border border-dashed border-slate-200 text-center space-y-3">
                        <Soup size={36} className="mx-auto text-slate-300" />
                        <div>
                            <h3 className="text-sm font-extrabold text-slate-800">Ayni paytda faol qozon mavjud emas</h3>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Osh, mastava, lag'mon yoki sho'rva tayyorlash uchun yangi pishirish aktini oching
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                setIsCreateModalOpen(true);
                                if (dishes.length > 0 && !createForm.dishId) {
                                    handleDishSelect(dishes[0].id);
                                }
                            }}
                            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition shadow-xs inline-flex items-center gap-1.5"
                        >
                            <Flame size={14} /> + Yangi Qozon Solish
                        </button>
                    </div>
                )}
            </div>

            {/* Section 2: Pishirish Akty Tarixi & Filter */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
                    <div>
                        <h3 className="text-sm font-extrabold text-slate-900">
                            Pishirish va Ishlab Chiqarish Tarixi
                        </h3>
                        <p className="text-xs text-slate-500 font-medium">
                            Barcha ochiq va yopilgan partiyalar, chiqit va qoldiq hisoboti
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Search */}
                        <input
                            type="text"
                            placeholder="Qidiruv (taom, partiya, oshpaz)..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs outline-none focus:border-slate-400 font-medium text-slate-800 placeholder:text-slate-400"
                        />

                        {/* Tabs */}
                        <div className="flex bg-slate-200/80 p-0.5 rounded-xl text-xs font-bold">
                            <button
                                onClick={() => setFilterTab("active")}
                                className={`px-3 py-1.5 rounded-lg transition ${
                                    filterTab === "active" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                Faol ({batches.filter(b => b.status === "active").length})
                            </button>
                            <button
                                onClick={() => setFilterTab("closed")}
                                className={`px-3 py-1.5 rounded-lg transition ${
                                    filterTab === "closed" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                Yopilgan ({batches.filter(b => b.status === "closed").length})
                            </button>
                            <button
                                onClick={() => setFilterTab("all")}
                                className={`px-3 py-1.5 rounded-lg transition ${
                                    filterTab === "all" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                Barchasi ({batches.length})
                            </button>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                            <tr>
                                <th className="py-3 px-4">Partiya #</th>
                                <th className="py-3 px-4">Taom</th>
                                <th className="py-3 px-4">Oshpaz</th>
                                <th className="py-3 px-4">Pishirildi</th>
                                <th className="py-3 px-4">Sotildi</th>
                                <th className="py-3 px-4">Qoldiq & Taqdiri</th>
                                <th className="py-3 px-4">Vaqt</th>
                                <th className="py-3 px-4">Jami Tannarx</th>
                                <th className="py-3 px-4 text-right">Holat</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                            {filteredBatches.length > 0 ? (
                                filteredBatches.map(b => (
                                    <tr key={b.id} className="hover:bg-slate-50/80 transition">
                                        <td className="py-3 px-4 font-mono font-bold text-slate-700">
                                            #{b.batchNumber}
                                        </td>
                                        <td className="py-3 px-4 font-extrabold text-slate-900">
                                            {b.dishName}
                                        </td>
                                        <td className="py-3 px-4 text-slate-600">
                                            {b.chefName}
                                        </td>
                                        <td className="py-3 px-4 font-bold text-blue-700">
                                            {b.portionsCooked} ta
                                        </td>
                                        <td className="py-3 px-4 font-bold text-slate-800">
                                            {b.portionsSold} ta
                                        </td>
                                        <td className="py-3 px-4">
                                            {b.status === "active" ? (
                                                <span className="font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                                    {b.portionsRemaining} ta qozonda
                                                </span>
                                            ) : (
                                                <div className="space-y-0.5">
                                                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                                        b.closeAction === "staff_meal"
                                                            ? "bg-purple-50 text-purple-700 border border-purple-200"
                                                            : b.closeAction === "spisaniye"
                                                            ? "bg-red-50 text-red-700 border border-red-200"
                                                            : "bg-blue-50 text-blue-700 border border-blue-200"
                                                    }`}>
                                                        {b.closeAction === "staff_meal" ? "Xodimlar ovqati" : b.closeAction === "spisaniye" ? "Chiqit / Spisaniye" : "Keyingi kunga o'tdi"}
                                                    </span>
                                                    {b.portionsRemaining > 0 && (
                                                        <span className="text-[10px] text-slate-400 block font-medium">
                                                            ({b.portionsRemaining} porsiya qoldiq)
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-3 px-4 text-slate-500">
                                            {b.cookedAt ? new Date(b.cookedAt).toLocaleDateString("ru-RU", { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : "—"}
                                        </td>
                                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                                            {b.totalCost?.toLocaleString("uz-UZ")} so'm
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            {b.status === "active" ? (
                                                <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                    Faol
                                                </span>
                                            ) : (
                                                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                                                    Yopilgan
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={9} className="py-8 text-center text-slate-400 font-medium">
                                        Pishirish partiyalari topilmadi
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ══════════════════════════════════════════════════════════════════════════════════ */}
            {/* MODAL 1: YANGI QOZON OCHISH (PISHIRISH AKTI) — BIDIRECTIONAL CALCULATOR */}
            {/* ══════════════════════════════════════════════════════════════════════════════════ */}
            {isCreateModalOpen && createPortal(
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col border border-slate-200 max-h-[92vh] overflow-hidden">
                        {/* Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-orange-50 via-amber-50 to-white shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/25">
                                    <Flame size={20} strokeWidth={2.5} />
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-slate-900">
                                        Yangi Qozon Ochish (Pishirish Akty)
                                    </h3>
                                    <p className="text-xs text-slate-500 font-medium">
                                        Oshpaz skladdan olgan polfabrikat miqdori ↔ porsiya avtomatik hisoblanadi
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsCreateModalOpen(false)}
                                className="w-8 h-8 flex items-center justify-center bg-white text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition border border-slate-200"
                            >
                                <X size={16} strokeWidth={2.5} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleCreateBatch} className="overflow-y-auto p-6 space-y-5 flex-1">
                            {/* Row 1: Select Dish & Target Portions */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Dish Selection */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Qaysi taom pishiriladi? <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={createForm.dishId}
                                        onChange={e => handleDishSelect(e.target.value)}
                                        required
                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-orange-500 font-extrabold text-slate-900 transition"
                                    >
                                        <option value="">Taomni tanlang...</option>
                                        {dishes.map(d => (
                                            <option key={d.id} value={d.id}>
                                                {d.name} {d.sku === "batch_cooked" ? "🍲 (Qozonli)" : ""} {d.recipes ? "✅ retsept bor" : "⚠️ retsept yo'q"}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Target Portions */}
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-xs font-bold text-slate-700">
                                            Chiqadigan porsiya soni <span className="text-red-500">*</span>
                                        </label>
                                        <span className="text-[10px] text-orange-600 font-bold bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                                            Masalliqlar moslashadi
                                        </span>
                                    </div>
                                    <input
                                        type="number"
                                        min="1"
                                        placeholder="Masalan: 50"
                                        value={createForm.portions}
                                        onChange={e => handlePortionsChange(e.target.value)}
                                        required
                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm outline-none focus:bg-white focus:border-orange-500 font-black text-slate-900 transition"
                                    />
                                    {/* Quick chips */}
                                    <div className="flex items-center gap-1.5 mt-1.5">
                                        {["15", "25", "30", "50", "75", "100"].map(num => (
                                            <button
                                                key={num}
                                                type="button"
                                                onClick={() => handlePortionsChange(num)}
                                                className={`text-[10px] px-2 py-0.5 rounded-md font-bold transition ${
                                                    createForm.portions === num
                                                        ? 'bg-orange-500 text-white shadow-2xs'
                                                        : 'bg-slate-100 text-slate-600 hover:bg-orange-100'
                                                }`}
                                            >
                                                {num}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Row 2: Masalliqlar va Polfabrikatlar — Interactive Calculation Table */}
                            {selectedDishObj && (
                                <div className="space-y-3">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 border border-slate-200/90 p-3 rounded-2xl">
                                        <div className="flex items-center gap-2">
                                            <Scale size={16} className="text-orange-600" />
                                            <div>
                                                <h4 className="text-xs font-black text-slate-800">
                                                    Retsept (Tex-karta) va Ombordan Olingan Miqdor
                                                </h4>
                                                <p className="text-[10px] text-slate-500 font-medium">
                                                    Har bir masalliq uchun skladdan olingan haqiqiy miqdorni kiriting — tizim porsiyani tekshiradi
                                                </p>
                                            </div>
                                        </div>

                                        {recipeCalculations.bottleneck && (
                                            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-xs shadow-2xs">
                                                <span className="text-[10px] text-slate-500 font-bold">Cheklovchi masalliq:</span>
                                                <span className="font-extrabold text-amber-700">
                                                    {recipeCalculations.bottleneck.name} ({recipeCalculations.minPortions} ta)
                                                </span>
                                                {Number(createForm.portions) !== recipeCalculations.minPortions && recipeCalculations.minPortions > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={syncAllToBottleneck}
                                                        className="text-[10px] font-bold text-white bg-orange-600 hover:bg-orange-700 px-2 py-0.5 rounded-lg transition"
                                                        title="Barcha masalliqlarni minimal porsiyaga moslash"
                                                    >
                                                        🔄 {recipeCalculations.minPortions} ga tenglashtirish
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {recipeCalculations.items.length > 0 ? (
                                        <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-xs">
                                                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                                        <tr>
                                                            <th className="py-2.5 px-3">Masalliq / Polfabrikat</th>
                                                            <th className="py-2.5 px-3">1 porsiya me'yori</th>
                                                            <th className="py-2.5 px-3">Omborda mavjud</th>
                                                            <th className="py-2.5 px-3 w-40">Ombordan olinayotgan miqdor</th>
                                                            <th className="py-2.5 px-3 text-center">Chiqadigan porsiya</th>
                                                            <th className="py-2.5 px-3 text-right">Tannarxi</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 font-medium bg-white">
                                                        {recipeCalculations.items.map(item => {
                                                            const portionYield = Math.floor(item.portionsFromThis);
                                                            const targetPortions = Number(createForm.portions) || 0;
                                                            const isYieldShort = portionYield < targetPortions;

                                                            return (
                                                                <tr key={item.id} className="hover:bg-slate-50/80 transition">
                                                                    {/* Masalliq nomi & type badge */}
                                                                    <td className="py-2.5 px-3">
                                                                        <div className="flex items-center gap-1.5">
                                                                            <span className={`w-2 h-2 rounded-full shrink-0 ${item.isPolfabrikat ? 'bg-orange-500' : 'bg-blue-500'}`} />
                                                                            <span className="font-extrabold text-slate-900">{item.name}</span>
                                                                            <span className={`text-[8px] font-black uppercase px-1.5 py-0.2 rounded shrink-0 ${
                                                                                item.isPolfabrikat
                                                                                    ? 'bg-orange-100 text-orange-700 border border-orange-200'
                                                                                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                                                                            }`}>
                                                                                {item.isPolfabrikat ? 'POLFABRIKAT' : 'XOMASHYO'}
                                                                            </span>
                                                                        </div>
                                                                    </td>

                                                                    {/* 1 porsiya me'yori */}
                                                                    <td className="py-2.5 px-3 text-slate-500">
                                                                        <div>
                                                                            <span className="font-bold text-slate-700">{item.standardBrutto} {item.unit}</span>
                                                                            {item.loss > 0 && (
                                                                                <span className="text-[10px] text-amber-600 block">-{item.loss}% chiqit</span>
                                                                            )}
                                                                        </div>
                                                                    </td>

                                                                    {/* Ombordagi zaxira */}
                                                                    <td className="py-2.5 px-3">
                                                                        <span className={`font-bold font-mono ${
                                                                            item.isSufficient ? 'text-slate-700' : 'text-red-600'
                                                                        }`}>
                                                                            {item.currentStock} {item.unit}
                                                                        </span>
                                                                        {!item.isSufficient && (
                                                                            <span className="text-[9px] font-black text-red-500 block">
                                                                                ⚠️ Kam! (-{(item.actualTaken - item.currentStock).toFixed(2)})
                                                                            </span>
                                                                        )}
                                                                    </td>

                                                                    {/* Olinayotgan miqdor (EDITABLE INPUT) */}
                                                                    <td className="py-2.5 px-3">
                                                                        <div className="relative flex items-center">
                                                                            <input
                                                                                type="number"
                                                                                step="any"
                                                                                min="0"
                                                                                value={customAmounts[item.id] !== undefined ? customAmounts[item.id] : item.actualTaken}
                                                                                onChange={e => handleIngredientAmountChange(item.id, e.target.value)}
                                                                                className={`w-full bg-slate-50 border rounded-xl pl-2.5 pr-8 py-1.5 text-xs font-black outline-none transition font-mono ${
                                                                                    !item.isSufficient
                                                                                        ? 'border-red-400 bg-red-50/50 text-red-900 focus:border-red-600'
                                                                                        : 'border-slate-300 focus:bg-white focus:border-orange-500 text-slate-900'
                                                                                }`}
                                                                            />
                                                                            <span className="absolute right-2.5 text-[10px] font-bold text-slate-400 pointer-events-none">
                                                                                {item.unit}
                                                                            </span>
                                                                        </div>
                                                                    </td>

                                                                    {/* Chiqadigan porsiya */}
                                                                    <td className="py-2.5 px-3 text-center">
                                                                        <span className={`inline-block font-mono font-black text-xs px-2 py-0.5 rounded-lg border ${
                                                                            isYieldShort
                                                                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                        }`}>
                                                                            {portionYield} ta
                                                                        </span>
                                                                    </td>

                                                                    {/* Tannarx */}
                                                                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">
                                                                        {item.cost.toLocaleString("uz-UZ")} so'm
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800 flex items-start gap-2.5">
                                            <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="font-bold">Ushbu taomga retsept (tex-karta) kiritilmagan!</p>
                                                <p className="text-[11px] text-amber-700 mt-0.5">
                                                    Polfabrikat va xomashyo ombordan to'g'ri yechilishi uchun avval Taomlar menyusida ushbu taomga retsept biriktiring.
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Executive Financial Summary Card */}
                            {selectedDishObj && (
                                <div className="bg-gradient-to-r from-orange-50/60 via-amber-50/40 to-slate-50 border border-orange-200/80 rounded-2xl p-4">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                                        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                                            <span className="text-[10px] text-slate-400 font-bold block">Pishiriladigan Porsiya</span>
                                            <span className="text-base font-black text-slate-900 font-mono">
                                                {createForm.portions} ta
                                            </span>
                                        </div>
                                        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                                            <span className="text-[10px] text-slate-400 font-bold block">Umumiy Masalliq Tannarxi</span>
                                            <span className="text-base font-black text-orange-600 font-mono">
                                                {totalCalculatedBatchCost.toLocaleString("uz-UZ")} so'm
                                            </span>
                                        </div>
                                        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                                            <span className="text-[10px] text-slate-400 font-bold block">1 Porsiya Tannarxi</span>
                                            <span className="text-base font-black text-indigo-700 font-mono">
                                                {costPerPortion.toLocaleString("uz-UZ")} so'm
                                            </span>
                                        </div>
                                        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
                                            <span className="text-[10px] text-slate-400 font-bold block">Sotish Narxi (POS)</span>
                                            <span className="text-base font-black text-emerald-700 font-mono">
                                                {(selectedDishObj.sellingPrice || 0).toLocaleString("uz-UZ")} so'm
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-slate-500 text-center mt-2.5">
                                        💡 <b>Qozonli taom qoidasi:</b> Tasdiqlangan polfabrikat va masalliqlar ombordan bir marta yechiladi. Kassada har bir chek sotilganda ombordan qayta yechilmaydi, faqat qozondagi porsiya kamayadi.
                                    </p>
                                </div>
                            )}

                            {/* Chef Name & Warehouse */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Mas'ul Oshpaz
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Oshpaz ismi"
                                        value={createForm.chefName}
                                        onChange={e => setCreateForm({ ...createForm, chefName: e.target.value })}
                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-orange-500 font-medium text-slate-900 transition"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Qaysi ombordan olinadi?
                                    </label>
                                    <select
                                        value={createForm.warehouse}
                                        onChange={e => setCreateForm({ ...createForm, warehouse: e.target.value })}
                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-orange-500 font-medium text-slate-700 transition"
                                    >
                                        <option value="Asosiy Ombor">Asosiy Ombor (Glavniy)</option>
                                        <option value="Oshxona Ombori">Oshxona Ombori</option>
                                        <option value="Zaxira Ombor">Zaxira Ombor</option>
                                    </select>
                                </div>
                            </div>

                            {/* Notes */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Eslatma / Izoh
                                </label>
                                <input
                                    type="text"
                                    placeholder="Masalan: Tushlik smenasi uchun 1-qozon"
                                    value={createForm.notes}
                                    onChange={e => setCreateForm({ ...createForm, notes: e.target.value })}
                                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:bg-white focus:border-orange-500 font-medium text-slate-900 transition"
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateModalOpen(false)}
                                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                                >
                                    Bekor qilish
                                </button>
                                <button
                                    type="submit"
                                    disabled={creatingBatch}
                                    className="px-6 py-2.5 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white rounded-xl text-xs font-black shadow-md shadow-orange-500/25 hover:shadow-lg transition flex items-center gap-2 disabled:opacity-50"
                                >
                                    <Flame size={15} strokeWidth={2.5} />
                                    <span>{creatingBatch ? "Pishirish boshlanmoqda..." : "Pishirishni Tasdiqlash va Qozon Ochish"}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* ══════════════════════════════════════════════════════════════════════════════════ */}
            {/* MODAL 2: QOZONNI YOPISH / SMENA YAKUNI */}
            {/* ══════════════════════════════════════════════════════════════════════════════════ */}
            {isCloseModalOpen && selectedBatchForClose && createPortal(
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md flex flex-col border border-slate-200 overflow-hidden">
                        {/* Header */}
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 shrink-0">
                            <div>
                                <h3 className="text-base font-black text-slate-900">
                                    Qozonni Yopish (Smena Yakuni)
                                </h3>
                                <p className="text-xs text-slate-500 font-medium">
                                    Partiya: #{selectedBatchForClose.batchNumber} • {selectedBatchForClose.dishName}
                                </p>
                            </div>
                            <button
                                onClick={() => setIsCloseModalOpen(false)}
                                className="w-8 h-8 flex items-center justify-center bg-white text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition border border-slate-200"
                            >
                                <X size={16} strokeWidth={2.5} />
                            </button>
                        </div>

                        {/* Body */}
                        <form onSubmit={handleCloseBatchSubmit} className="p-6 space-y-4">
                            {/* Summary Badge */}
                            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
                                <div>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Qozonda qolgan:</span>
                                    <h4 className="text-2xl font-black text-slate-900 mt-0.5">
                                        {selectedBatchForClose.portionsRemaining} <span className="text-xs font-semibold text-slate-400">porsiya</span>
                                    </h4>
                                </div>
                                <div className="text-right">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pishirilgan / Sotilgan:</span>
                                    <p className="text-xs font-bold text-slate-700 mt-0.5">
                                        {selectedBatchForClose.portionsCooked} ta / <b className="text-emerald-600">{selectedBatchForClose.portionsSold} ta</b>
                                    </p>
                                </div>
                            </div>

                            {/* Options: Leftover Destination */}
                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-slate-700">
                                    Qoldiq qayerga o'tkaziladi?
                                </label>

                                {/* 1. Keyingi kunga o'tkazish */}
                                <label
                                    onClick={() => setCloseAction("carried_forward")}
                                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                                        closeAction === "carried_forward"
                                            ? "border-blue-500 bg-blue-50/60 ring-1 ring-blue-500/20"
                                            : "border-slate-200 hover:bg-slate-50"
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-4 h-4 rounded-full border border-blue-600 flex items-center justify-center">
                                            {closeAction === "carried_forward" && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-slate-900 leading-tight">Keyingi smenaga o'tkazish</p>
                                            <p className="text-[10px] text-slate-400">Qoldiq kassada sotuv uchun saqlanadi</p>
                                        </div>
                                    </div>
                                </label>

                                {/* 2. Xodimlar ovqatlanishi */}
                                <label
                                    onClick={() => setCloseAction("staff_meal")}
                                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                                        closeAction === "staff_meal"
                                            ? "border-purple-500 bg-purple-50/60 ring-1 ring-purple-500/20"
                                            : "border-slate-200 hover:bg-slate-50"
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-4 h-4 rounded-full border border-purple-600 flex items-center justify-center">
                                            {closeAction === "staff_meal" && <div className="w-2 h-2 rounded-full bg-purple-600" />}
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-slate-900 leading-tight">Xodimlar ovqatlanishi (Staff meal)</p>
                                            <p className="text-[10px] text-slate-400">Oshxona/xodimlar tushligi sifatida yechiladi</p>
                                        </div>
                                    </div>
                                </label>

                                {/* 3. Chiqit / Spisaniye */}
                                <label
                                    onClick={() => setCloseAction("spisaniye")}
                                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                                        closeAction === "spisaniye"
                                            ? "border-red-500 bg-red-50/60 ring-1 ring-red-500/20"
                                            : "border-slate-200 hover:bg-slate-50"
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-4 h-4 rounded-full border border-red-600 flex items-center justify-center">
                                            {closeAction === "spisaniye" && <div className="w-2 h-2 rounded-full bg-red-600" />}
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-slate-900 leading-tight">Chiqit / Spisaniye (Write-off)</p>
                                            <p className="text-[10px] text-slate-400">Ortib qolgan yoki sifati buzilgan deb hisobdan chiqarish</p>
                                        </div>
                                    </div>
                                </label>
                            </div>

                            {/* Notes */}
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Qozonni yopish izohi
                                </label>
                                <input
                                    type="text"
                                    placeholder="Masalan: Kechki smena tugadi"
                                    value={closeNotes}
                                    onChange={e => setCloseNotes(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-slate-900 font-medium text-slate-900 transition"
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsCloseModalOpen(false)}
                                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                                >
                                    Bekor qilish
                                </button>
                                <button
                                    type="submit"
                                    disabled={closingBatch}
                                    className="px-6 py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-black shadow-md transition disabled:opacity-50"
                                >
                                    {closingBatch ? "Yopilmoqda..." : "Qozonni Yopish"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
