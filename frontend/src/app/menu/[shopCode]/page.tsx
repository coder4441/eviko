"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
    Bell, Utensils, Search, Phone, CheckCircle2,
    AlertCircle, RefreshCw, X, ChevronRight, Coffee,
    Instagram, Send, MapPin, Receipt, Star, MessageSquare,
    Clock, Sparkles, ChevronDown, Check, Info, ArrowRight,
    Share2, ThumbsUp
} from "lucide-react";

interface Product {
    id: string;
    name: string;
    category: string;
    sellingPrice: number;
    unit: string;
    image?: string;
    type?: string;
    inStock?: number;
    description?: string;
}

interface TenantInfo {
    shopCode: string;
    shopName: string;
    phone: string;
    address: string;
    settings?: {
        logoUrl?: string;
        phone?: string;
        instagram?: string;
        telegram?: string;
        themeColor?: string;
        description?: string;
    };
}

interface BillItem {
    id: string;
    name: string;
    price: number;
    qty: number;
    unit: string;
    total: number;
}

interface BillData {
    hasOrder: boolean;
    requiresTableSelection?: boolean;
    tableNotFound?: boolean;
    restaurant: {
        name: string;
        phone: string;
        address: string;
        logoUrl?: string;
    };
    table?: {
        id: string;
        number: string;
        section: string;
        waiter: string;
        openedAt: string | null;
        status: string;
    };
    items?: BillItem[];
    subtotal?: number;
    serviceFeePct?: number;
    serviceFeeAmount?: number;
    grandTotal?: number;
    orderTime?: string;
    receiptNumber?: string;
    message?: string;
    availableTables?: { id: string; number: string; section: string }[];
}

function formatPrice(val: number) {
    return (val || 0).toLocaleString("uz-UZ") + " so'm";
}

function getCategoryEmoji(catName: string): string {
    const l = (catName || "").toLowerCase();
    if (l.includes("sho'rva") || l.includes("suyuq") || l.includes("soup")) return "🍲";
    if (l.includes("kabob") || l.includes("shashlik") || l.includes("kebab")) return "🍢";
    if (l.includes("go'sht") || l.includes("quyuq") || l.includes("steak") || l.includes("osh") || l.includes("palov")) return "🥩";
    if (l.includes("salat") || l.includes("salad")) return "🥗";
    if (l.includes("ichimlik") || l.includes("suv") || l.includes("cola") || l.includes("choy") || l.includes("kofe")) return "🥤";
    if (l.includes("shirinlik") || l.includes("desert") || l.includes("tort")) return "🍰";
    if (l.includes("non") || l.includes("patir") || l.includes("somsa") || l.includes("tandir")) return "🍞";
    if (l.includes("baliq") || l.includes("fish")) return "🐟";
    if (l.includes("fast") || l.includes("lavash") || l.includes("burger") || l.includes("pizza")) return "🍔";
    return "🍽️";
}

export default function PublicQRMenuPage() {
    const params = useParams();
    const searchParams = useSearchParams();

    const shopCode = (params?.shopCode as string) || "";
    const rawTable = searchParams?.get("table") || searchParams?.get("stol") || "";

    const [currentTable, setCurrentTable] = useState<string>(rawTable);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [tenant, setTenant] = useState<TenantInfo | null>(null);
    const [categories, setCategories] = useState<string[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [availableTables, setAvailableTables] = useState<{ id: string; tableNumber: string; section: string }[]>([]);

    const [activeCategory, setActiveCategory] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState<string>("");

    // Selected product for detail drawer
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

    // Call waiter state
    const [callingWaiter, setCallingWaiter] = useState(false);
    const [callModalOpen, setCallModalOpen] = useState(false);
    const [callNote, setCallNote] = useState("");
    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [cooldown, setCooldown] = useState<number>(0);

    // Table Bill modal state
    const [billModalOpen, setBillModalOpen] = useState(false);
    const [billLoading, setBillLoading] = useState(false);
    const [billData, setBillData] = useState<BillData | null>(null);
    const [tableInput, setTableInput] = useState(rawTable);

    // Feedback modal state
    const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
    const [feedbackRating, setFeedbackRating] = useState<number>(5);
    const [feedbackComment, setFeedbackComment] = useState("");
    const [feedbackName, setFeedbackName] = useState("");
    const [feedbackPhone, setFeedbackPhone] = useState("");
    const [submittingFeedback, setSubmittingFeedback] = useState(false);
    const [feedbackSuccess, setFeedbackSuccess] = useState(false);

    // Cooldown timer
    useEffect(() => {
        if (cooldown <= 0) return;
        const t = setInterval(() => setCooldown(p => p - 1), 1000);
        return () => clearInterval(t);
    }, [cooldown]);

    // Initial data load
    useEffect(() => {
        if (!shopCode) return;
        setLoading(true);
        fetch(`/api/menu/${shopCode}`)
            .then(async res => {
                if (!res.ok) {
                    const d = await res.json();
                    throw new Error(d.error || "Menyuni yuklab bo'lmadi");
                }
                return res.json();
            })
            .then(data => {
                setTenant(data.tenant);
                setCategories(data.categories || []);
                setProducts(data.products || []);
                if (data.tables) setAvailableTables(data.tables);
            })
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    }, [shopCode]);

    // Fetch table bill
    const fetchBill = useCallback(async (targetTableNum: string) => {
        if (!shopCode) return;
        setBillLoading(true);
        try {
            const res = await fetch(`/api/menu/${shopCode}/bill?table=${encodeURIComponent(targetTableNum || "")}`);
            const data = await res.json();
            setBillData(data);
        } catch (err) {
            console.error("Hisobni yuklashda xatolik:", err);
            setBillData({
                hasOrder: false,
                restaurant: { name: tenant?.shopName || "Restoran", phone: "", address: "" },
                message: "Ulanishda xatolik yuz berdi",
            });
        } finally {
            setBillLoading(false);
        }
    }, [shopCode, tenant]);

    const handleOpenBillModal = () => {
        setBillModalOpen(true);
        fetchBill(currentTable);
    };

    const handleCallWaiter = async () => {
        if (cooldown > 0) return;
        setCallingWaiter(true);
        try {
            const res = await fetch("/api/menu/call-waiter", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    shopCode,
                    tableNumber: currentTable || callNote.trim() || "Umumiy",
                    notes: callNote.trim() || undefined,
                }),
            });
            const data = await res.json();
            if (res.ok) {
                setCallModalOpen(false);
                setCallNote("");
                setToastMessage(data.message || "Ofitsiantga chaqiruv xabarnomasi yuborildi!");
                setCooldown(60);
                setTimeout(() => setToastMessage(null), 5000);
            } else {
                alert(data.error || "Xatolik yuz berdi");
            }
        } catch {
            alert("Ulanishda xatolik yuz berdi");
        } finally {
            setCallingWaiter(false);
        }
    };

    const handleSubmitFeedback = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!feedbackComment.trim() && feedbackRating === 0) return;
        setSubmittingFeedback(true);
        try {
            const res = await fetch(`/api/menu/${shopCode}/feedback`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    rating: feedbackRating,
                    comment: feedbackComment.trim(),
                    customerName: feedbackName.trim() || undefined,
                    phone: feedbackPhone.trim() || undefined,
                    tableNumber: currentTable || undefined,
                }),
            });
            const data = await res.json();
            if (res.ok) {
                setFeedbackSuccess(true);
                setTimeout(() => {
                    setFeedbackSuccess(false);
                    setFeedbackModalOpen(false);
                    setFeedbackComment("");
                    setToastMessage("Mulohazangiz uchun katta rahmat!");
                    setTimeout(() => setToastMessage(null), 4000);
                }, 1800);
            } else {
                alert(data.error || "Xatolik yuz berdi");
            }
        } catch {
            alert("Fikr yuborishda xatolik yuz berdi");
        } finally {
            setSubmittingFeedback(false);
        }
    };

    // Filter products
    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            const matchCat = activeCategory === "all" || p.category === activeCategory;
            const q = searchQuery.toLowerCase().trim();
            const matchQ = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
            return matchCat && matchQ;
        });
    }, [products, activeCategory, searchQuery]);

    const grouped = useMemo(() => {
        if (activeCategory !== "all") return { [activeCategory]: filteredProducts };
        return filteredProducts.reduce((acc, p) => {
            if (!acc[p.category]) acc[p.category] = [];
            acc[p.category].push(p);
            return acc;
        }, {} as Record<string, Product[]>);
    }, [filteredProducts, activeCategory]);

    /* ─── LOADING SCREEN ────────────────────────── */
    if (loading) {
        return (
            <div className="min-h-screen bg-neutral-900 flex flex-col items-center justify-center p-6 text-white font-sans">
                <div className="relative">
                    <div className="w-20 h-20 rounded-full border-4 border-amber-500/20 border-t-amber-500 animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Utensils className="w-8 h-8 text-amber-400" />
                    </div>
                </div>
                <h2 className="mt-5 text-lg font-bold text-amber-200">Menyu yuklanmoqda...</h2>
                <p className="mt-1 text-xs text-neutral-400">Marhamat, kuting</p>
            </div>
        );
    }

    /* ─── ERROR SCREEN ──────────────────────────── */
    if (error || !tenant) {
        return (
            <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-6 text-center font-sans text-white">
                <div className="w-20 h-20 bg-red-950/60 border border-red-800 rounded-3xl flex items-center justify-center mb-4 text-red-400">
                    <AlertCircle className="w-10 h-10" />
                </div>
                <h1 className="text-xl font-black text-white mb-2">Menyu topilmadi</h1>
                <p className="text-neutral-400 text-sm max-w-xs mb-6">{error || "Muassasa menyusi mavjud emas."}</p>
                <button
                    onClick={() => window.location.reload()}
                    className="px-6 py-3 bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold rounded-2xl flex items-center gap-2 transition"
                >
                    <RefreshCw className="w-4 h-4" /> Qayta urinib ko'rish
                </button>
            </div>
        );
    }

    const themeColor = tenant.settings?.themeColor || "#881337"; // Burgundy default
    const phone = tenant.settings?.phone || tenant.phone;

    return (
        <div className="min-h-screen pb-36 font-sans bg-neutral-950 text-neutral-100 selection:bg-amber-500 selection:text-black">

            {/* ── TOAST NOTIFICATION ────────────────────────── */}
            {toastMessage && (
                <div className="fixed top-4 left-4 right-4 z-50 animate-bounce">
                    <div className="max-w-sm mx-auto bg-emerald-700 text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-emerald-500/50">
                        <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-200" />
                        <span className="text-sm font-bold">{toastMessage}</span>
                    </div>
                </div>
            )}

            {/* ── LUXURY HEADER ─────────────────────────────── */}
            <div
                className="pt-8 pb-20 px-5 relative overflow-hidden shadow-2xl border-b-2"
                style={{
                    background: `linear-gradient(180deg, ${themeColor} 0%, #170509 100%)`,
                    borderColor: "#d4af37",
                }}
            >
                {/* Background decorative glow */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

                <div className="max-w-md mx-auto relative z-10">
                    {/* Top Status Bar */}
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400" />
                            <span className="text-[11px] font-extrabold text-amber-100 uppercase tracking-wider">
                                Ochiq • 10:00 - 23:00
                            </span>
                        </div>

                        {/* Table badge with change button */}
                        <div
                            onClick={() => {
                                const nextT = prompt("Stol raqamingizni kiriting:", currentTable || "1");
                                if (nextT !== null && nextT.trim()) setCurrentTable(nextT.trim());
                            }}
                            className="cursor-pointer bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-neutral-950 font-black text-xs px-3.5 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 border border-amber-200 transition active:scale-95"
                        >
                            <span>🍽️ STOL {currentTable ? `№ ${currentTable}` : "TANLASH"}</span>
                            <ChevronDown className="w-3 h-3" />
                        </div>
                    </div>

                    {/* Branding Info */}
                    <div className="flex items-center gap-4">
                        {tenant.settings?.logoUrl ? (
                            <img
                                src={tenant.settings.logoUrl}
                                alt={tenant.shopName}
                                className="w-16 h-16 object-cover rounded-2xl bg-white p-1 border-2 border-amber-400 shadow-xl shrink-0"
                            />
                        ) : (
                            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black shadow-xl shrink-0 bg-white/10 border-2 border-amber-400 text-amber-300">
                                {tenant.shopName.charAt(0)}
                            </div>
                        )}

                        <div className="flex-1 min-w-0">
                            <h1 className="text-2xl font-black text-white tracking-tight leading-tight truncate">
                                {tenant.shopName}
                            </h1>
                            <p className="text-xs font-semibold text-amber-200/90 mt-0.5 flex items-center gap-1.5">
                                <span>Milliy & Sharqona Oshxona</span>
                                <span>•</span>
                                <span className="flex items-center text-amber-300 font-bold">
                                    <Star className="w-3 h-3 fill-amber-300 mr-0.5" /> 4.9
                                </span>
                            </p>

                            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-neutral-300 text-[11px]">
                                {tenant.address && (
                                    <span className="flex items-center gap-1 text-white/80 truncate">
                                        <MapPin className="w-3 h-3 text-amber-400 shrink-0" /> {tenant.address}
                                    </span>
                                )}
                                {phone && (
                                    <a href={`tel:${phone}`} className="flex items-center gap-1 text-white/80 hover:text-white">
                                        <Phone className="w-3 h-3 text-emerald-400 shrink-0" /> {phone}
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── SEARCH BAR (overlapping) ─────────────────── */}
            <div className="max-w-md mx-auto px-4 -mt-7 relative z-20 mb-3">
                <div className="relative">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        placeholder="Taom yoki ichimlik qidirish..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full bg-neutral-900/90 backdrop-blur-xl border border-neutral-700/80 rounded-2xl pl-11 pr-10 py-3.5 text-sm text-white placeholder-neutral-400 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 shadow-2xl transition"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* ── CATEGORY TABS ────────────────────────────── */}
            <div className="sticky top-0 z-30 bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800/80 py-3">
                <div className="max-w-md mx-auto px-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <button
                        onClick={() => setActiveCategory("all")}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border ${
                            activeCategory === "all"
                                ? "bg-amber-500 text-neutral-950 border-amber-400 shadow-md shadow-amber-500/20"
                                : "bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700"
                        }`}
                    >
                        <span>🍽️ Barchasi</span>
                        <span
                            className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                                activeCategory === "all" ? "bg-black/20 text-black" : "bg-neutral-800 text-neutral-400"
                            }`}
                        >
                            {products.length}
                        </span>
                    </button>

                    {categories.map(c => {
                        const count = products.filter(p => p.category === c).length;
                        const isAct = activeCategory === c;
                        const emoji = getCategoryEmoji(c);

                        return (
                            <button
                                key={c}
                                onClick={() => setActiveCategory(c)}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border ${
                                    isAct
                                        ? "bg-amber-500 text-neutral-950 border-amber-400 shadow-md shadow-amber-500/20"
                                        : "bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700"
                                }`}
                            >
                                <span>{emoji} {c}</span>
                                <span
                                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                                        isAct ? "bg-black/20 text-black" : "bg-neutral-800 text-neutral-400"
                                    }`}
                                >
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── FOOD GRID ────────────────────────────────── */}
            <main className="max-w-md mx-auto px-4 pt-5 space-y-8">
                {filteredProducts.length === 0 ? (
                    <div className="py-20 text-center">
                        <div className="w-16 h-16 rounded-3xl bg-neutral-900 border border-neutral-800 flex items-center justify-center mx-auto mb-4 text-amber-500">
                            <Coffee className="w-8 h-8 opacity-40" />
                        </div>
                        <h3 className="text-base font-bold text-neutral-300">Taomlar topilmadi</h3>
                        <p className="text-neutral-500 text-xs mt-1">Boshqa so'z bilan qidirib ko'ring yoki boshqa bo'limni tanlang</p>
                    </div>
                ) : (
                    Object.entries(grouped).map(([cat, items]) => (
                        <section key={cat}>
                            {activeCategory === "all" && (
                                <div className="flex items-center gap-3 mb-4">
                                    <span className="text-base">{getCategoryEmoji(cat)}</span>
                                    <h2 className="text-sm font-black text-amber-100 uppercase tracking-wider">{cat}</h2>
                                    <div className="flex-1 h-px bg-neutral-800" />
                                    <span className="text-xs text-neutral-500 font-semibold">{items.length} ta</span>
                                </div>
                            )}

                            {/* 2-column food cards */}
                            <div className="grid grid-cols-2 gap-3.5">
                                {items.map(product => (
                                    <div
                                        key={product.id}
                                        onClick={() => setSelectedProduct(product)}
                                        className="bg-neutral-900 border border-neutral-800/90 hover:border-amber-500/50 rounded-2xl overflow-hidden shadow-lg transition-all group flex flex-col cursor-pointer active:scale-[0.98]"
                                    >
                                        {/* Image Box */}
                                        <div className="w-full aspect-[4/3] bg-neutral-950 flex items-center justify-center relative overflow-hidden border-b border-neutral-800/80">
                                            {product.image ? (
                                                <img
                                                    src={product.image}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                                />
                                            ) : (
                                                <div className="flex flex-col items-center justify-center text-amber-400/40">
                                                    <Utensils className="w-10 h-10" />
                                                </div>
                                            )}

                                            {/* Top badges */}
                                            <div className="absolute top-2 left-2 flex flex-col gap-1">
                                                <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-md text-amber-300 border border-amber-400/30">
                                                    {product.category}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Info */}
                                        <div className="p-3 flex flex-col flex-1 justify-between bg-neutral-900">
                                            <div>
                                                <h3 className="font-extrabold text-white text-sm leading-snug line-clamp-2 group-hover:text-amber-300 transition">
                                                    {product.name}
                                                </h3>
                                            </div>

                                            <div className="flex items-baseline justify-between gap-1 mt-3 pt-2 border-t border-neutral-800/60">
                                                <span className="text-sm font-black text-amber-400">
                                                    {formatPrice(product.sellingPrice)}
                                                </span>
                                                {product.unit && (
                                                    <span className="text-[10px] text-neutral-400 font-semibold shrink-0">
                                                        / {product.unit}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    ))
                )}
            </main>

            {/* ── SOCIAL & CONTACT FOOTER ──────────────────── */}
            {(tenant.settings?.instagram || tenant.settings?.telegram || phone) && (
                <footer className="max-w-md mx-auto px-4 mt-12 pt-6 border-t border-neutral-800/80 text-center">
                    <p className="text-xs font-bold text-neutral-500 uppercase tracking-widest mb-3">
                        Muassasa bilan aloqa
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                        {phone && (
                            <a
                                href={`tel:${phone}`}
                                className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 px-3.5 py-2 rounded-xl text-xs text-neutral-300 font-semibold shadow-sm hover:border-emerald-500 transition"
                            >
                                <Phone className="w-3.5 h-3.5 text-emerald-400" /> {phone}
                            </a>
                        )}
                        {tenant.settings?.instagram && (
                            <a
                                href={
                                    tenant.settings.instagram.startsWith("http")
                                        ? tenant.settings.instagram
                                        : `https://instagram.com/${tenant.settings.instagram.replace("@", "")}`
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 px-3.5 py-2 rounded-xl text-xs text-neutral-300 font-semibold shadow-sm hover:border-pink-500 transition"
                            >
                                <Instagram className="w-3.5 h-3.5 text-pink-400" /> {tenant.settings.instagram}
                            </a>
                        )}
                        {tenant.settings?.telegram && (
                            <a
                                href={
                                    tenant.settings.telegram.startsWith("http")
                                        ? tenant.settings.telegram
                                        : `https://t.me/${tenant.settings.telegram.replace("@", "")}`
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 px-3.5 py-2 rounded-xl text-xs text-neutral-300 font-semibold shadow-sm hover:border-sky-500 transition"
                            >
                                <Send className="w-3.5 h-3.5 text-sky-400" /> {tenant.settings.telegram}
                            </a>
                        )}
                    </div>
                </footer>
            )}

            {/* ── FLOATING BOTTOM DOCK (3 ACTIONS) ──────────── */}
            <div className="fixed bottom-4 left-4 right-4 z-40">
                <div className="max-w-md mx-auto bg-neutral-900/95 backdrop-blur-xl border border-neutral-700/80 p-2 rounded-3xl shadow-2xl flex items-center justify-between gap-2">
                    {/* 1. Ofitsiant */}
                    <button
                        onClick={() => setCallModalOpen(true)}
                        disabled={cooldown > 0}
                        className={`flex-1 py-3 px-2 rounded-2xl font-bold text-xs flex flex-col sm:flex-row items-center justify-center gap-1.5 transition active:scale-95 ${
                            cooldown > 0
                                ? "bg-neutral-800 text-neutral-500 cursor-not-allowed"
                                : "bg-neutral-800 hover:bg-neutral-700 text-white border border-neutral-700"
                        }`}
                    >
                        <Bell className={`w-4 h-4 text-amber-400 ${cooldown > 0 ? "" : "animate-bounce"}`} />
                        <span>{cooldown > 0 ? `${cooldown}s` : "Ofitsiant"}</span>
                    </button>

                    {/* 2. Mening Hisobim / Chek */}
                    <button
                        onClick={handleOpenBillModal}
                        className="flex-[1.4] py-3 px-3 rounded-2xl font-black text-xs flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 shadow-lg shadow-amber-500/25 transition active:scale-95 border border-amber-300"
                    >
                        <Receipt className="w-4 h-4 shrink-0 text-black" />
                        <span>Mening Hisobim</span>
                    </button>

                    {/* 3. Fikr bildirish */}
                    <button
                        onClick={() => setFeedbackModalOpen(true)}
                        className="flex-1 py-3 px-2 rounded-2xl font-bold text-xs flex flex-col sm:flex-row items-center justify-center gap-1.5 bg-neutral-800 hover:bg-neutral-700 text-white border border-neutral-700 transition active:scale-95"
                    >
                        <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                        <span>Otziv</span>
                    </button>
                </div>
            </div>

            {/* ══════════════════════════════════════════════════ */}
            {/* ── MODAL 1: MENING HISOBIM (JONLI KASSA CHEKI) ── */}
            {/* ══════════════════════════════════════════════════ */}
            {billModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4 animate-in fade-in">
                    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-full max-w-sm max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
                        {/* Header */}
                        <div className="px-5 py-4 bg-neutral-950 border-b border-neutral-800 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                                    <Receipt className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-black text-white text-sm">Stol Hisobi (Chek)</h3>
                                    <p className="text-[11px] text-neutral-400">
                                        Stol #{currentTable || "Noma'lum"} • Jonli buyurtma
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => fetchBill(currentTable)}
                                    disabled={billLoading}
                                    title="Hisobni yangilash"
                                    className="p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-800 transition"
                                >
                                    <RefreshCw className={`w-4 h-4 ${billLoading ? "animate-spin text-amber-400" : ""}`} />
                                </button>
                                <button
                                    onClick={() => setBillModalOpen(false)}
                                    className="p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-800 transition"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Content Body */}
                        <div className="p-4 overflow-y-auto flex-1 space-y-4">
                            {billLoading ? (
                                <div className="py-16 text-center">
                                    <RefreshCw className="w-8 h-8 text-amber-500 animate-spin mx-auto mb-3" />
                                    <p className="text-xs font-bold text-neutral-400">Jonli hisob olinmoqda...</p>
                                </div>
                            ) : !billData?.hasOrder ? (
                                <div className="py-10 px-4 text-center bg-neutral-950 rounded-2xl border border-neutral-800/80">
                                    <div className="w-14 h-14 rounded-2xl bg-neutral-900 border border-neutral-700 flex items-center justify-center mx-auto mb-3 text-neutral-400">
                                        <Receipt className="w-7 h-7 opacity-40" />
                                    </div>
                                    <h4 className="font-bold text-white text-sm">Faol buyurtma topilmadi</h4>
                                    <p className="text-xs text-neutral-400 mt-1 max-w-xs mx-auto">
                                        {billData?.message || `Stol #${currentTable} uchun hozircha ochiq hisob mavjud emas.`}
                                    </p>

                                    <div className="mt-5 flex flex-col gap-2">
                                        <button
                                            onClick={() => {
                                                const newT = prompt("Boshqa stol raqamini kiriting:", currentTable);
                                                if (newT) {
                                                    setCurrentTable(newT);
                                                    fetchBill(newT);
                                                }
                                            }}
                                            className="w-full py-2.5 bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs rounded-xl transition"
                                        >
                                            Boshqa stol raqamini kiritish
                                        </button>

                                        <button
                                            onClick={() => {
                                                setBillModalOpen(false);
                                                setCallModalOpen(true);
                                            }}
                                            className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black text-xs rounded-xl transition"
                                        >
                                            Buyurtma berish uchun ofitsiantni chaqirish
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                /* REALISTIC THERMAL RECEIPT VIEW */
                                <div className="bg-white text-neutral-900 p-5 rounded-2xl shadow-xl font-mono text-xs border border-neutral-200">
                                    {/* Receipt Header */}
                                    <div className="text-center pb-3 border-b border-dashed border-neutral-300">
                                        <h2 className="font-black text-base uppercase tracking-wider text-black">
                                            {billData.restaurant.name}
                                        </h2>
                                        {billData.restaurant.address && (
                                            <p className="text-[10px] text-neutral-600 mt-0.5">{billData.restaurant.address}</p>
                                        )}
                                        {billData.restaurant.phone && (
                                            <p className="text-[10px] text-neutral-600">Tel: {billData.restaurant.phone}</p>
                                        )}
                                    </div>

                                    {/* Receipt Meta */}
                                    <div className="py-2.5 border-b border-dashed border-neutral-300 flex justify-between text-[11px] text-neutral-700">
                                        <div>
                                            <p className="font-bold text-black">STOL № {billData.table?.number}</p>
                                            <p className="text-[10px]">Ofitsiant: {billData.table?.waiter || "Biriktirilgan"}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] text-neutral-500">
                                                {new Date(billData.orderTime || Date.now()).toLocaleTimeString("uz-UZ", {
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                })}
                                            </p>
                                            <p className="text-[9px] text-neutral-400">{billData.receiptNumber}</p>
                                        </div>
                                    </div>

                                    {/* Receipt Items */}
                                    <div className="py-3 border-b border-dashed border-neutral-300 space-y-2">
                                        <div className="flex justify-between font-bold text-[10px] text-neutral-500 uppercase">
                                            <span>Nomi & Miqdori</span>
                                            <span>Summa</span>
                                        </div>

                                        {(billData.items || []).map((it, idx) => (
                                            <div key={idx} className="flex justify-between items-start gap-2 text-xs">
                                                <div className="flex-1">
                                                    <p className="font-bold text-neutral-900 leading-tight">{it.name}</p>
                                                    <p className="text-[10px] text-neutral-500">
                                                        {it.qty} x {it.price.toLocaleString("uz-UZ")} so'm
                                                    </p>
                                                </div>
                                                <span className="font-black text-neutral-900 shrink-0">
                                                    {it.total.toLocaleString("uz-UZ")}
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Receipt Calculations */}
                                    <div className="pt-3 pb-2 space-y-1 text-xs">
                                        <div className="flex justify-between text-neutral-600">
                                            <span>Taomlar jami:</span>
                                            <span className="font-semibold">{(billData.subtotal || 0).toLocaleString("uz-UZ")} so'm</span>
                                        </div>

                                        {(billData.serviceFeePct || 0) > 0 && (
                                            <div className="flex justify-between text-neutral-600">
                                                <span>Xizmat haqi ({billData.serviceFeePct}%):</span>
                                                <span className="font-semibold">
                                                    {(billData.serviceFeeAmount || 0).toLocaleString("uz-UZ")} so'm
                                                </span>
                                            </div>
                                        )}

                                        <div className="pt-2 border-t-2 border-black flex justify-between items-baseline font-black text-sm text-black">
                                            <span>JAMI TO'LOV:</span>
                                            <span className="text-base text-black">
                                                {(billData.grandTotal || 0).toLocaleString("uz-UZ")} so'm
                                            </span>
                                        </div>
                                    </div>

                                    {/* Notice */}
                                    <div className="mt-4 pt-3 border-t border-dashed border-neutral-300 text-center text-[10px] text-neutral-500 space-y-1">
                                        <p className="font-bold text-neutral-700">To'lovni kassada yoki ofitsiant orqali amalga oshiring</p>
                                        <p>Xaridingiz uchun tashakkur!</p>
                                    </div>

                                    {/* Barcode decorative */}
                                    <div className="mt-3 flex justify-center items-center gap-1 opacity-40">
                                        {Array.from({ length: 28 }).map((_, i) => (
                                            <div
                                                key={i}
                                                className="bg-black h-6"
                                                style={{ width: i % 3 === 0 ? "3px" : i % 2 === 0 ? "1px" : "2px" }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer button */}
                        <div className="p-4 bg-neutral-950 border-t border-neutral-800">
                            <button
                                onClick={() => setBillModalOpen(false)}
                                className="w-full py-3 bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs rounded-2xl transition"
                            >
                                Yopish
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════ */}
            {/* ── MODAL 2: FIKR VA BAHOLASH (OTZIV) ───────────── */}
            {/* ══════════════════════════════════════════════════ */}
            {feedbackModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4 animate-in fade-in">
                    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden">
                        {/* Header */}
                        <div
                            className="px-6 pt-6 pb-6 text-white relative"
                            style={{
                                background: `linear-gradient(135deg, ${themeColor} 0%, #170509 100%)`,
                            }}
                        >
                            <button
                                onClick={() => setFeedbackModalOpen(false)}
                                className="absolute top-4 right-4 text-white/70 hover:text-white"
                            >
                                <X className="w-5 h-5" />
                            </button>
                            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center mb-3 border border-white/20">
                                <Star className="w-6 h-6 text-amber-300 fill-amber-300" />
                            </div>
                            <h2 className="text-lg font-black">Restoran uchun Fikr & Baho</h2>
                            <p className="text-xs text-amber-200/80 mt-1">
                                {currentTable ? `Stol #${currentTable} mehmomi sifatida o'z fikringizni bildiring` : "Fikringiz biz uchun juda qadrli!"}
                            </p>
                        </div>

                        {feedbackSuccess ? (
                            <div className="p-8 text-center space-y-3">
                                <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto">
                                    <Check className="w-8 h-8" />
                                </div>
                                <h3 className="text-base font-black text-white">Katta rahmat!</h3>
                                <p className="text-xs text-neutral-400">Mulohazangiz restoran ma'muriyatiga yetkazildi.</p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmitFeedback} className="p-5 space-y-4">
                                {/* Star Rating */}
                                <div className="text-center py-2">
                                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                                        Xizmat ko'rsatish darajasi
                                    </label>
                                    <div className="flex justify-center items-center gap-2">
                                        {[1, 2, 3, 4, 5].map(star => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => setFeedbackRating(star)}
                                                className="p-1 transition-transform hover:scale-110 active:scale-95"
                                            >
                                                <Star
                                                    className={`w-8 h-8 ${
                                                        star <= feedbackRating
                                                            ? "text-amber-400 fill-amber-400"
                                                            : "text-neutral-700 fill-neutral-800"
                                                    }`}
                                                />
                                            </button>
                                        ))}
                                    </div>
                                    <p className="text-xs font-black text-amber-400 mt-2">
                                        {feedbackRating === 5 && "⭐ Juda a'lo darajada!"}
                                        {feedbackRating === 4 && "⭐ Yaxshi, mamnunmiz"}
                                        {feedbackRating === 3 && "⭐ Qoniqarli"}
                                        {feedbackRating === 2 && "⭐ Kamchiliklar bor"}
                                        {feedbackRating === 1 && "⭐ Qoniqarsiz"}
                                    </p>
                                </div>

                                {/* Comment text */}
                                <div>
                                    <label className="block text-xs font-bold text-neutral-400 mb-1.5">
                                        Fikr yoki taklifingiz:
                                    </label>
                                    <textarea
                                        rows={3}
                                        required
                                        placeholder="Taomlar ta'mi, xizmat ko'rsatish yoki umumiy taassurot..."
                                        value={feedbackComment}
                                        onChange={e => setFeedbackComment(e.target.value)}
                                        className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl p-3 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-amber-400 transition"
                                    />
                                </div>

                                {/* Optional Name & Phone */}
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-[11px] font-bold text-neutral-400 mb-1">
                                            Ismingiz (ixtiyoriy):
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Masalan: Sardor"
                                            value={feedbackName}
                                            onChange={e => setFeedbackName(e.target.value)}
                                            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-amber-400"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold text-neutral-400 mb-1">
                                            Telefon (ixtiyoriy):
                                        </label>
                                        <input
                                            type="tel"
                                            placeholder="+998"
                                            value={feedbackPhone}
                                            onChange={e => setFeedbackPhone(e.target.value)}
                                            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-amber-400"
                                        />
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setFeedbackModalOpen(false)}
                                        className="flex-1 py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold rounded-2xl transition"
                                    >
                                        Bekor qilish
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submittingFeedback || (!feedbackComment.trim() && feedbackRating === 0)}
                                        className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 text-xs font-black rounded-2xl shadow-lg transition disabled:opacity-50"
                                    >
                                        {submittingFeedback ? "Yuborilmoqda..." : "Yuborish"}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════ */}
            {/* ── MODAL 3: OFITSIANTNI CHAQIRISH ──────────────── */}
            {/* ══════════════════════════════════════════════════ */}
            {callModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4 animate-in fade-in">
                    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden">
                        <div
                            className="px-6 pt-6 pb-6 text-white relative"
                            style={{
                                background: `linear-gradient(135deg, ${themeColor} 0%, #170509 100%)`,
                            }}
                        >
                            <button
                                onClick={() => setCallModalOpen(false)}
                                className="absolute top-4 right-4 text-white/70 hover:text-white"
                            >
                                <X className="w-5 h-5" />
                            </button>
                            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center mb-3 border border-white/20">
                                <Bell className="w-6 h-6 text-amber-300" />
                            </div>
                            <h2 className="text-lg font-black">Ofitsiantni chaqirasizmi?</h2>
                            <p className="text-xs text-amber-200/80 mt-1">
                                {currentTable
                                    ? `Stol #${currentTable} uchun navbatchi ofitsiantga darhol xabarnoma yuboriladi.`
                                    : "Ofitsiantga xabarnoma yuboriladi."}
                            </p>
                        </div>

                        <div className="p-5 space-y-4">
                            {!currentTable && (
                                <div>
                                    <label className="block text-xs font-bold text-neutral-400 mb-1.5">
                                        Stol raqami:
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Masalan: 12"
                                        value={callNote}
                                        onChange={e => setCallNote(e.target.value)}
                                        className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2.5 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-amber-400"
                                    />
                                </div>
                            )}

                            <div className="flex gap-2">
                                <button
                                    onClick={() => setCallModalOpen(false)}
                                    className="flex-1 py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold rounded-2xl transition"
                                >
                                    Bekor qilish
                                </button>
                                <button
                                    onClick={handleCallWaiter}
                                    disabled={callingWaiter}
                                    className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 text-xs font-black rounded-2xl flex items-center justify-center gap-1.5 shadow-lg transition"
                                >
                                    {callingWaiter ? (
                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <>
                                            <span>Chaqirish</span>
                                            <ChevronRight className="w-4 h-4" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════ */}
            {/* ── MODAL 4: TAOM TAFSILOTLARI (DETAIL DRAWER) ──── */}
            {/* ══════════════════════════════════════════════════ */}
            {selectedProduct && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-4 animate-in fade-in">
                    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl w-full max-w-sm max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
                        {/* Big Image */}
                        <div className="relative aspect-[4/3] bg-neutral-950 flex items-center justify-center overflow-hidden border-b border-neutral-800">
                            {selectedProduct.image ? (
                                <img
                                    src={selectedProduct.image}
                                    alt={selectedProduct.name}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <Utensils className="w-16 h-16 text-amber-400/40" />
                            )}
                            <button
                                onClick={() => setSelectedProduct(null)}
                                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white hover:bg-black"
                            >
                                <X className="w-5 h-5" />
                            </button>
                            <span className="absolute bottom-3 left-3 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-amber-300 border border-amber-400/30">
                                {selectedProduct.category}
                            </span>
                        </div>

                        {/* Content */}
                        <div className="p-5 flex-1 overflow-y-auto space-y-3">
                            <div className="flex justify-between items-baseline gap-2">
                                <h3 className="text-lg font-black text-white leading-tight">{selectedProduct.name}</h3>
                                <div className="text-right shrink-0">
                                    <span className="text-base font-black text-amber-400">
                                        {formatPrice(selectedProduct.sellingPrice)}
                                    </span>
                                    {selectedProduct.unit && (
                                        <p className="text-[10px] text-neutral-400">/ {selectedProduct.unit}</p>
                                    )}
                                </div>
                            </div>

                            {selectedProduct.description ? (
                                <p className="text-xs text-neutral-300 leading-relaxed bg-neutral-950 p-3 rounded-2xl border border-neutral-800">
                                    {selectedProduct.description}
                                </p>
                            ) : (
                                <p className="text-xs text-neutral-400 leading-relaxed bg-neutral-950 p-3 rounded-2xl border border-neutral-800">
                                    Ushbu taom yangi va sara masalliqlardan buyurtma asosida mohir oshpazlarimiz tomonidan tayyorlanadi.
                                </p>
                            )}

                            <div className="p-3 bg-neutral-950/80 rounded-2xl border border-neutral-800/80 flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
                                    <Sparkles className="w-4 h-4" />
                                </div>
                                <p className="text-[11px] text-neutral-400 leading-tight">
                                    Buyurtma berish uchun ofitsiantni chaqirishingiz mumkin.
                                </p>
                            </div>
                        </div>

                        {/* Footer button */}
                        <div className="p-4 bg-neutral-950 border-t border-neutral-800 flex gap-2">
                            <button
                                onClick={() => setSelectedProduct(null)}
                                className="flex-1 py-3 bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs rounded-2xl transition"
                            >
                                Yopish
                            </button>
                            <button
                                onClick={() => {
                                    setSelectedProduct(null);
                                    setCallModalOpen(true);
                                }}
                                className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black text-xs rounded-2xl flex items-center justify-center gap-1.5 shadow-lg transition"
                            >
                                <Bell className="w-4 h-4" />
                                <span>Ofitsiantni chaqirish</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
