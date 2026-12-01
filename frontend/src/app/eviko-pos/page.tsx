"use client";

import { useState, useEffect, useMemo, useCallback, memo, createContext, useContext, useRef } from "react";
import { useRouter } from "next/navigation";
import {
    UtensilsCrossed, Package, Bike, Users, Clock, Loader,
    Plus, Minus, Receipt, X, CreditCard, Banknote, Smartphone,
    Search, CheckCircle, Check, RefreshCw, Printer, RotateCcw,
    ShoppingBag, Lock, Phone, MapPin, User, Calendar,
    Sun, Moon, ChevronLeft, TrendingUp, BarChart2, ImageIcon,
    Wifi, QrCode, Copy
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

// POS Backgrounds
const POS_BACKGROUNDS = [
    { id: "default", value: "", name: "Standart (Bo'sh)", type: "color" },
    { id: "c1", value: "#0f172a", name: "To'q ko'k", type: "color" },
    { id: "c2", value: "#1c1917", name: "To'q jigarrang", type: "color" },
    { id: "c3", value: "#000000", name: "Qora", type: "color" },
    { id: "c4", value: "#ffffff", name: "Oq", type: "color" },
    { id: "c5", value: "#0ea5e9", name: "Havorang", type: "color" },
    { id: "c6", value: "#10b981", name: "Yashil", type: "color" },
    { id: "c7", value: "#ef4444", name: "Qizil", type: "color" },
    { id: "c8", value: "#8b5cf6", name: "Binafsha", type: "color" },
    { id: "i1", value: "https://images.unsplash.com/photo-1550989460-0adf9ea622e2?q=80&w=1920&auto=format&fit=crop", name: "Restoran 1", type: "image" },
    { id: "i2", value: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1920&auto=format&fit=crop", name: "Restoran 2", type: "image" },
    { id: "i3", value: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1920&auto=format&fit=crop", name: "Oshxona", type: "image" },
    { id: "i4", value: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1920&auto=format&fit=crop", name: "Taom", type: "image" },
    { id: "i5", value: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1920&auto=format&fit=crop", name: "Abstrakt 1", type: "image" },
    { id: "i6", value: "https://images.unsplash.com/photo-1600565193334-c7746241b714?q=80&w=1920&auto=format&fit=crop", name: "Abstrakt 2", type: "image" },
    { id: "i7", value: "https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=1920&auto=format&fit=crop", name: "Arxitektura", type: "image" },
    { id: "i8", value: "https://images.unsplash.com/photo-1505934333218-8fe9d9c878ee?q=80&w=1920&auto=format&fit=crop", name: "Kafe 1", type: "image" },
    { id: "i9", value: "https://images.unsplash.com/photo-1525610553991-2bede1a236e2?q=80&w=1920&auto=format&fit=crop", name: "Kafe 2", type: "image" },
    { id: "i10", value: "https://images.unsplash.com/photo-1495474472200-cce190af1d03?q=80&w=1920&auto=format&fit=crop", name: "Kofe", type: "image" },
];
import { useStore, SmartTable } from "@/lib/store";
import { PhoneInput } from "@/components/ui/PhoneInput";

import LockScreensaver from "./LockScreensaver";
import MinimizeButton from "./MinimizeButton";
import ReceiptsRefundModal from "./ReceiptsRefundModal";
import {
    saveMasterCache,
    getMasterCache,
    addOfflineOrder,
    getPendingOrdersCount,
    getPendingOfflineOrders,
    markOfflineOrdersSynced,
    clearSyncedOfflineOrders,
} from "@/lib/offlineStorage";

const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const fmtSec = () => new Date().toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const fmtDate = () => new Date().toLocaleDateString("uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric" });

// ─── i18n ───────────────────────────────────────────────────────────────────────
type Lang = "uz" | "ru";
const T: Record<string, Record<Lang, string>> = {
    search:         { uz: "Taom qidirish...",       ru: "Поиск блюд..." },
    all:            { uz: "Barchasi",                ru: "Все" },
    notFound:       { uz: "Taom topilmadi",          ru: "Блюдо не найдено" },
    total:          { uz: "Jami",                    ru: "Итого" },
    confirm:        { uz: "Tasdiqlash",              ru: "Подтвердить" },
    pay:            { uz: "To'lov qilish",           ru: "Оплатить" },
    cash:           { uz: "Naqd",                    ru: "Наличные" },
    card:           { uz: "Karta",                   ru: "Карта" },
    given:          { uz: "Berilgan pul",             ru: "Получено" },
    change:         { uz: "Qaytim",                  ru: "Сдача" },
    sending:        { uz: "Yuborilmoqda...",         ru: "Отправка..." },
    newOrder:       { uz: "Yangi zakaz",             ru: "Новый заказ" },
    pending:        { uz: "Kutilmoqda",              ru: "В ожидании" },
    done:           { uz: "Tayyor",                  ru: "Готово" },
    delivered:      { uz: "Yetkazildi",             ru: "Доставлено" },
    delivering:     { uz: "Yetkazilmoqda",          ru: "Доставляется" },
    orderItems:     { uz: "Buyurtma tarkibi",        ru: "Состав заказа" },
    nameLabel:      { uz: "Ismi",                   ru: "Имя" },
    phoneLabel:     { uz: "Telefon",                ru: "Телефон" },
    addrLabel:      { uz: "Manzil",                 ru: "Адрес" },
    noName:         { uz: "Mijoz ismi kiritilmagan", ru: "Имя не указано" },
    customer:       { uz: "Mijoz",                  ru: "Клиент" },
    cancel:         { uz: "Bekor",                  ru: "Отмена" },
    add:            { uz: "Qo'shish",               ru: "Добавить" },
    addMore:        { uz: "Taom qo'shish",          ru: "Добавить блюдо" },
    tablesLabel:    { uz: "Na stol",                ru: "На стол" },
    takeawayLabel:  { uz: "Olib ketish",            ru: "С собой" },
    deliveryLabel:  { uz: "Yetkazib berish",        ru: "Доставка" },
    reserveLabel:   { uz: "Bronlash",               ru: "Бронь" },
    noTables:       { uz: "Stollar topilmadi",      ru: "Столы не найдены" },
    noTablesHint:   { uz: "Admin panelda stol va joy qo'shing", ru: "Добавьте столы в панели администратора" },
    refresh:        { uz: "Yangilash",              ru: "Обновить" },
    free:           { uz: "Bo'sh",                  ru: "Свободен" },
    busy:           { uz: "Band",                   ru: "Занят" },
    bill:           { uz: "Hisob",                  ru: "Счёт" },
    comment:        { uz: "Kommentariya",           ru: "Комментарий" },
    tip:            { uz: "Tip",                    ru: "Чаевые" },
    receipt:        { uz: "Chek",                   ru: "Чек" },
    reservation:    { uz: "Bronlash",               ru: "Бронирование" },
    comingSoon:     { uz: "Tez orada qo'shiladi",  ru: "Скоро будет добавлено" },
    withService:    { uz: "Jami (10% xizmat bilan)", ru: "Итого (с 10% сервисным сбором)" },
    entering:       { uz: "Kirish yo'li",           ru: "Выходить" },
    qtyEnter:       { uz: "Miqdor kiriting...",     ru: "Введите количество..." },
    price:          { uz: "Narx",                   ru: "Цена" },
    orderConfirmed: { uz: "Zakaz qabul qilindi! ✅", ru: "Заказ принят! ✅" },
    uiStyle:        { uz: "Interfeys uslubi",        ru: "Стиль интерфейса" },
    classicMode:    { uz: "Klassik rejim",          ru: "Классический режим" },
    standardMode:   { uz: "Oddiy rejim",            ru: "Обычный режим" },
    nightMode:      { uz: "Tungi rejim",            ru: "Ночной режим" },
    dayMode:        { uz: "Kunduzgi rejim",         ru: "Дневной режим" },
    dailyReport:    { uz: "Kunlik otchot (Hisobot)",ru: "Дневной отчет" },
    refundReceipts: { uz: "Cheklar & Qaytaruv (Vozvrat)", ru: "Чеки и возврат" },
    openShift:      { uz: "Smenani ochish",         ru: "Открыть смену" },
    closeShift:     { uz: "Smenani yopish (Z-Otchyot)", ru: "Закрыть смену (Z-отчет)" },
    myOrders:       { uz: "Mening buyurtmalarim (Zakazlar)", ru: "Мои заказы" },
    printerSettings:{ uz: "Printer sozlamalari",    ru: "Настройки принтера" },
    techSupport:    { uz: "Tex yordam",             ru: "Техподдержка" },
    changeBg:       { uz: "Orqa fonni tanlash",     ru: "Выбор фона" },
};
const t = (key: string, lang: Lang) => T[key]?.[lang] ?? T[key]?.uz ?? key;

// ─── Pos Settings Context ────────────────────────────────────────────────────────
export type PosUiMode = "classic" | "rkeeper";
interface PosCtx { lang: Lang; dark: boolean; uiMode: PosUiMode; setUiMode: (m: PosUiMode) => void; }
const PosCtx = createContext<PosCtx>({ lang: "uz", dark: false, uiMode: "rkeeper", setUiMode: () => {} });
const usePos = () => useContext(PosCtx);

// ─── Theme helpers ────────────────────────────────────────────────────────────────
const th = {
    bg:        (d: boolean) => d ? "bg-gradient-to-br from-slate-900 to-blue-950 text-slate-100" : "bg-slate-50 text-slate-800",
    card:      (d: boolean) => d ? "bg-slate-900/60 backdrop-blur-md border border-white/5 shadow-xl shadow-black/20 text-white" : "bg-white/80 backdrop-blur-md border border-slate-200 shadow-sm text-slate-800",
    header:    (d: boolean) => d ? "bg-slate-950 border-slate-800" : "bg-white/90 backdrop-blur-md border-slate-200 z-30",
    input:     (d: boolean) => d ? "bg-slate-800/80 text-white placeholder-slate-500 border border-white/5 focus:border-sky-500 focus:ring-1 focus:ring-sky-500" : "bg-white/80 text-[#0078d7] placeholder-slate-400 border border-transparent focus:border-white focus:ring-2 focus:ring-white/50",
    sub:       (d: boolean) => d ? "text-slate-300" : "text-slate-500",
    tabInact:  (d: boolean) => d ? "bg-slate-800 text-slate-100 hover:bg-slate-700 font-bold border border-slate-700" : "bg-slate-100/80 backdrop-blur-sm text-slate-900 hover:bg-slate-200 font-bold shadow-sm",
    panel:     (d: boolean) => d ? "bg-[#080f1c] backdrop-blur-xl text-slate-100" : "bg-sky-50/70 backdrop-blur-xl text-slate-800",
    row:       (d: boolean) => d ? "bg-white/5" : "bg-slate-50/60",
    border:    (d: boolean) => d ? "border-white/10 transition-colors" : "border-slate-200 transition-colors",
    label:     (d: boolean) => d ? "text-slate-100" : "text-slate-800 font-bold",
};

// ─── Print yuborish: Electron'da LOKAL serverga, aks holda HTTP ───────────────────────────
// Online rejimda POS UI VPS'dan yuklanadi, lekin EXE ichida lokal Next.js server (127.0.0.1)
// fonda ishlab turadi va printer bilan bitta LAN'da. `ipcAPI.localPrint` bridge mavjud bo'lsa
// chekni o'sha lokal serverga yuboramiz → u to'g'ridan-to'g'ri TCP bilan printerga chiqaradi,
// bulutga umuman chiqmaydi (VPS round-trip yo'q → chek deyarli darhol chiqadi).
// Bridge yo'q yoki lokal server hali tayyor emas bo'lsa — odatdagi /api/eviko/print ga fallback.
async function sendPrintJob(
    payload: Record<string, unknown>,
    headers: Record<string, string>,
): Promise<{ ok: boolean; error?: string }> {
    const bridge = (typeof window !== "undefined")
        ? ((window as any).ipcAPI?.localPrint as ((job: unknown) => Promise<any>) | undefined)
        : undefined;
    if (bridge) {
        try {
            const r = await bridge(payload);
            if (r && r.success) return { ok: true };
            // fallback:true → lokal server tayyor emas/ulanib bo'lmadi → HTTP'ga o'tamiz.
            // Aks holda (haqiqiy printer xatosi) qayta urinmaymiz — dublikat chek bo'lmasin.
            if (!r || !r.fallback) return { ok: false, error: r?.error };
        } catch {
            /* bridge ishlamadi → pastdagi HTTP fallback */
        }
    }
    try {
        const res = await fetch("/api/eviko/print", { method: "POST", headers, body: JSON.stringify(payload) });
        const ok = res.ok && await res.json().then((d: any) => d?.success).catch(() => false);
        return { ok, error: ok ? undefined : "print failed" };
    } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
}

// ─── Kitchen Auto-Print Shared Function ──────────────────────────────────────────────────
const printKitchenReceipt = async (items: {item:any; qty:number}[], tableName: string, authToken?: string) => {
    try {
        const printerGroups: Record<string, { items: typeof items; port: number }> = {};
        items.forEach(c => {
            const ip = (c.item as any).printerIp;
            const port = (c.item as any).printerPort || 9100;
            if (ip) {
                if (!printerGroups[ip]) printerGroups[ip] = { items: [], port };
                printerGroups[ip].items.push(c);
            }
        });
        const now = new Date();
        const timeStr = String(now.getHours()).padStart(2,"0") + ":" + String(now.getMinutes()).padStart(2,"0");
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (authToken) hdrs["Authorization"] = "Bearer " + authToken;

        if (Object.keys(printerGroups).length > 0) {
            for (const [printerIp, group] of Object.entries(printerGroups)) {
                sendPrintJob({
                    printerIp, port: group.port, receiptType: "kitchen", tableName, time: timeStr,
                    items: group.items.filter((c: any) => c && c.item).map((c: any) => ({ name: c.item.name, qty: c.qty, price: c.item.price, unit: c.item.unit })),
                    total: group.items.reduce((s, c) => s + c.item.price * c.qty, 0),
                }, hdrs).catch((e: any) => console.warn("[Kitchen Print]", printerIp, e));
            }
        } else {
            // FALLBACK: item.printerIp yoq - bazadan oshxona printerini qidirish
            const res = await fetch("/api/eviko/printers").catch(() => null);
            if (res && res.ok) {
                const data = await res.json().catch(() => []);
                const kp = Array.isArray(data)
                    ? (data.find((p: any) => p.role === "kitchen") || data.find((p: any) => p.role === "bar"))
                    : null;
                if (kp && kp.ipAddress) {
                    sendPrintJob({
                        printerIp: kp.ipAddress, port: kp.port || 9100,
                        receiptType: "kitchen", tableName, time: timeStr,
                        items: items.filter((c: any) => c && c.item).map((c: any) => ({ name: c.item.name, qty: c.qty, price: c.item.price, unit: c.item.unit })),
                        total: items.reduce((s, c) => s + c.item.price * c.qty, 0),
                    }, hdrs).catch((e: any) => console.warn("[Kitchen Fallback]", kp.ipAddress, e));
                }
            }
        }
    } catch {}
}


// ─── Pay Modal ─────────────────────────────────────────────────────────────────
interface MenuItem { id: string; name: string; categoryId: string; price: number; inStock: boolean; image?: string | null; stock?: number; unit?: string; printerIp?: string | null; isSetMenu?: boolean; modifiers?: any[]; barcode?: string | null; }
interface MenuCategory { id: string; name: string; }
interface CartItem { item: MenuItem; qty: number; selectedModifiers?: Record<string, any>; isSaboy?: boolean; shotId?: number; }

// ─── Multi-Shot (Split Bill) ──────────────────────────────────────────────────
interface Shot { id: number; label: string; cart: CartItem[]; isPaid: boolean; paymentMethod?: string; }
interface TableShotState { shots: Shot[]; activeShot: number; }

// Helper functions for payment methods
function getPaymentMethodIcon(name: string, type?: string) {
    const n = (name || "").toLowerCase();
    const t = (type || "").toLowerCase();
    if (t === "debt" || n.includes("qarz") || n.includes("nasiya")) return Users;
    if (t === "cash" || n.includes("naqd") || n.includes("cash") || n.includes("pul")) return Banknote;
    if (n.includes("click") || n.includes("payme") || n.includes("uzum") || n.includes("app") || n.includes("phone") || n.includes("qr")) return Smartphone;
    return CreditCard;
}

function checkIsCashMethod(name: string, type?: string) {
    const n = (name || "").toLowerCase();
    const t = (type || "").toLowerCase();
    return t === "cash" || n.includes("naqd") || n === "cash";
}

function checkIsDebtMethod(name: string, type?: string) {
    const n = (name || "").toLowerCase();
    const t = (type || "").toLowerCase();
    return t === "debt" || n.includes("qarz") || n.includes("nasiya");
}

function PayModal({ total, onPay, onClose, loading, servicePct = 0, canPayCash = true, canPayCard = true, canPayDebt = true }: { total: number; onPay: (m: string, customerId?: string, payments?: {method: string; amount: number}[]) => void; onClose: () => void; loading: boolean; servicePct?: number; canPayCash?: boolean; canPayCard?: boolean; canPayDebt?: boolean }) {
    const { lang, dark } = usePos();

    // Payment methods derived STRICTLY from Admin Panel settings
    const configuredList = _menuCache?.paymentMethods;
    const METHODS = useMemo(() => {
        let list;
        if (Array.isArray(configuredList) && configuredList.length > 0) {
            list = configuredList.map((m: any) => ({
                id: m.id || m.name,
                label: m.name,
                icon: getPaymentMethodIcon(m.name, m.type),
                isCash: checkIsCashMethod(m.name, m.type),
                isDebt: checkIsDebtMethod(m.name, m.type),
            }));
        } else {
            list = [
                { id: "cash", label: "Naqd", icon: Banknote, isCash: true, isDebt: false },
                { id: "card", label: "Plastik karta", icon: CreditCard, isCash: false, isDebt: false },
                { id: "qarz", label: "Qarzga yopish", icon: Users, isCash: false, isDebt: true },
            ];
        }
        // Kassir ruxsatiga qarab filterlash
        return list.filter(m => {
            if (m.isCash) return canPayCash;
            if (m.isDebt) return canPayDebt;
            return canPayCard; // karta va boshqalar
        });
    }, [configuredList, canPayCash, canPayCard, canPayDebt]);

    const MIX_METHODS = METHODS;

    const [method, setMethod] = useState<string>(() => METHODS[0]?.id || "");

    useEffect(() => {
        if (METHODS.length > 0 && !METHODS.some(m => m.id === method)) {
            setMethod(METHODS[0].id);
        }
    }, [METHODS, method]);

    const hasAllowedMethods = METHODS.length > 0;
    const activeMethodObj = METHODS.find(m => m.id === method) || METHODS[0] || { id: "", label: "", icon: Banknote, isCash: false, isDebt: false };
    const isCurrentCash = hasAllowedMethods && Boolean(activeMethodObj.isCash);
    const isCurrentDebt = hasAllowedMethods && Boolean(activeMethodObj.isDebt);

    const [given, setGiven] = useState("");
    const [mixedMode, setMixedMode] = useState(false);
    const [mixPayments, setMixPayments] = useState<{method: string; amount: string}[]>(() => {
        const first = METHODS[0]?.id || "";
        const second = METHODS[1]?.id || first;
        return [
            { method: first, amount: "" },
            { method: second, amount: "" },
        ];
    });

    useEffect(() => {
        if (METHODS.length < 2 && mixedMode) setMixedMode(false);
        if (METHODS.length > 0) {
            setMixPayments(prev => prev.map((p, idx) =>
                METHODS.some(m => m.id === p.method)
                    ? p
                    : { ...p, method: (METHODS[idx] || METHODS[0]).id }
            ));
        }
    }, [METHODS, mixedMode]);
    
    // Qarz states
    const [customers, setCustomers] = useState<any[]>([]);
    const [searchCust, setSearchCust] = useState("");
    const [selCustId, setSelCustId] = useState("");
    const [showAddCust, setShowAddCust] = useState(false);
    const [newCustName, setNewCustName] = useState("");
    const [newCustPhone, setNewCustPhone] = useState("");
    const [loadingCust, setLoadingCust] = useState(false);

    useEffect(() => {
        const token = useStore.getState().kassirSession?.token || useStore.getState().deviceSession?.token;
        const headers: HeadersInit = token ? { "Authorization": `Bearer ${token}` } : {};
        fetch("/api/customers", { headers }).then(r => r.json()).then(d => setCustomers(d.customers || [])).catch(() => {});
    }, []);

    const handleCreateCustomer = async () => {
        if (!newCustName) return;
        setLoadingCust(true);
        try {
            const token = useStore.getState().kassirSession?.token || useStore.getState().deviceSession?.token;
            const headers: HeadersInit = { "Content-Type": "application/json" };
            if (token) headers["Authorization"] = `Bearer ${token}`;
            const r = await fetch("/api/customers", {
                method: "POST", headers,
                body: JSON.stringify({ name: newCustName, phone: newCustPhone })
            });
            const d = await r.json();
            if (d.success) {
                setCustomers([{id: d.customer.id, name: newCustName, phone: newCustPhone}, ...customers]);
                setSelCustId(d.customer.id);
                setShowAddCust(false);
                setNewCustName("");
                setNewCustPhone("");
            }
        } finally { setLoadingCust(false); }
    };

    const grand = Math.round(total * (1 + servicePct / 100));
    const change = isCurrentCash ? Math.max(0, Number(given.replace(/\s/g, "")) - grand) : 0;

    // Mixed mode calculations
    const mixTotal = mixPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const mixRemaining = grand - mixTotal;
    const mixChange = Math.max(0, mixTotal - grand);
    const mixHasDebt = mixPayments.some(p => METHODS.find(item => item.id === p.method)?.isDebt);

    const canPay = !loading && hasAllowedMethods && (
        (isCurrentDebt || (mixedMode && mixHasDebt)) ? selCustId !== "" : true
    ) && (
        mixedMode
            ? mixRemaining <= 0
            : (isCurrentCash ? Number(given.replace(/\s/g, "")) >= grand : true)
    );

    const QUICK = [50000, 100000, 200000, 500000];
    const filteredCust = customers.filter(c => c.name.toLowerCase().includes(searchCust.toLowerCase()) || (c.phone && c.phone.includes(searchCust)));

    const handleConfirm = () => {
        if (!hasAllowedMethods) return;
        if (mixedMode) {
            const payments = mixPayments
                .filter(p => Number(p.amount) > 0)
                .map(p => {
                    const found = METHODS.find(m => m.id === p.method);
                    return {
                        method: found?.label || p.method,
                        amount: Number(p.amount),
                        isDebt: Boolean(found?.isDebt)
                    };
                });
            // Primary method = largest payment
            const primary = [...payments].sort((a, b) => b.amount - a.amount)[0]?.method || activeMethodObj.label;
            onPay(primary, selCustId || undefined, payments);
        } else {
            onPay(activeMethodObj.label, selCustId || undefined);
        }
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
            <div className={`w-full max-w-lg rounded-[28px] shadow-2xl overflow-hidden border flex flex-col ${dark ? "bg-[#0f172a] border-slate-800" : "bg-white border-slate-100"}`}>
                
                {/* ─── PREMIUM HEADER & TOTAL DISPLAY ─── */}
                <div className="relative px-8 pt-8 pb-6">
                    <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                        {METHODS.length >= 2 && (
                            <button
                                onClick={() => setMixedMode(v => !v)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${mixedMode ? (dark ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30" : "bg-indigo-50 text-indigo-600 border border-indigo-200") : (dark ? "bg-slate-800 text-slate-400 border border-slate-700 hover:text-slate-200" : "bg-gray-100 text-gray-500 border border-gray-200 hover:text-gray-800")}`}
                            >
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                                Aralash
                            </button>
                        )}
                        <button onClick={onClose} disabled={loading} className={`p-1.5 rounded-full transition-colors ${dark ? "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-black"}`}>
                            <X size={18} strokeWidth={2.5}/>
                        </button>
                    </div>

                    <div className="text-center relative z-0">
                        <p className={`text-sm font-semibold tracking-wide uppercase mb-2 ${dark ? "text-slate-400" : "text-gray-400"}`}>
                            To'lov summasi {servicePct > 0 ? `(${servicePct}% xizmat bilan)` : ''}
                        </p>
                        
                        {/* Tepadagi summani bosganda pastga o'tishi */}
                        <div
                            onClick={() => {
                                if (mixedMode) {
                                    if (mixPayments.length > 0) {
                                        const updated = [...mixPayments];
                                        const lastIdx = updated.length - 1;
                                        updated[lastIdx] = { ...updated[lastIdx], amount: String(mixRemaining > 0 ? mixRemaining + (Number(updated[lastIdx].amount) || 0) : grand) };
                                        setMixPayments(updated);
                                    }
                                } else {
                                    setGiven(String(grand));
                                }
                            }}
                            title="To'lov summasini pastga kiritish uchun bosing"
                            className="inline-flex flex-col items-center justify-center cursor-pointer group select-none transition-all duration-200 active:scale-95"
                        >
                            <div className="flex items-baseline justify-center gap-2 group-hover:scale-105 transition-transform duration-150">
                                <span className={`text-[46px] leading-none font-black tracking-tight ${dark ? "text-white group-hover:text-indigo-400" : "text-gray-900 group-hover:text-indigo-600"}`}>
                                    {fmt(grand)}
                                </span>
                                <span className={`text-xl font-bold ${dark ? "text-slate-500 group-hover:text-indigo-400" : "text-gray-400 group-hover:text-indigo-600"}`}>
                                    UZS
                                </span>
                            </div>
                            <span className={`mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full transition-all ${
                                dark 
                                    ? "bg-slate-800/90 text-slate-400 group-hover:bg-indigo-500/20 group-hover:text-indigo-300 border border-slate-700/60" 
                                    : "bg-gray-100 text-gray-500 group-hover:bg-indigo-50 group-hover:text-indigo-600 border border-gray-200"
                            }`}>
                                <svg className="w-3.5 h-3.5 text-indigo-500 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                                </svg>
                                Pastga o'tkazish
                            </span>
                        </div>
                        {mixedMode && mixTotal > 0 && (
                            <div className="mt-4 flex items-center justify-center gap-4 text-sm font-semibold bg-indigo-500/10 py-2 rounded-xl border border-indigo-500/20">
                                <span className={`${mixRemaining > 0 ? (dark ? 'text-amber-400' : 'text-amber-600') : (dark ? 'text-emerald-400' : 'text-emerald-600')}`}>
                                    {mixRemaining > 0 ? `Qoldi: ${fmt(mixRemaining)} UZS` : `✓ To'liq kiritildi`}
                                </span>
                                {mixChange > 0 && <span className={`${dark ? "text-indigo-300" : "text-indigo-600"}`}>Qaytim: {fmt(mixChange)}</span>}
                            </div>
                        )}
                    </div>
                </div>

                {/* ─── DIVIDER ─── */}
                <div className={`mx-8 h-px ${dark ? "bg-gradient-to-r from-transparent via-slate-700 to-transparent" : "bg-gradient-to-r from-transparent via-gray-200 to-transparent"}`} />

                {/* ─── BODY ─── */}
                <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
                    
                    {/* ── ARALASH TO'LOV MODE ── */}
                    {mixedMode ? (
                        <div className="space-y-4">
                            {mixPayments.map((p, i) => {
                                const mInfo = MIX_METHODS.find(m => m.id === p.method) || MIX_METHODS[0];
                                return (
                                    <div key={i} className={`flex items-center gap-3 p-2 rounded-2xl border transition-all ${dark ? "bg-[#1e293b] border-slate-700 focus-within:border-indigo-500/50" : "bg-gray-50 border-gray-200 focus-within:border-indigo-300 focus-within:bg-white focus-within:shadow-sm"}`}>
                                        <select
                                            value={p.method}
                                            onChange={e => {
                                                const updated = [...mixPayments];
                                                updated[i] = { ...updated[i], method: e.target.value };
                                                setMixPayments(updated);
                                            }}
                                            className={`appearance-none font-bold text-sm rounded-xl px-4 py-3 outline-none cursor-pointer border-r ${dark ? "bg-transparent text-slate-200 border-slate-700" : "bg-transparent text-gray-700 border-gray-200"}`}
                                        >
                                            {MIX_METHODS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                                        </select>
                                        <input
                                            type="number"
                                            placeholder="0"
                                            value={p.amount}
                                            onChange={e => {
                                                const updated = [...mixPayments];
                                                updated[i] = { ...updated[i], amount: e.target.value };
                                                setMixPayments(updated);
                                            }}
                                            className={`flex-1 px-3 py-3 bg-transparent text-right font-black text-xl outline-none ${dark ? "text-white placeholder-slate-600" : "text-gray-900 placeholder-gray-300"}`}
                                        />
                                        {i === mixPayments.length - 1 && mixRemaining > 0 && (
                                            <button onClick={() => {
                                                const updated = [...mixPayments];
                                                updated[i] = { ...updated[i], amount: String(mixRemaining + (Number(updated[i].amount) || 0)) };
                                                setMixPayments(updated);
                                            }} className={`mr-2 px-3 py-2 rounded-xl text-xs font-black transition-colors ${dark ? "bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/40" : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"}`}>
                                                Kiritish
                                            </button>
                                        )}
                                        {mixPayments.length > 2 && (
                                            <button onClick={() => setMixPayments(mixPayments.filter((_, idx) => idx !== i))} className="mr-2 p-2 rounded-xl text-red-400 hover:bg-red-500/10">
                                                <X size={16} />
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                            <button
                                onClick={() => setMixPayments([...mixPayments, { method: MIX_METHODS[1]?.id || MIX_METHODS[0]?.id || "", amount: "" }])}
                                className={`w-full py-4 rounded-2xl border-2 border-dashed text-sm font-bold flex items-center justify-center gap-2 transition-all ${dark ? "border-slate-700 text-slate-400 hover:border-indigo-500/50 hover:text-indigo-400 hover:bg-indigo-500/5" : "border-gray-200 text-gray-400 hover:border-indigo-300 hover:text-indigo-500 hover:bg-indigo-50/50"}`}
                            >
                                <Plus size={16}/> Qo'shimcha to'lov turi
                            </button>
                        </div>
                    ) : !hasAllowedMethods ? (
                        <div className={`p-6 rounded-2xl border text-center ${dark ? "bg-rose-950/30 border-rose-800/50 text-rose-300" : "bg-rose-50 border-rose-200 text-rose-700"}`}>
                            <p className="font-black text-base mb-1">To&apos;lov ruxsati yo&apos;q</p>
                            <p className="text-xs opacity-80">Sizga Naqd, Karta yoki Nasiya to&apos;lov usullaridan birortasi ham ruxsat etilmagan. Admin paneldan ruxsat so&apos;rang.</p>
                        </div>
                    ) : (
                        /* ── ODDIY TO'LOV MODE ── */
                        <div className="space-y-6">
                            <div className="grid grid-cols-3 gap-3">
                                {METHODS.map((m, i) => {
                                    const isActive = method === m.id;
                                    const IconComp = m.icon;
                                    return (
                                        <button key={m.id || i} onClick={() => setMethod(m.id)}
                                            className={`relative flex flex-col items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all duration-200 ${isActive ? (dark ? "border-indigo-500 bg-indigo-500/10 shadow-[0_0_20px_rgba(99,102,241,0.15)]" : "border-indigo-500 bg-indigo-50 shadow-[0_4px_20px_rgba(99,102,241,0.15)]") : (dark ? "border-slate-800 bg-[#1e293b] hover:border-slate-600" : "border-gray-100 bg-gray-50 hover:border-gray-300")}`}>
                                            <div className={`p-2 rounded-xl ${isActive ? (dark ? "bg-indigo-500/20 text-indigo-400" : "bg-indigo-100 text-indigo-600") : (dark ? "bg-slate-800 text-slate-400" : "bg-white text-gray-400 shadow-sm")}`}>
                                                <IconComp size={22} strokeWidth={isActive ? 2.5 : 2} />
                                            </div>
                                            <span className={`font-bold text-[13px] text-center line-clamp-1 ${isActive ? (dark ? "text-white" : "text-indigo-900") : (dark ? "text-slate-400" : "text-gray-500")}`}>{m.label}</span>
                                            {isActive && <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-indigo-500 border-2 border-white flex items-center justify-center"><Check size={10} className="text-white" strokeWidth={4}/></div>}
                                        </button>
                                    );
                                })}
                            </div>
                            
                            {isCurrentCash && (
                                <div className="animate-in slide-in-from-bottom-2 duration-300 space-y-4">
                                    <div className="relative">
                                        <div className={`absolute inset-y-0 left-4 flex items-center pointer-events-none ${dark ? "text-slate-500" : "text-gray-400"}`}>
                                            <Banknote size={20} />
                                        </div>
                                        <input type="number" value={given} onChange={e => setGiven(e.target.value)} placeholder="0" autoFocus
                                            className={`w-full border-2 rounded-2xl pl-12 pr-6 py-4 text-3xl font-black text-right outline-none transition-all ${dark ? "bg-[#1e293b] border-slate-700 text-white placeholder-slate-700 focus:border-indigo-500 focus:bg-[#1e293b]" : "bg-gray-50 border-gray-100 text-gray-900 placeholder-gray-300 focus:border-indigo-400 focus:bg-white focus:shadow-[0_4px_20px_rgba(99,102,241,0.05)]"}`} />
                                    </div>
                                    <div className="grid grid-cols-5 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setGiven(String(grand))}
                                            className={`py-2.5 rounded-xl border text-xs font-black transition-all flex items-center justify-center gap-1 ${
                                                Number(given.replace(/\s/g, "")) === grand
                                                    ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-900/30"
                                                    : (dark ? "bg-indigo-500/20 border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/30" : "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100")
                                            }`}
                                            title="To'lov summasini aniq kiritish"
                                        >
                                            ✓ {fmt(grand)}
                                        </button>
                                        {QUICK.map(q => <button key={q} onClick={() => setGiven(String(q))} className={`py-2.5 rounded-xl border text-xs font-bold transition-all ${dark ? "bg-[#1e293b] border-slate-700 text-slate-300 hover:bg-slate-800 hover:border-slate-500" : "bg-white border-gray-100 text-gray-600 shadow-sm hover:border-gray-300 hover:shadow"}`}>{fmt(q)}</button>)}
                                    </div>
                                    {Number(given.replace(/\s/g, "")) > 0 && (
                                        <div className={`flex items-center justify-between p-4 rounded-2xl border animate-in fade-in duration-300 ${dark ? "bg-emerald-500/10 border-emerald-500/20" : "bg-emerald-50 border-emerald-100"}`}>
                                            <p className={`font-semibold text-sm ${dark ? "text-emerald-400" : "text-emerald-600"}`}>Qaytim:</p>
                                            <p className={`text-2xl font-black tracking-tight ${dark ? "text-emerald-300" : "text-emerald-700"}`}>{fmt(change)} <span className="text-sm font-bold opacity-70">UZS</span></p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Mijoz tanlash (qarz uchun) */}
                    {(isCurrentDebt || (mixedMode && mixHasDebt)) && (
                        <div className={`animate-in slide-in-from-bottom-2 duration-300 pt-4 border-t ${dark ? "border-slate-800" : "border-gray-100"}`}>
                            <div className="flex items-center justify-between mb-3">
                                <label className={`text-[11px] font-black uppercase tracking-wider ${dark ? "text-slate-500" : "text-gray-400"}`}>
                                    Qarzni yozish uchun mijoz tanlang (Majburiy)
                                </label>
                                <button onClick={() => setShowAddCust(!showAddCust)} className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition-colors ${dark ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                                    {showAddCust ? "Bekor qilish" : "+ Yangi mijoz"}
                                </button>
                            </div>
                            
                            {showAddCust ? (
                                <div className={`p-4 rounded-2xl border space-y-3 animate-in fade-in zoom-in-95 ${dark ? "bg-[#1e293b] border-slate-700" : "bg-gray-50 border-gray-200"}`}>
                                    <input className={`w-full px-4 py-3 rounded-xl text-sm font-semibold outline-none transition-all ${dark ? "bg-[#0f172a] border border-slate-700 text-white focus:border-indigo-500" : "bg-white border border-gray-200 text-gray-900 focus:border-indigo-400 focus:shadow-sm"}`} placeholder="Mijoz ismi" value={newCustName} onChange={e => setNewCustName(e.target.value)} />
                                    <input className={`w-full px-4 py-3 rounded-xl text-sm font-semibold outline-none transition-all ${dark ? "bg-[#0f172a] border border-slate-700 text-white focus:border-indigo-500" : "bg-white border border-gray-200 text-gray-900 focus:border-indigo-400 focus:shadow-sm"}`} placeholder="Telefon raqami" value={newCustPhone} onChange={e => setNewCustPhone(e.target.value)} />
                                    <button onClick={handleCreateCustomer} disabled={loadingCust} className={`w-full py-3 text-white text-sm font-black rounded-xl transition-all shadow-lg ${dark ? "bg-indigo-600 hover:bg-indigo-500 shadow-indigo-900/50" : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"}`}>{loadingCust ? "Saqlanmoqda..." : "Saqlash va Tanlash"}</button>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <input type="text" placeholder="Ism yoki raqam bo'yicha qidirish..." className={`w-full rounded-2xl px-4 py-3 text-sm font-semibold outline-none transition-all ${dark ? "bg-[#1e293b] border border-slate-700 text-white placeholder-slate-500 focus:border-indigo-500" : "bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-indigo-400 focus:bg-white"}`} value={searchCust} onChange={e => setSearchCust(e.target.value)} />
                                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                                        {filteredCust.length === 0 ? <p className={`text-xs font-semibold text-center py-6 ${dark ? "text-slate-500" : "text-gray-400"}`}>Mijoz topilmadi</p> : filteredCust.map(c => (
                                            <div key={c.id} onClick={() => setSelCustId(c.id)} className={`px-4 py-3 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between ${selCustId === c.id ? (dark ? 'border-indigo-500 bg-indigo-500/10' : 'border-indigo-500 bg-indigo-50') : (dark ? 'border-transparent bg-[#1e293b] hover:border-slate-700' : 'border-transparent bg-gray-50 hover:border-gray-200')}`}>
                                                <p className={`text-sm font-bold ${dark ? "text-white" : "text-gray-900"}`}>{c.name}</p>
                                                <p className={`text-[11px] font-bold px-2 py-1 rounded-md ${dark ? "bg-slate-800 text-slate-400" : "bg-gray-200 text-gray-500"}`}>{c.phone || "No'mer yo'q"}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                
                {/* ─── ACTION FOOTER ─── */}
                <div className={`p-6 pt-0 ${dark ? "" : ""}`}>
                    <button onClick={handleConfirm} disabled={!canPay}
                        className={`group relative w-full py-4 rounded-2xl text-white font-black text-lg flex items-center justify-center gap-3 overflow-hidden transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed ${canPay ? 'active:scale-[0.98]' : ''}`}
                        style={{
                            background: dark 
                                ? (canPay ? "linear-gradient(135deg, #10b981, #059669)" : "#334155") 
                                : (canPay ? "linear-gradient(135deg, #10b981, #059669)" : "#e2e8f0"),
                            boxShadow: canPay ? (dark ? "0 10px 25px -5px rgba(16, 185, 129, 0.3)" : "0 10px 25px -5px rgba(16, 185, 129, 0.4)") : "none"
                        }}
                    >
                        {canPay && <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />}
                        {loading ? (
                            <div className="w-6 h-6 border-[3px] border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                <CheckCircle size={24} className="relative z-10" /> 
                                <span className="relative z-10">
                                    {mixedMode ? `To'lash (${fmt(mixTotal)})` : "To'lovni tasdiqlash"}
                                </span>
                            </>
                        )}
                    </button>
                </div>

            </div>
        </div>
    );
}

const isWeightUnit = (unit?: string) => {
    if (!unit) return false;
    const u = unit.toLowerCase();
    return u.includes('kg') || u.includes('gr') || u.includes('g') || u.includes('litr') || u.includes('l') || u.includes('кг') || u.includes('гр');
};

// ─── Menu cache (module-level, survives tab switches, 30-min TTL) ────────────────
let _menuCache: { items: MenuItem[]; cats: MenuCategory[]; cancelCode?: string; paymentMethods?: any[]; blockSell?: boolean } | null = null;
let _menuCacheAt = 0;
const MENU_CACHE_TTL = 30 * 1000; // 30 soniya — admin panelidan yangi taomlar tezda ko'rinadi

// ─── Ruxsatlarni aniqlash yordamchisi ───────────────────────────────────────────
function getPosPaymentPermissions(sess: any) {
    const rawPerms = sess?.permissions || [];
    const perms: string[] = Array.isArray(rawPerms)
        ? rawPerms
        : (typeof rawPerms === "string" ? (() => { try { return JSON.parse(rawPerms); } catch { return []; } })() : []);
    const isFullAccess = ["Administrator", "Manablog"].includes(sess?.role) || sess?.id === "admin" || !sess;
    return {
        perms,
        isFullAccess,
        canPayCash: isFullAccess || perms.includes("acceptCash"),
        canPayCard: isFullAccess || perms.includes("acceptCard"),
        canPayDebt: isFullAccess || perms.includes("acceptDebt"),
    };
}

// ─── Menu Panel ─────────────────────────────────────────────────────────────────
function MenuPanel({ onConfirm, onPay, kassirPrinterIp, autoPrintReceipt, instantAdd, servicePct = 0, tableName = "Buyurtma", canPayCash: propCanPayCash, canPayCard: propCanPayCard, canPayDebt: propCanPayDebt }: {
    onConfirm: (cart: CartItem[]) => Promise<void>;
    onPay: (cart: CartItem[], method: string, customerId?: string, payments?: {method: string; amount: number}[]) => Promise<void>;
    kassirPrinterIp?: string;
    autoPrintReceipt?: boolean;
    instantAdd?: boolean;
    servicePct?: number;
    tableName?: string;
    canPayCash?: boolean;
    canPayCard?: boolean;
    canPayDebt?: boolean;
}) {
    const { lang, dark, uiMode } = usePos();
    const _menuSess = useStore(s => s.kassirSession || (s as any).deviceSession);
    const _menuPayPerms = getPosPaymentPermissions(_menuSess);
    const canPayCash = propCanPayCash ?? _menuPayPerms.canPayCash;
    const canPayCard = propCanPayCard ?? _menuPayPerms.canPayCard;
    const canPayDebt = propCanPayDebt ?? _menuPayPerms.canPayDebt;
    const [menu, setMenu] = useState<MenuItem[]>([]);
    const [cats, setCats_] = useState<MenuCategory[]>([]);
    const [cat, setCat] = useState("Barchasi");
    const [search, setSearch] = useState("");
    const [cart, setCart] = useState<CartItem[]>([]);
    const [showPay, setShowPay] = useState(false);
    const [loading, setLoading] = useState(false);
    const [confirmed, setConfirmed] = useState(false);
    // — Printer IP preload (komponent ochilishida bir marta yuklanadi)
    const [_preloadedPrinterIp, _setPreloadedPrinterIp] = useState<string | null>(kassirPrinterIp || null);
    const [_preloadedPrinterPort, _setPreloadedPrinterPort] = useState<number>(9100);
    const [printError, setPrintError] = useState<string | null>(null);
    const catMap = useMemo(() => Object.fromEntries(cats.map(k => [k.id, k.name])), [cats]);
    const catList = useMemo(() => ["Barchasi", ...cats.map(k => k.name)], [cats]);
    const filtered = useMemo(() => {
        let items = cat === "Barchasi" ? menu : menu.filter(m => catMap[m.categoryId] === cat);
        if (search.trim()) {
            const s = search.toLowerCase().trim();
            items = items.filter(m => 
                m.name.toLowerCase().includes(s) || 
                (m.barcode && m.barcode.toLowerCase().includes(s))
            );
        }
        return items;
    }, [menu, cat, search, catMap]);
    useEffect(() => {
        const now = Date.now();
        if (_menuCache && (now - _menuCacheAt) < MENU_CACHE_TTL) {
            setMenu(_menuCache.items); setCats_(_menuCache.cats); return;
        }
        if (_menuCache) { setMenu(_menuCache.items); setCats_(_menuCache.cats); }
        
        // 1. IndexedDB va Electron diskidan doimiy keshni darhol yuklash (0ms Cache-First)
        getMasterCache<any>("menu_full").then(cached => {
            if (cached && cached.items?.length > 0) {
                _menuCache = cached;
                setMenu(cached.items);
                setCats_(cached.cats);
            } else if (typeof window !== "undefined" && (window as any).ipcAPI?.getOfflineData) {
                (window as any).ipcAPI.getOfflineData().then((diskData: any) => {
                    if (diskData && diskData.items?.length > 0) {
                        _menuCache = { items: diskData.items, cats: diskData.categories || [] };
                        setMenu(diskData.items);
                        setCats_(diskData.categories || []);
                    }
                }).catch(() => {});
            }
        }).catch(() => {});

        const token = useStore.getState().kassirSession?.token || useStore.getState().deviceSession?.token;
        const headers: HeadersInit = token ? { "Authorization": `Bearer ${token}` } : {};

        const menuCtrl = new AbortController();
        const menuTimer = setTimeout(() => menuCtrl.abort(), 2500);

        fetch("/api/eviko/menu", { headers, signal: menuCtrl.signal }).then(r => r.json()).then(d => {
            clearTimeout(menuTimer);
            const items = d.items ?? []; const cats = d.categories ?? [];
            if (items.length === 0 && _menuCache && _menuCache.items.length > 0) return;
            _menuCache = { items, cats, cancelCode: d.cancelCode || "", paymentMethods: d.paymentMethods || [], blockSell: !!d.blockSell };
            _menuCacheAt = Date.now();
            setMenu(items); setCats_(cats);
            // Offline doimiy xotiraga to'liq keshlaymiz
            saveMasterCache("menu_full", _menuCache);
            if (typeof window !== "undefined" && (window as any).ipcAPI?.syncMasterData) {
                (window as any).ipcAPI.syncMasterData({
                    items,
                    categories: cats,
                    tables: useStore.getState().smartTables || [],
                    shopName: (useStore.getState().kassirSession as any)?.shopName || "EVIKO POS",
                }).catch(() => {});
            }
        }).catch(() => {
            clearTimeout(menuTimer);
            getMasterCache<any>("menu_full").then(cached => {
                if (cached && cached.items?.length > 0) {
                    _menuCache = cached;
                    setMenu(cached.items);
                    setCats_(cached.cats);
                } else if (_menuCache) {
                    setMenu(_menuCache.items);
                    setCats_(_menuCache.cats);
                } else if (typeof window !== "undefined" && (window as any).ipcAPI?.getOfflineData) {
                    (window as any).ipcAPI.getOfflineData().then((diskData: any) => {
                        if (diskData && diskData.items?.length > 0) {
                            _menuCache = { items: diskData.items, cats: diskData.categories || [] };
                            setMenu(diskData.items);
                            setCats_(diskData.categories || []);
                        }
                    }).catch(() => {});
                }
            });
        });

        if (!kassirPrinterIp) {
            const prnCtrl = new AbortController();
            const prnTimer = setTimeout(() => prnCtrl.abort(), 2500);
            fetch("/api/eviko/printers", { signal: prnCtrl.signal }).then(r => r.ok ? r.json() : null).then(data => {
                clearTimeout(prnTimer);
                if (Array.isArray(data) && data.length > 0) {
                    const p = data.find((p: any) => p.isDefault && (p.role || "cashier") === "cashier")
                           || data.find((p: any) => (p.role || "cashier") === "cashier")
                           || data[0];
                    if (p?.ipAddress) {
                        _setPreloadedPrinterIp(p.ipAddress);
                        _setPreloadedPrinterPort(p.port || 9100);
                        saveMasterCache("default_printer", p);
                        if (typeof window !== "undefined" && (window as any).ipcAPI?.syncMasterData) {
                            (window as any).ipcAPI.syncMasterData({ printers: data }).catch(() => {});
                        }
                    }
                }
            }).catch(() => {
                clearTimeout(prnTimer);
                getMasterCache<any>("default_printer").then(p => {
                    if (p?.ipAddress) {
                        _setPreloadedPrinterIp(p.ipAddress);
                        _setPreloadedPrinterPort(p.port || 9100);
                    }
                });
            });
        }
    }, []);

    // ─── Fon polling: har 30 soniyada menu yangilanadi (admin paneldan qo'shilgan taomlar avtomatik ko'rinadi) ─────
    useEffect(() => {
        const fetchMenu = () => {
            const token = useStore.getState().kassirSession?.token || useStore.getState().deviceSession?.token;
            const headers: HeadersInit = token ? { "Authorization": `Bearer ${token}` } : {};

            fetch("/api/eviko/menu", { headers }).then(r => r.json()).then(d => {
                const items = d.items ?? []; const cats = d.categories ?? [];
                if (items.length === 0 && _menuCache && _menuCache.items.length > 0) return;
                _menuCache = { items, cats, cancelCode: d.cancelCode || "", paymentMethods: d.paymentMethods || [], blockSell: !!d.blockSell };
                _menuCacheAt = Date.now();
                setMenu(items); setCats_(cats);
                saveMasterCache("menu_full", _menuCache);
                if (typeof window !== "undefined" && (window as any).ipcAPI?.syncMasterData) {
                    (window as any).ipcAPI.syncMasterData({
                        items,
                        categories: cats,
                        tables: useStore.getState().smartTables || [],
                    }).catch(() => {});
                }
            }).catch(() => {});
        };
        const interval = setInterval(fetchMenu, 30 * 1000);
        return () => clearInterval(interval);
    }, []);

    const smartTables = useStore(s => s.smartTables);
    useEffect(() => {
        if (smartTables && smartTables.length > 0) {
            if (typeof window !== "undefined" && (window as any).ipcAPI?.syncMasterData) {
                (window as any).ipcAPI.syncMasterData({ tables: smartTables }).catch(() => {});
            }
        }
    }, [smartTables]);
    const [qtyPop, setQtyPop] = useState<{ item: MenuItem; qty: string } | null>(null);
    const [modPop, setModPop] = useState<{ item: MenuItem; selected: Record<string, { id: string, name: string }[]> } | null>(null);

    const confirmModPop = () => {
        if (!modPop) return;
        
        // All modifier groups are required — each must have at least 1 item
        for (const m of (modPop.item.modifiers as any[])) {
            if (!modPop.selected[m.id] || (modPop.selected[m.id] as any[]).length === 0) {
                alert(`"${m.name}" guruhidan kamida bitta taom tanlang!`);
                return;
            }
        }

        let modAppendix = "";
        const sortedModIds = Object.keys(modPop.selected).sort();
        sortedModIds.forEach(id => {
            const selList = modPop.selected[id] as any[];
            if (selList && selList.length > 0) modAppendix += ` | ${selList.map((x: any) => x.name).join(", ")}`;
        });

        let hash = 0;
        for (let i = 0; i < modAppendix.length; i++) hash = Math.imul(31, hash) + modAppendix.charCodeAt(i) | 0;
        
        const newItem = {
            ...modPop.item,
            id: `${modPop.item.id}-set-${hash}`,
            name: modPop.item.name + modAppendix,
        };

        if (instantAdd) {
            onConfirm([{ item: newItem, qty: 1 }]).catch(() => {});
        } else {
            setCart(prev => {
                const idx = prev.findIndex(c => c.item.id === newItem.id);
                if (idx >= 0) {
                    const n = [...prev]; n[idx] = { ...n[idx], qty: n[idx].qty + 1 }; return n;
                }
                return [...prev, { item: newItem, qty: 1 }];
            });
        }
        setModPop(null);
    };

    const addItem = (item: MenuItem) => {
        if (_menuCache?.blockSell && (item.stock !== undefined && item.stock <= 0)) {
            alert("Mahsulot qoldig'i tugaganligi sababli sotish mumkin emas!");
            return;
        }

        // FIX: Savatdagi umumiy miqdor ombor qoldig'idan oshmasligi kerak
        if (_menuCache?.blockSell && item.stock !== undefined && item.stock > 0) {
            const existingQty = cart.find(c => c.item.id === item.id)?.qty || 0;
            if (existingQty + 1 > item.stock) {
                alert(`Omborда фaqat ${item.stock} та ${item.unit || "dona"} qolgan. Savatda allaqachon ${existingQty} ta bor.`);
                return;
            }
        }

        if (item.isSetMenu && item.modifiers && Array.isArray(item.modifiers) && item.modifiers.length > 0) {
            // Admin panel saves modifiers as [{id, name, items:[{id,name}]}]
            // multi-select: each group maps to an array of selected items
            const defaultSelections: Record<string, { id: string, name: string }[]> = {};
            (item.modifiers as any[]).forEach((m: any) => {
                defaultSelections[m.id] = []; // start empty, user must pick
            });
            setModPop({ item, selected: defaultSelections });
            return;
        }

        if (isWeightUnit(item.unit)) {
            setQtyPop({ item, qty: "" });
            return;
        }
        if (instantAdd) {
            onConfirm([{ item, qty: 1 }]).catch(() => {});
            return;
        }
        setCart(prev => { const idx = prev.findIndex(c => c.item.id === item.id); if (idx >= 0) { const n = [...prev]; n[idx] = { ...n[idx], qty: n[idx].qty + 1 }; return n; } return [...prev, { item, qty: 1 }]; });
    };
    const addWithQty = (item: MenuItem, qty: number) => {
        if (qty <= 0) return;
        if (_menuCache?.blockSell && (item.stock !== undefined && item.stock <= 0)) {
            alert("Mahsulot qoldig'i tugaganligi sababli sotish mumkin emas!");
            return;
        }
        // FIX: Savatdagi umumiy miqdor ombor qoldig'idan oshmasligi kerak
        if (_menuCache?.blockSell && item.stock !== undefined && item.stock > 0) {
            const existingQty = cart.find(c => c.item.id === item.id)?.qty || 0;
            const requestedTotal = existingQty + qty;
            if (requestedTotal > item.stock) {
                alert(`Omborда faqat ${item.stock} та ${item.unit || "dona"} qolgan. Savatda allaqachon ${existingQty} ta bor.`);
                return;
            }
        }
        if (instantAdd) {
            onConfirm([{ item, qty }]).catch(() => {});
            return;
        }
        setCart(prev => { const idx = prev.findIndex(c => c.item.id === item.id); if (idx >= 0) { const n = [...prev]; n[idx] = { ...n[idx], qty: n[idx].qty + qty }; return n; } return [...prev, { item, qty }]; });
    };
    const [cancelPrompt, setCancelPrompt] = useState<{ action: () => void } | null>(null);
    const [cancelInput, setCancelInput] = useState("");
    const [cancelError, setCancelError] = useState("");

    const requireCancelCode = (action: () => void) => {
        const adminCode = _menuCache?.cancelCode;
        if (!adminCode) {
            action();
            return;
        }
        setCancelInput("");
        setCancelError("");
        setCancelPrompt({ action });
    };

    const changeQty = (id: string, d: number) => {
        if (d < 0) {
            requireCancelCode(() => setCart(prev => prev.map(c => c.item.id === id ? { ...c, qty: Math.max(0, parseFloat(((c.qty + d)).toFixed(3))) } : c).filter(c => c.qty > 0)));
        } else {
            setCart(prev => prev.map(c => c.item.id === id ? { ...c, qty: Math.max(0, parseFloat(((c.qty + d)).toFixed(3))) } : c).filter(c => c.qty > 0));
        }
    };
    const setQtyDirect = (id: string, val: string) => {
        const num = parseFloat(val);
        if (isNaN(num) || num <= 0) return;
        const currentItem = cart.find(c => c.item.id === id);
        if (currentItem && num < currentItem.qty) {
            requireCancelCode(() => setCart(prev => prev.map(c => c.item.id === id ? { ...c, qty: num } : c)));
        } else {
            setCart(prev => prev.map(c => c.item.id === id ? { ...c, qty: num } : c));
        }
    };
    const total = cart.reduce((s, c) => s + c.item.price * c.qty, 0);
    const cCount = cart.reduce((s, c) => s + c.qty, 0);

    // Tasdiqlash — submit order, cart stays (client can order more)
    const handleConfirm = async () => {
        if (cart.length === 0) return;
        setLoading(true);

        await onConfirm(cart);
        setCart([]);          // ← eski itemlarni tozalash, modal ochiq qoladi
        setConfirmed(true);
        setLoading(false);
        setTimeout(() => setConfirmed(false), 2000);
    };

    // To'lov — final payment, clears cart + prints customer receipt
    const handlePay = async (method: string, customerId?: string, payments?: {method: string; amount: number}[]) => {
        setLoading(true);
        setPrintError(null);

        // — To'lov va printer IP bir vaqtda parallel bajariladi
        const [, printerData] = await Promise.all([
            onPay(cart, method, customerId, payments),
            // Agar preloaded IP bo'lmasa, hozir yuklash (parallel, kutish yo'q)
            (!_preloadedPrinterIp && !kassirPrinterIp)
                ? fetch("/api/eviko/printers").then(r => r.ok ? r.json() : null).catch(() => null)
                : Promise.resolve(null),
        ]);

        // — Printer IP aniqlash: props > preload > hozir yuklanganidan
        let finalIp = kassirPrinterIp || _preloadedPrinterIp;
        let finalPort = _preloadedPrinterPort;
        if (!finalIp && Array.isArray(printerData) && printerData.length > 0) {
            const p = printerData.find((p: any) => p.isDefault && (p.role || "cashier") === "cashier")
                   || printerData.find((p: any) => (p.role || "cashier") === "cashier")
                   || printerData[0];
            finalIp = p?.ipAddress;
            finalPort = p?.port || 9100;
        }

        // — Auth token: bir nechta cookie nomini tekshirish
        const getAuthToken = () => {
            const cookieNames = ["kassir_token", "pos_token", "token", "auth_token", "next-auth.session-token"];
            for (const name of cookieNames) {
                const found = document.cookie.split(";").find(c => c.trim().startsWith(name + "="));
                if (found) return decodeURIComponent(found.split("=").slice(1).join("="));
            }
            return "";
        };

        // — Mijoz cheki chiqarish
        if (finalIp && autoPrintReceipt !== false) {
            const now = new Date();
            const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
            const sessionToken = getAuthToken();
            const printHeaders: Record<string, string> = { "Content-Type": "application/json" };
            if (sessionToken) printHeaders["Authorization"] = `Bearer ${sessionToken}`;

            try {
                const printRes = await sendPrintJob({
                    printerIp: finalIp,
                    port: finalPort,
                    receiptType: "client",
                    tableName,
                    time: timeStr,
                    paymentMethod: method,
                    items: cart.filter((c: any) => c?.item).map((c: any) => ({ name: c.item.name, qty: c.qty, price: c.item.price, unit: c.item.unit })),
                    total: cart.reduce((s, c) => s + c.item.price * c.qty, 0),
                    servicePercent: servicePct
                }, printHeaders);
                if (!printRes.ok) {
                    setPrintError(`⚠️ Chek chiqmadi (${finalIp}). Printer online ekanligini tekshiring.`);
                }
            } catch (e) {
                setPrintError(`⚠️ Chek chiqmadi: ${e instanceof Error ? e.message : String(e)}`);
                console.warn("[CustomReceipt]", e);
            }
        } else if (!finalIp) {
            setPrintError("⚠️ Printer topilmadi. Admin panelda kassa printerini sozlang.");
        }

        setCart([]);
        setShowPay(false);
        setLoading(false);
    };

    return (
        <div className={`h-full flex flex-col ${th.panel(dark)}`}>
            <div className="px-4 pt-4 pb-3 flex-shrink-0">
                <div className="relative">
                    <Search size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${dark ? 'text-slate-500' : 'text-slate-400'}`} />
                    <input 
                        value={search} 
                        onChange={e => setSearch(e.target.value)} 
                        onKeyDown={e => {
                            if (e.key === "Enter") {
                                const trimmed = search.trim().toLowerCase();
                                if (!trimmed) return;
                                const exactBarcode = menu.find(m => m.barcode && m.barcode.toLowerCase() === trimmed);
                                if (exactBarcode) {
                                    addItem(exactBarcode);
                                    setSearch("");
                                    return;
                                }
                                if (filtered.length === 1) {
                                    addItem(filtered[0]);
                                    setSearch("");
                                }
                            }
                        }}
                        placeholder={`${t("search", lang)} / shtrix-kod...`}
                        className={`w-full pl-10 pr-4 py-3 rounded-full text-sm font-medium transition-shadow focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${dark ? "bg-slate-800/50 border-slate-700/50 shadow-inner" : "bg-slate-50 border-slate-200/60 shadow-inner"} ${th.input(dark)}`} 
                    />
                </div>
            </div>
            {/* Categories Navigation Bar */}
            <div className="flex gap-2 px-4 pb-3 overflow-x-auto custom-scrollbar flex-shrink-0">
                {catList.map(c => {
                    const isActive = cat === c;
                    const countInCat = c === "Barchasi" ? menu.length : menu.filter(m => catMap[m.categoryId] === c).length;
                    if (uiMode === "rkeeper") {
                        return (
                            <button key={c} onClick={() => setCat(c)}
                                className={`flex-shrink-0 px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all active:scale-95 shadow-sm flex items-center gap-1.5
                                    ${isActive 
                                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-2 ring-blue-400" 
                                        : (dark ? "bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700" : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-100")}`}>
                                <span>{c === "Barchasi" ? t("all", lang) : c}</span>
                                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${isActive ? "bg-white/20 text-white" : (dark ? "bg-slate-700 text-slate-400" : "bg-slate-100 text-slate-500")}`}>{countInCat}</span>
                            </button>
                        );
                    }
                    return (
                        <button key={c} onClick={() => setCat(c)}
                            className={`flex-shrink-0 px-5 py-2.5 rounded-full text-[13px] font-bold transition-all
                                ${isActive ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/30 border-transparent" : (dark ? "bg-slate-800/80 text-slate-300 border border-slate-700 hover:border-slate-500 hover:bg-slate-700" : "bg-white text-slate-600 border border-slate-200/80 hover:border-slate-300 hover:bg-slate-50 shadow-sm")}`}>
                            {c === "Barchasi" ? t("all", lang) : c}
                        </button>
                    );
                })}
            </div>
            <div className={`flex-1 overflow-y-auto px-4 pb-4 custom-scrollbar ${th.panel(dark)}`}>
                {filtered.length === 0 ? <div className={`py-12 text-center text-sm font-bold ${th.sub(dark)}`}>{t("notFound", lang)}</div> : (
                    <div className={`grid gap-3 pb-2 ${uiMode === "rkeeper" ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"}`}>
                        {filtered.map(item => {
                            if (!item) return null;
                            const inCart = cart.find(c => c?.item?.id === item.id);
                            const dimmed = !item.inStock;
                            const isWt = isWeightUnit(item.unit);
                            
                            // ─── R-KEEPER POS TOUCH TILE ───
                            if (uiMode === "rkeeper") {
                                return (
                                    <button
                                        key={item.id}
                                        onClick={() => addItem(item)}
                                        className={`relative flex flex-col justify-between p-3 rounded-2xl border-2 text-left transition-all duration-150 active:scale-[0.96] shadow-md group overflow-hidden min-h-[110px]
                                            ${inCart
                                                ? (dark ? "bg-gradient-to-br from-blue-900/90 to-indigo-950 border-blue-400 ring-2 ring-blue-500/40 text-white" : "bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-500 ring-2 ring-blue-400/40 text-slate-900")
                                                : (dark ? "bg-slate-800/90 border-slate-700 hover:border-blue-500 hover:bg-slate-800 text-white" : "bg-white border-slate-200 hover:border-blue-400 hover:shadow-lg text-slate-900")
                                            }
                                            ${dimmed ? "opacity-50 grayscale pointer-events-none" : ""}`}
                                    >
                                        {/* Top row: Name & InCart counter */}
                                        <div className="flex items-start justify-between gap-1.5 w-full">
                                            <p className={`font-black text-[13px] leading-snug line-clamp-2 ${dark ? "text-slate-100" : "text-slate-800"}`}>
                                                {item.name}
                                            </p>
                                            {inCart && (
                                                <span className="shrink-0 min-w-[26px] h-[26px] px-1.5 rounded-lg bg-blue-600 text-white text-xs font-black flex items-center justify-center shadow-md">
                                                    {inCart.qty}×
                                                </span>
                                            )}
                                        </div>

                                        {/* Middle / Bottom row: Category badge & Price */}
                                        <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between w-full">
                                            <span className={`text-[10px] font-bold uppercase tracking-wider truncate max-w-[85px] ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                                {catMap[item.categoryId] || "Taom"}
                                            </span>
                                            <div className="text-right shrink-0">
                                                <span className="font-black text-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
                                                    {fmt(item.price)}
                                                </span>
                                                <span className={`text-[10px] font-bold ml-1 ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                                    {isWt ? item.unit : "UZS"}
                                                </span>
                                            </div>
                                        </div>
                                    </button>
                                );
                            }

                            // ─── KLASSIK CARD (Image-based card with avatar fallback) ───
                            const firstLetter = item.name.charAt(0).toUpperCase();
                            const colorIndex = item.name.length % 5;
                            const avatarColors = dark ? [
                                "bg-blue-500/20 text-blue-400", "bg-emerald-500/20 text-emerald-400", "bg-purple-500/20 text-purple-400", "bg-amber-500/20 text-amber-400", "bg-rose-500/20 text-rose-400"
                            ] : [
                                "bg-blue-50 text-blue-600", "bg-emerald-50 text-emerald-600", "bg-purple-50 text-purple-600", "bg-amber-50 text-amber-600", "bg-rose-50 text-rose-600"
                            ];
                            const avatarColor = avatarColors[colorIndex];

                            return (
                                <button key={item.id} onClick={() => addItem(item)}
                                    className={`relative flex flex-col p-2.5 rounded-3xl text-center items-center justify-between transition-all duration-300 active:scale-[0.97] border group overflow-hidden
                                        ${dark ? "bg-slate-800/80 border-slate-700 hover:border-blue-500 shadow-sm hover:shadow-md" : "bg-white border-slate-100 hover:border-blue-400 shadow-sm hover:shadow-lg"}
                                        ${inCart ? (dark ? "border-blue-500 ring-2 ring-blue-500/50 bg-blue-900/20" : "border-blue-500 ring-2 ring-blue-500/50 bg-blue-50/50") : ""}
                                        ${dimmed ? "opacity-50 grayscale" : ""}`}>
                                    
                                    {/* Image area — responsive, fills card top */}
                                    <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden shrink-0 relative mb-3 group-hover:scale-[1.03] transition-transform duration-300 shadow-[0_4px_12px_rgba(0,0,0,0.05)]">
                                        {item.image ? (
                                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className={`w-full h-full flex items-center justify-center text-4xl font-black ${avatarColor}`}>
                                                {firstLetter}
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* Text area */}
                                    <div className="w-full min-w-0 pb-1">
                                        <p className={`font-bold text-[13px] leading-tight line-clamp-2 mb-2 ${dark ? "text-slate-200" : "text-slate-700"}`}>{item.name}</p>
                                        <div className={`inline-block px-2.5 py-1 rounded-lg ${dark ? "bg-slate-900/50" : "bg-slate-50"} border ${dark ? "border-slate-700/50" : "border-slate-100"}`}>
                                            <p className={`text-[13px] font-black tracking-tight ${dark ? "text-blue-400" : "text-blue-600"}`}>
                                                {fmt(item.price)}
                                                {isWt && <span className={`text-[9px] ml-1 font-bold uppercase ${dark ? "text-slate-500" : "text-slate-400"}`}>/{item.unit}</span>}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Qty badge */}
                                    {inCart && (
                                        <div className={`absolute top-2 right-2 min-w-[22px] h-6 rounded-full text-white text-[11px] font-black flex items-center justify-center px-2 shadow-lg ${dark ? "bg-blue-500 shadow-blue-900/40" : "bg-blue-600 shadow-blue-500/30"}`}>
                                            {inCart.qty}×
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
            {cart.length > 0 && !instantAdd && (
                <div className={`border-t shadow-[0_-10px_20px_rgba(0,0,0,0.02)] shrink-0 px-4 py-3 ${dark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'}`}>
                    <div className="max-h-40 overflow-y-auto custom-scrollbar pr-1 space-y-2 mb-3">
                        {cart.map(c => {
                            if (!c?.item) return null;
                            const isWt = isWeightUnit(c.item.unit);
                            return (
                            <div key={c.item.id} className={`flex justify-between items-center pb-2 border-b ${dark ? 'border-slate-800' : 'border-slate-50'}`}>
                                <div className="flex-1 min-w-0 pr-2">
                                    <p className={`text-sm font-bold truncate ${dark ? 'text-slate-200' : 'text-slate-800'}`}>{c.item.name}</p>
                                    <p className={`text-xs ${dark ? 'text-blue-400' : 'text-blue-600'} font-black mt-0.5`}>{fmt(c.item.price * c.qty)}</p>
                                </div>
                                <div className={`flex items-center gap-1.5 px-1 py-1 rounded-lg ${dark ? 'bg-slate-800' : 'bg-slate-50 border border-slate-100'}`}>
                                    <button onClick={() => changeQty(c.item.id, isWt ? -0.1 : -1)} className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${dark ? "bg-slate-700 text-white hover:bg-slate-600" : "bg-white text-slate-700 hover:bg-slate-200 border border-slate-200 shadow-sm"}`}><Minus size={14} /></button>
                                    {isWt ? (
                                        <input type="number" step="0.1" min="0.01"
                                            value={c.qty}
                                            onChange={e => setQtyDirect(c.item.id, e.target.value)}
                                            className={`w-12 text-center text-sm font-black rounded focus:outline-none ${dark ? "text-slate-200 bg-transparent" : "text-slate-800 bg-transparent"}`} />
                                    ) : (
                                        <span className={`w-6 text-center text-sm font-black ${dark ? "text-slate-200" : "text-slate-800"}`}>{c.qty}</span>
                                    )}
                                    <button onClick={() => changeQty(c.item.id, isWt ? 0.1 : 1)} className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${dark ? "bg-blue-600 text-white hover:bg-blue-500" : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"}`}><Plus size={14} /></button>
                                </div>
                            </div>
                            );
                        })}
                    </div>
                </div>
            )}
            {showPay && <PayModal total={total} onPay={handlePay} onClose={() => setShowPay(false)} loading={loading} servicePct={servicePct} canPayCash={canPayCash} canPayCard={canPayCard} canPayDebt={canPayDebt} />}

            {/* Print xato xabari — chek chiqmasa ekranda ko'rinadi */}
            {printError && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[300] flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl border border-amber-400/30 bg-amber-950/95 text-amber-200 text-sm font-bold max-w-sm w-[90vw] animate-slide-up"
                    style={{ backdropFilter: 'blur(8px)' }}>
                    <span className="text-lg shrink-0">⚠️</span>
                    <span className="flex-1">{printError}</span>
                    <button onClick={() => setPrintError(null)} className="shrink-0 text-amber-400 hover:text-white transition-colors text-lg leading-none">✕</button>
                </div>
            )}

            {/* Weight/Qty Popup */}
            {qtyPop && (
                <div className="absolute inset-0 z-50 bg-black/40 flex items-center justify-center" onClick={() => setQtyPop(null)}>
                    <div className="bg-white rounded-2xl p-5 w-64 shadow-2xl" onClick={e => e.stopPropagation()}>
                        <p className="font-black text-gray-800 text-base mb-1">{qtyPop.item.name}</p>
                        <p className="text-xs text-gray-400 mb-3">{qtyPop.item.unit} bo&apos;yicha miqdor kiriting</p>
                        <div className="flex gap-2 mb-3">
                            {[0.25, 0.5, 1, 2].map(v => (
                                <button key={v} onClick={() => setQtyPop(p => p ? { ...p, qty: String(v) } : p)}
                                    className={`flex-1 py-1.5 rounded-xl text-sm font-bold border transition
                                        ${qtyPop.qty === String(v) ? "bg-sky-500 text-white border-sky-500" : `border-gray-200 hover:border-sky-300 ${th.tabInact(dark)}`}`}>
                                    {v}
                                </button>
                            ))}
                        </div>
                        <input type="number" step="0.01" min="0.01" placeholder={t("qtyEnter", lang)}
                            value={qtyPop.qty}
                            onChange={e => setQtyPop(p => p ? { ...p, qty: e.target.value } : p)}
                            className="w-full text-center text-xl font-black text-gray-800 border-2 border-gray-200 focus:border-sky-400 rounded-xl py-2 focus:outline-none mb-3" />
                        <p className="text-center text-xs text-gray-400 mb-3">
                            {t("price", lang)}: {fmt(qtyPop.item.price)} × {qtyPop.qty || 0} = <span className="font-black text-gray-700">{fmt(qtyPop.item.price * (parseFloat(qtyPop.qty) || 0))}</span> so&apos;m
                        </p>
                        <div className="flex gap-2">
                            <button onClick={() => setQtyPop(null)} className={`flex-1 py-2 rounded-xl font-bold text-sm ${th.tabInact(dark)}`}>{t("cancel", lang)}</button>
                            <button onClick={() => { addWithQty(qtyPop.item, parseFloat(qtyPop.qty) || 0); setQtyPop(null); }}
                                disabled={!parseFloat(qtyPop.qty) || parseFloat(qtyPop.qty) <= 0}
                                className="flex-1 py-2 rounded-xl bg-sky-500 text-white font-bold text-sm disabled:opacity-40">
                                {t("add", lang)}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Set Menu Modifier Popup */}
            {modPop && (
                <div className="absolute inset-0 z-50 flex items-center justify-center p-4"
                    style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
                    onClick={() => setModPop(null)}>
                    <div className="rounded-2xl w-full max-w-md shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
                        style={{ background: dark ? '#0f172a' : '#ffffff', border: dark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #e2e8f0' }}
                        onClick={e => e.stopPropagation()}>

                        {/* Header — dark blue gradient */}
                        <div className="px-5 py-4 text-white" style={{ background: 'linear-gradient(135deg,#1e40af,#0ea5e9)' }}>
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="font-black text-lg leading-tight text-white">{modPop.item.name}</p>
                                    <p className="text-xs mt-0.5 text-blue-100">Set tarkibidan taomlarni belgilang</p>
                                </div>
                                <button onClick={() => setModPop(null)}
                                    className="w-8 h-8 shrink-0 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition">
                                    <X size={16}/>
                                </button>
                            </div>
                        </div>

                        {/* Groups */}
                        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 custom-scrollbar">
                            {(modPop.item.modifiers as any[])?.map((m: any) => {
                                const selList = (modPop.selected[m.id] as any[]) || [];
                                return (
                                    <div key={m.id}>
                                        <div className="flex items-center justify-between mb-2">
                                            <p className="text-xs font-black uppercase tracking-wider text-blue-600">
                                                {m.name} <span className="text-red-500">*</span>
                                            </p>
                                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                                selList.length > 0
                                                    ? 'bg-blue-100 text-blue-700'
                                                    : 'bg-slate-100 text-slate-400'
                                            }`}>{selList.length} tanlandi</span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            {m.items?.map((v: any) => {
                                                const isSelected = selList.some((x: any) => x.id === v.id);
                                                return (
                                                    <button key={v.id}
                                                        onClick={() => {
                                                            const cur = (modPop.selected[m.id] as any[]) || [];
                                                            const alreadyIn = cur.some((x: any) => x.id === v.id);
                                                            const next = alreadyIn ? cur.filter((x: any) => x.id !== v.id) : [...cur, v];
                                                            setModPop({ ...modPop, selected: { ...modPop.selected, [m.id]: next } });
                                                        }}
                                                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all ${
                                                            isSelected
                                                                ? 'bg-blue-500 border-blue-500 text-white'
                                                                : (dark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:border-blue-500/50' : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-300')
                                                        }`}>
                                                        <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                                                            isSelected ? 'border-white bg-white/30' : (dark ? 'border-slate-500' : 'border-slate-300')
                                                        }`}>
                                                            {isSelected && <Check size={10} strokeWidth={3} className="text-white" />}
                                                        </div>
                                                        <span className={`text-[12px] font-semibold leading-tight ${isSelected ? 'text-white' : ''}`}>{v.name}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Actions */}
                        <div className={`shrink-0 px-5 py-4 border-t flex gap-3 ${dark ? 'border-slate-700' : 'border-slate-100'}`}>
                            <button onClick={() => setModPop(null)}
                                className={`flex-1 py-3 rounded-xl font-bold text-sm border transition ${
                                    dark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}>
                                Bekor
                            </button>
                            <button onClick={confirmModPop}
                                disabled={(modPop.item.modifiers as any[])?.some(m => ((modPop.selected[m.id] as any[]) || []).length === 0)}
                                className="flex-1 py-3 rounded-xl font-black text-sm text-white disabled:opacity-40 transition active:scale-[0.98]"
                                style={{ background: 'linear-gradient(135deg,#1e40af,#0ea5e9)' }}>
                                Qo&apos;shish
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

// ─── Table Card (Klassik & R-Keeper Uslublari) ─────────────────────────────────
const TableCard = memo(function TableCard({ table, isSelected, onClick, upcomingRes, onCancelRes }: { table: SmartTable; isSelected: boolean; onClick: () => void; upcomingRes?: any; onCancelRes?: (id: string) => void }) {
    const { lang, dark, uiMode } = usePos();
    const isFree     = table.status === "free";
    const isOccupied = table.status === "occupied";
    const isReceipt  = table.status === "receipt";
    const isColored  = isOccupied || isReceipt;
    const isDelayed  = isOccupied && table.since && (Date.now() - new Date(table.since).getTime() > 30 * 60 * 1000);
    const tableNum   = table.name?.replace(/[^0-9]/g, "") || table.name;

    // ─── 1. R-KEEPER REJIMI (YENGIL, YUQORI KONTRASTLI R-KEEPER STANDARTI) ─────────
    if (uiMode === "rkeeper") {
        const elapsedMins = table.since ? Math.max(1, Math.floor((Date.now() - new Date(table.since).getTime()) / 60000)) : 0;
        const timeStr = table.since ? new Date(table.since).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" }) : "";

        // a) PRE-CHEK CHIQARILGAN (Sariq / Amber radiant)
        if (isReceipt) {
            return (
                <button
                    onClick={onClick}
                    className={`relative flex flex-col justify-between p-3.5 rounded-2xl border-2 transition-all duration-200 min-h-[145px] text-left overflow-hidden group shadow-lg shadow-amber-500/25 border-yellow-300 bg-gradient-to-br from-amber-500 to-yellow-600 text-white active:scale-95 ${isSelected ? "ring-4 ring-yellow-400" : ""}`}
                >
                    <div className="flex items-start justify-between w-full relative z-10">
                        <div>
                            <span className="text-3xl font-black leading-none drop-shadow">{tableNum}</span>
                            <p className="text-[10px] font-bold text-amber-100 uppercase tracking-widest mt-0.5">{table.zone || (lang === "ru" ? "ЗАЛ" : "ZAL")}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-black/30 text-amber-100 border border-amber-200/50 flex items-center gap-1 shadow-sm">
                            🧾 {lang === "ru" ? "СЧЁТ" : "HISOB"}
                        </span>
                    </div>

                    <div className="my-1 relative z-10">
                        <p className="text-[10px] font-bold text-amber-100 uppercase tracking-wider">{lang === "ru" ? "К оплате:" : "To'lovga:"}</p>
                        <p className="text-xl font-black text-white tracking-tight leading-none drop-shadow-sm">
                            {fmt(table.amount)} <span className="text-xs font-bold opacity-80">UZS</span>
                        </p>
                    </div>

                    <div className="flex items-center justify-between pt-1.5 border-t border-amber-300/40 text-[11px] font-bold w-full relative z-10">
                        <span className="bg-black/25 px-2 py-0.5 rounded-md truncate max-w-[90px]">{table.waiter || (lang === "ru" ? "Кассир" : "Kassir")}</span>
                        <span className="bg-black/25 px-1.5 py-0.5 rounded-md text-[10px]">{lang === "ru" ? "ПРЕ-ЧЕК" : "PRE-CHEK"}</span>
                    </div>
                    {isSelected && <span className="absolute inset-0 rounded-2xl border-4 border-yellow-400 pointer-events-none z-20" />}
                </button>
            );
        }

        // b) BAND STOL (Ko'k / Indigo gradient yoki Kechikkan qizil)
        if (isOccupied) {
            const bgClass = isDelayed
                ? "bg-gradient-to-br from-rose-600 to-red-700 shadow-rose-600/25 border-rose-400"
                : "bg-gradient-to-br from-blue-600 to-indigo-700 shadow-blue-600/25 border-blue-400/50";

            return (
                <button
                    onClick={onClick}
                    className={`relative flex flex-col justify-between p-3.5 rounded-2xl border-2 transition-all duration-200 min-h-[145px] text-left overflow-hidden group shadow-lg text-white active:scale-95 ${bgClass} ${isSelected ? "ring-4 ring-sky-400" : ""}`}
                >
                    <div className="flex items-start justify-between w-full relative z-10">
                        <div>
                            <span className="text-3xl font-black leading-none drop-shadow">{tableNum}</span>
                            <p className="text-[10px] font-bold text-blue-200 uppercase tracking-widest mt-0.5">{table.zone || (lang === "ru" ? "ЗАЛ" : "ZAL")}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-black/30 text-blue-100 border border-white/20 flex items-center gap-1 shadow-sm">
                            ⏱️ {elapsedMins} {lang === "ru" ? "мин" : "min"}
                        </span>
                    </div>

                    <div className="my-1 relative z-10">
                        <p className="text-[10px] font-bold text-blue-200 uppercase tracking-wider">{lang === "ru" ? "Счёт:" : "Hisob:"}</p>
                        <p className="text-xl font-black text-white tracking-tight leading-none drop-shadow-sm">
                            {fmt(table.amount)} <span className="text-xs font-bold opacity-80">UZS</span>
                        </p>
                    </div>

                    <div className="flex items-center justify-between pt-1.5 border-t border-white/20 text-[11px] font-bold w-full relative z-10">
                        <span className="bg-white/20 px-2 py-0.5 rounded-md truncate max-w-[90px]">{table.waiter || (lang === "ru" ? "Официант" : "Ofitsiant")}</span>
                        <span className="opacity-80 text-[11px]">{timeStr}</span>
                    </div>
                    {isSelected && <span className="absolute inset-0 rounded-2xl border-4 border-sky-400 pointer-events-none z-20" />}
                </button>
            );
        }

        // c) BRON QILINGAN (Binafsha / Rezerv)
        if (table.status === "reserved" || upcomingRes) {
            return (
                <button
                    onClick={onClick}
                    className={`relative flex flex-col justify-between p-3.5 rounded-2xl border-2 transition-all duration-200 min-h-[145px] text-left overflow-hidden group shadow-sm active:scale-95 ${
                        dark 
                            ? "border-fuchsia-500/40 bg-slate-900/95 hover:bg-slate-800 text-white" 
                            : "border-fuchsia-400 bg-white hover:bg-fuchsia-50/50 text-slate-800"
                    } ${isSelected ? "ring-4 ring-fuchsia-400" : ""}`}
                >
                    <div className="flex items-start justify-between w-full relative z-10">
                        <div>
                            <span className={`text-3xl font-black leading-none ${dark ? "text-white" : "text-slate-800"}`}>{tableNum}</span>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{table.zone || (lang === "ru" ? "ЗАЛ" : "ZAL")}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                            dark 
                                ? "bg-fuchsia-950/60 text-fuchsia-300 border border-fuchsia-700/50" 
                                : "bg-fuchsia-100 text-fuchsia-800 border border-fuchsia-200"
                        }`}>
                            ⭐ {lang === "ru" ? "БРОНЬ" : "BRON"}
                        </span>
                    </div>

                    {upcomingRes ? (
                        <div className={`p-2 rounded-xl border text-center my-1 relative z-10 ${
                            dark 
                                ? "bg-fuchsia-950/40 border-fuchsia-800/50 text-fuchsia-200" 
                                : "bg-fuchsia-50 border-fuchsia-200 text-fuchsia-900"
                        }`}>
                            <p className="text-xs font-black leading-tight">
                                {new Date(upcomingRes.reservationTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </p>
                            <p className={`text-[10px] font-bold truncate ${dark ? "text-fuchsia-300" : "text-fuchsia-700"}`}>{upcomingRes.customerName}</p>
                        </div>
                    ) : (
                        <div className={`my-1 text-center py-2 rounded-xl relative z-10 ${
                            dark ? "bg-fuchsia-950/40 text-fuchsia-300" : "bg-fuchsia-50 text-fuchsia-800"
                        }`}>
                            <p className="text-xs font-black">{lang === "ru" ? "Бронирование" : "Rezervatsiya"}</p>
                        </div>
                    )}

                    <div className="w-full py-1.5 rounded-xl bg-fuchsia-600 text-white text-center font-black text-xs uppercase tracking-wider relative z-10">
                        {lang === "ru" ? "Резерв" : "Rezerv"}
                    </div>
                    {isSelected && <span className="absolute inset-0 rounded-2xl border-4 border-fuchsia-400 pointer-events-none z-20" />}
                </button>
            );
        }

        // d) BO'SH STOL (Yashil hoshiya, och toza fon, katta BO'SH tugmasi)
        return (
            <button
                onClick={onClick}
                className={`relative flex flex-col justify-between p-3.5 rounded-2xl border-2 transition-all duration-200 min-h-[145px] text-left overflow-hidden group shadow-sm hover:shadow-md active:scale-95 ${
                    dark 
                        ? "border-emerald-500/40 bg-slate-900/95 hover:bg-slate-800 text-white" 
                        : "border-emerald-400 bg-white hover:bg-emerald-50/60 text-slate-800"
                } ${isSelected ? "ring-4 ring-emerald-500" : ""}`}
            >
                <div className="flex items-start justify-between w-full relative z-10">
                    <div>
                        <span className={`text-3xl font-black leading-none ${dark ? "text-white" : "text-slate-800"}`}>{tableNum}</span>
                        <p className={`text-[10px] font-bold uppercase tracking-widest mt-0.5 ${dark ? "text-slate-400" : "text-slate-400"}`}>{table.zone || (lang === "ru" ? "ЗАЛ" : "ZAL")}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                        dark 
                            ? "bg-emerald-950/60 text-emerald-300 border border-emerald-700/50" 
                            : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                    }`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> {(table as any).capacity || 4} {lang === "ru" ? "чел" : "kishi"}
                    </span>
                </div>

                <div className="flex-1 flex items-center justify-center my-1 opacity-20 group-hover:opacity-40 transition relative z-10">
                    <span className="text-2xl">🍽️</span>
                </div>

                <div className="relative z-10">
                    <div className={`w-full py-2 rounded-xl text-center font-black text-xs uppercase tracking-wider transition ${
                        dark 
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 group-hover:bg-emerald-500 group-hover:text-white" 
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200 group-hover:bg-emerald-500 group-hover:text-white"
                    }`}>
                        {lang === "ru" ? "СВОБОДЕН" : "BO'SH"}
                    </div>
                </div>
                {isSelected && <span className="absolute inset-0 rounded-2xl border-4 border-emerald-500 pointer-events-none z-20" />}
            </button>
        );
    }

    // ─── 2. KLASSIK REJIM (HOZIRGI STANDART KORINISH) ──────────────────────────
    const cardBg = isReceipt  ? "bg-emerald-500 text-white"
                 : isDelayed  ? "bg-red-500 text-white"
                 : isOccupied ? "bg-blue-500 text-white"
                 : table.status === "reserved" ? "bg-fuchsia-500 text-white"
                 : dark ? "bg-[#111827] text-white" : "bg-white text-slate-800";

    const cardBorder = isSelected
        ? "border-blue-500 ring-2 ring-blue-500 border-transparent"
        : isColored ? "border-transparent" : dark ? "border-white/10" : "border-slate-200";

    return (
        <button onClick={onClick}
            className={`relative flex flex-col p-4 rounded-xl border-2 transition-all duration-200 hover:shadow-md active:scale-[0.99] min-h-[140px] text-left overflow-hidden group
                ${cardBg} ${cardBorder}`}>

            {/* Row 1: Number + status dot */}
            <div className="flex items-start justify-between mb-1 relative z-10">
                <span className={`font-bold text-3xl leading-none tabular-nums tracking-tighter ${isColored ? "text-white" : (dark ? "text-white" : "")}`}>
                    {tableNum}
                </span>
                <span className={`w-3 h-3 rounded-full mt-2 shrink-0
                    ${isColored ? "bg-white/40" 
                    : "bg-slate-300"}`} />
            </div>

            {/* Zone */}
            {table.zone && (
                <p className={`text-[11px] font-semibold truncate leading-none relative z-10 ${isColored ? "text-white/80" : (dark ? "text-slate-300" : "text-slate-500")}`}>
                    {table.zone.toUpperCase()}
                </p>
            )}

            {/* Upcoming Reservation Badge */}
            {upcomingRes && (
                <div className="absolute top-2 right-2 flex flex-col items-end z-20 gap-1 pointer-events-auto cursor-pointer hover:scale-105 transition-transform"
                    onClick={(e) => { e.stopPropagation(); onCancelRes?.(upcomingRes.id); }}
                    title="Bronni yopish/bekor qilish">
                    <span className="px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold bg-fuchsia-600 text-white shadow-xl border border-fuchsia-400">
                        {new Date(upcomingRes.reservationTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <span className="text-[10px] uppercase font-bold bg-black/70 backdrop-blur-md px-1.5 py-0.5 rounded text-white truncate shadow-sm max-w-[80px]">
                        {upcomingRes.customerName}
                    </span>
                    {upcomingRes.advance > 0 && (
                        <span className="text-[9px] font-bold text-fuchsia-200 bg-black/50 px-1 rounded truncate max-w-[80px]">Avans: {fmt(upcomingRes.advance)}</span>
                    )}
                </div>
            )}

            <div className="flex-1" />

            {/* Amount */}
            {table.amount > 0 && (
                <p className={`text-base font-bold tabular-nums mb-2 relative z-10 tracking-tight ${isColored ? "text-white" : "text-emerald-600"}`}>
                    {fmt(table.amount)} <span className={`text-[10px] uppercase font-semibold tracking-widest ${isColored ? "text-white/80" : "text-emerald-600/70"}`}>UZS</span>
                </p>
            )}

            {/* Bottom: status badge + time */}
            <div className="flex items-center justify-between gap-1 w-full relative z-10">
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md leading-none uppercase tracking-widest
                    ${isColored ? "bg-white/20 text-white" : dark ? "bg-[#1e293b] text-slate-300" : "bg-slate-100 text-slate-700"}`}>
                    {isReceipt ? t("bill", lang) : isOccupied ? (table.waiter || t("busy", lang)) : table.status === "reserved" ? t("reservation", lang) : t("free", lang)}
                </span>
                {isOccupied && table.since && (
                    <span className="text-[10px] text-white font-bold bg-white/20 px-2 py-1 rounded-md">
                        {new Date(table.since).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                )}
            </div>
            {isSelected && <span className="absolute inset-0 rounded-xl border-4 border-blue-500 pointer-events-none z-20" />}
        </button>
    );
});

// ─── Live Clock (isolated — only this re-renders every second) ───────────────────
function LiveClock({ className, style }: { className?: string; style?: React.CSSProperties }) {
    const [t, setT] = useState(fmtSec());
    useEffect(() => { const id = setInterval(() => setT(fmtSec()), 1000); return () => clearInterval(id); }, []);
    return <span className={className} style={style}>{t}</span>;
}

// ─── Live Timer (stol band qilingan paytdan beri o'tgan vaqt) ────────────────────
function LiveTimerDisplay({ since, className }: { since: string; className?: string }) {
    const [elapsed, setElapsed] = useState("00:00:00");
    useEffect(() => {
        const tick = () => {
            const diff = Math.max(0, Math.floor((Date.now() - new Date(since).getTime()) / 1000));
            const h = Math.floor(diff / 3600);
            const m = Math.floor((diff % 3600) / 60);
            const s = diff % 60;
            setElapsed(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`);
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [since]);
    return <span className={className}>{elapsed}</span>;
}

// ─── Vaqtbay to'lov miqdorini hisoblash ─────────────────────────────────────────
function calcTimeFee(since: string | null, hourlyRate: number): number {
    if (!since || !hourlyRate) return 0;
    const minutes = Math.max(0, (Date.now() - new Date(since).getTime()) / 60000);
    return Math.round((minutes / 60) * hourlyRate);
}

function ClockWidget({ dark }: { dark: boolean }) {
    return (
        <div className={`flex items-center gap-2 px-5 py-1.5 rounded-2xl ${dark ? "bg-white/5 border border-white/10" : "bg-gradient-to-r from-sky-50 to-blue-50 border border-sky-200"}`}>
            <Clock size={14} className={dark ? "text-sky-400" : "text-sky-500"} />
            <LiveClock className={`font-black text-lg tabular-nums ${dark ? "text-sky-300" : "text-sky-700"}`} style={{ letterSpacing: "0.12em" }} />
            <span className={`text-[10px] font-semibold ${dark ? "text-slate-400" : "text-sky-400"}`}>{fmtDate()}</span>
        </div>
    );
}

// ─── Modals Copied from Dashboard ──────────────────────────────────────────
function ReservationModal({ tables, onConfirm, onClose }: {
    tables: SmartTable[];
    onConfirm: (tableId: string, guestName: string, since: string, customerPhone: string, advance: string, notes: string) => void;
    onClose: () => void;
}) {
    const freeTables = tables.filter(tb => tb.status === "free");
    
    // Extract unique zones
    const zones = Array.from(new Set(freeTables.map(t => t.zone).filter(Boolean))) as string[];
    const [zone, setZone] = useState(""); // "" means 'Barchasi' (All)
    
    const filteredTables = zone ? freeTables.filter(t => t.zone === zone) : freeTables;
    const [tableId, setTableId] = useState(filteredTables[0]?.id ?? "");

    // Sync tableId when zone changes — only depend on zone, not filteredTables (new ref every render)
    useEffect(() => {
        const current = zone ? freeTables.filter(t => t.zone === zone) : freeTables;
        if (current.length > 0 && !current.find(t => t.id === tableId)) {
            setTableId(current[0].id);
        } else if (current.length === 0) {
            setTableId("");
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [zone]);

    const [guestName, setGuestName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [advance, setAdvance] = useState("");
    const [notes, setNotes] = useState("");
    const [since, setSince] = useState(() => {
        const now = new Date();
        now.setMinutes(now.getMinutes() + 30);
        return `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
    });

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-md px-4">
            <div className="w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
                style={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(255,255,255,0.15)" }}>
                <div className="p-5 border-b border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-500/20 flex items-center justify-center">
                            <Calendar size={18} className="text-blue-400" />
                        </div>
                        <h2 className="font-bold text-white text-base">Bron qo'shish</h2>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors"><X size={20} /></button>
                </div>
                <form onSubmit={e => { e.preventDefault(); if (tableId) { onConfirm(tableId, guestName, since, customerPhone, advance, notes); onClose(); } }} className="p-5 space-y-4">
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Joy nomi (Zal)</label>
                            <select value={zone} onChange={e => setZone(e.target.value)}
                                className="w-full rounded-xl px-3 py-2.5 text-sm text-white outline-none appearance-none cursor-pointer"
                                style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }}>
                                <option value="" className="text-slate-900">Barchasi</option>
                                {zones.map(z => <option key={z} value={z} className="text-slate-900">{z}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Stol tanlang</label>
                            <select value={tableId} onChange={e => setTableId(e.target.value)} required
                                className="w-full rounded-xl px-3 py-2.5 text-sm text-white outline-none appearance-none cursor-pointer"
                                style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }}>
                                {filteredTables.length === 0 && <option value="" className="text-slate-900">Bo'sh stol yo'q</option>}
                                {filteredTables.map(tb => <option key={tb.id} value={tb.id} className="text-slate-900">{tb.name} ({tb.seats} kishi)</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Mehmon ismi</label>
                            <input type="text" value={guestName} onChange={e => setGuestName(e.target.value)} required placeholder="Ismni kiriting"
                                className="w-full rounded-xl px-3 py-2.5 text-sm text-white outline-none placeholder-slate-500"
                                style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }} />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Telefon raqami</label>
                            <PhoneInput value={customerPhone} onChange={val => setCustomerPhone(val)} 
                                className="w-full rounded-xl text-sm text-white focus-within:border-white/30"
                                style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Avans (So'm)</label>
                            <input type="number" value={advance} onChange={e => setAdvance(e.target.value)} placeholder="Avans puli" min="0" step="1000"
                                className="w-full rounded-xl px-3 py-2.5 text-sm text-white outline-none placeholder-slate-500"
                                style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }} />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Bron vaqti (Sana va Soat)</label>
                            <input type="datetime-local" value={since} onChange={e => setSince(e.target.value)} required
                                className="w-full rounded-xl px-3 py-2.5 text-sm text-white outline-none cursor-text"
                                style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", colorScheme: "dark" }} />
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Izoh / Kommentariya</label>
                        <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Deraza oldidan joy, chiroyli bezatilgan..."
                            className="w-full rounded-xl px-3 py-2.5 text-sm text-white outline-none placeholder-slate-500"
                            style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }} />
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={onClose}
                            className="flex-1 py-3 items-center justify-center rounded-xl text-slate-300 text-sm font-semibold hover:bg-white/10 transition-colors"
                            style={{ border: "1px solid rgba(255,255,255,0.15)" }}>Bekor</button>
                        <button type="submit" disabled={!tableId || filteredTables.length === 0 || !guestName}
                            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm font-bold shadow-lg disabled:opacity-40 flex items-center justify-center gap-2">
                            <Calendar size={14} /> Band qilish
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function TableActionModal({ table, onClose, onFree, onOccupy }: {
    table: SmartTable; onClose: () => void; onFree: () => void; onOccupy: () => void;
}) {
    const statusCfg: Record<string, { label: string; color: string }> = {
        free:     { label: "Bo'sh",  color: "bg-slate-500/30 text-slate-300" },
        occupied: { label: "Band",   color: "bg-emerald-500/20 text-emerald-400" },
        reserved: { label: "Bron",   color: "bg-amber-500/20 text-amber-400" },
        receipt:  { label: "Hisob",  color: "bg-blue-500/20 text-blue-400" },
    };
    const cfg = statusCfg[table.status] ?? statusCfg.free;
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-md">
            <div className="w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden"
                style={{ background: "rgba(15,23,42,0.95)", border: "1px solid rgba(255,255,255,0.15)" }}>
                <div className="p-5 border-b border-white/10 flex items-center justify-between">
                    <div>
                        <h2 className="font-bold text-white text-base">{table.name}</h2>
                        <div className="flex items-center gap-2 mt-1">
                            <Users size={12} className="text-slate-400" />
                            <span className="text-xs text-slate-400">{table.seats} kishi</span>
                            <span className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${cfg.color}`}>{cfg.label}</span>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors"><X size={20} /></button>
                </div>
                <div className="p-5 space-y-3">
                    {table.status === "occupied" && (
                        <div className="rounded-xl p-4" style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)" }}>
                            <p className="text-xs text-emerald-400 font-semibold mb-1">{table.order}</p>
                            <p className="text-xl font-black text-white">{fmt(table.amount)} so'm</p>
                            {table.since && <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1"><Clock size={10} /> {table.since} dan beri</p>}
                        </div>
                    )}
                    {table.status === "reserved" && (
                        <div className="rounded-xl p-4" style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)" }}>
                            {table.order && <p className="text-sm font-semibold text-amber-400 mb-1">Mehmon: {table.order}</p>}
                            <p className="text-xs text-slate-400 flex items-center gap-1"><Clock size={10} /> Bron: {table.since}</p>
                        </div>
                    )}
                    <div className="flex flex-col gap-2">
                        {table.status !== "free" && (
                            <button onClick={() => { onFree(); onClose(); }}
                                className="w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 text-red-400 hover:text-white transition-all"
                                style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)" }}>
                                <X size={14} /> Bo'shatish
                            </button>
                        )}
                        {table.status === "reserved" && (
                            <button onClick={() => { onOccupy(); onClose(); }}
                                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg">
                                <CheckCircle size={14} /> Tashrif buyurdi / Band qilish
                            </button>
                        )}
                        <button onClick={onClose}
                            className="w-full py-3 rounded-xl text-sm font-medium text-slate-300 hover:text-white transition-colors"
                            style={{ border: "1px solid rgba(255,255,255,0.1)" }}>Yopish</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── Main Page ──────────────────────────────────────────────────────────────────
export default function UbtPosPage() {
    const router = useRouter();
    const store = useStore();
    const tables = store.smartTables;
    const waiterName = store.kassirSession?.name ?? "Xodim";
    const _sess = store.kassirSession || (store as any).deviceSession;
    const { perms: _perms, isFullAccess: _isFullAccess, canPayCash, canPayCard, canPayDebt } = getPosPaymentPermissions(_sess);
    // Eski "hasPaymentPerm" — hech bo'lmaganda bitta to'lov usuli bo'lsa
    const hasPaymentPerm = _isFullAccess || canPayCash || canPayCard || canPayDebt;
    // Chegirma
    const hasDiscountPerm = _isFullAccess || _perms.includes("discounts") || _perms.includes("canDiscount");
    // Bekor qilish / o'chirish
    const hasVoidPerm   = _isFullAccess || _perms.includes("canVoidOrder") || _perms.includes("refunds") || (_sess as any)?.role === "Menejer";
    // Vozvrat (refund)
    const hasRefundPerm = _isFullAccess || _perms.includes("canRefund") || _perms.includes("refunds");
    // Smenani yopish
    const hasCloseShiftPerm = _isFullAccess || _perms.includes("canCloseShift") || (_sess as any)?.role === "Menejer";
    // Avtomat chek chiqarish — sessiyadan to'g'ridan o'qiladi (staff-pin API qaytaradi)
    const autoPrintReceipt: boolean = (_sess as any)?.autoPrintReceipt !== false;

    const [printerStatus, setPrinterStatus] = useState<{ id: string; name: string; online: boolean }[]>([]);
    const [pingStatus, setPingStatus] = useState<Record<string, "ok" | "fail" | "checking">>({});
    const [tab, setTab] = useState<"tables" | "takeaway" | "delivery" | "reservation">("tables");
    const [showLanDiscover, setShowLanDiscover] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [showRefundModal, setShowRefundModal] = useState(false);
    const [showScreensaver, setShowScreensaver] = useState(false);

    // ─── Auth Guard: sessiya yo'q bo'lsa login sahifasiga yo'naltirish ───────
    useEffect(() => {
        if (store.kassirSession || showScreensaver) return;
        // Agar offline bo'lsa va deviceSession bo'lsa — ishlayveradi
        if (typeof navigator !== "undefined" && !navigator.onLine && store.deviceSession) return;
        let cancelled = false;
        fetch("/api/auth/me", { cache: "no-store" })
            .then(r => {
                if (!cancelled && !r.ok) {
                    router.replace("/kassa/login");
                }
            })
            .catch(() => {
                if (!cancelled && !store.deviceSession) {
                    router.replace("/kassa/login");
                }
            });
        return () => { cancelled = true; };
    }, [store.kassirSession, store.deviceSession, showScreensaver, router]);

    // ─── POS REJIMI: KLASSIK / R-KEEPER ──────────────────────────────────────
    const [uiMode, setUiModeRaw] = useState<PosUiMode>(() => {
        try {
            const saved = localStorage.getItem("eviko_pos_ui_mode");
            if (saved === "classic" || saved === "rkeeper") return saved as PosUiMode;
        } catch {}
        return "rkeeper";
    });
    const setUiMode = useCallback((mode: PosUiMode) => {
        setUiModeRaw(mode);
        try { localStorage.setItem("eviko_pos_ui_mode", mode); } catch {}
    }, []);
    const [selectedZone, setSelectedZone] = useState<string>("all");

    // ─── OFFLINE MODE STATES & SYNC ──────────────────────────────────────────
    const [isOnline, setIsOnline] = useState<boolean>(true);
    const isOnlineRef = useRef<boolean>(true);
    useEffect(() => { isOnlineRef.current = isOnline; }, [isOnline]);
    const [pendingOfflineCount, setPendingOfflineCount] = useState<number>(0);
    const [isSyncingOffline, setIsSyncingOffline] = useState<boolean>(false);
    const syncInFlightRef = useRef<boolean>(false);
    const pingFailStreakRef = useRef<number>(0);

    // ── Wi-Fi Hub & App Mode ──────────────────────────────────────────────────
    const [localWifiIps, setLocalWifiIps] = useState<string[]>([]);
    const [primaryWifiIp, setPrimaryWifiIp] = useState<string>("");
    const [showWifiModal, setShowWifiModal] = useState<boolean>(false);
    const [currentAppMode, setCurrentAppMode] = useState<string>(() => {
        if (typeof window !== "undefined") {
            try { return localStorage.getItem("pos_app_mode") || "hybrid"; } catch {}
        }
        return "hybrid";
    });
    const [wifiCopied, setWifiCopied] = useState<boolean>(false);

    // Wi-Fi waiter URL
    const waiterWifiUrl = useMemo(() => {
        const ip = primaryWifiIp || (typeof window !== "undefined" ? window.location.hostname : "127.0.0.1");
        return `http://${ip}:3000/mobile/waiter`;
    }, [primaryWifiIp]);

    const syncPendingOfflineOrders = useCallback(async () => {
        if (typeof window === "undefined" || syncInFlightRef.current) return;
        syncInFlightRef.current = true;
        try {
            const pending = await getPendingOfflineOrders();
            if (!pending || pending.length === 0) {
                setPendingOfflineCount(0);
                return;
            }
            setIsSyncingOffline(true);
            const sessState = useStore.getState();
            const token = sessState.kassirSession?.token || sessState.deviceSession?.token;
            const hdrs: Record<string, string> = { "Content-Type": "application/json" };
            if (token) hdrs["Authorization"] = `Bearer ${token}`;

            const res = await fetch("/api/eviko/pos/sync-offline", {
                method: "POST",
                headers: hdrs,
                body: JSON.stringify({ orders: pending }),
            });
            if (res.ok) {
                const data = await res.json();
                if (data.syncedOrderIds?.length > 0) {
                    await markOfflineOrdersSynced(data.syncedOrderIds);
                    const remaining = await getPendingOrdersCount();
                    setPendingOfflineCount(remaining);
                    setIsOnline(true);
                    clearSyncedOfflineOrders().catch(() => {});
                }
            }
        } catch (e) {
            console.warn("[offlineSync]", e);
        } finally {
            syncInFlightRef.current = false;
            setIsSyncingOffline(false);
        }
    }, []);

    useEffect(() => {
        let pingInFlight = false;
        getPendingOrdersCount().then(c => setPendingOfflineCount(c));

        const checkConnection = async () => {
            if (pingInFlight) return;
            pingInFlight = true;
            try {
                if ((window as any).ipcAPI?.checkOnline) {
                    const online = await (window as any).ipcAPI.checkOnline().catch(() => false);
                    if (online) {
                        pingFailStreakRef.current = 0;
                        setIsOnline(true);
                        const cnt = await getPendingOrdersCount();
                        setPendingOfflineCount(cnt);
                        if (cnt > 0) syncPendingOfflineOrders();
                    } else {
                        pingFailStreakRef.current += 1;
                        if (pingFailStreakRef.current >= 2 || !navigator.onLine) setIsOnline(false);
                    }
                } else {
                    const controller = new AbortController();
                    const timeoutId = setTimeout(() => controller.abort(), 3500);
                    try {
                        const res = await fetch("/api/ping", { signal: controller.signal, cache: "no-store" });
                        clearTimeout(timeoutId);
                        if (res.ok) {
                            pingFailStreakRef.current = 0;
                            setIsOnline(true);
                            const cnt = await getPendingOrdersCount();
                            setPendingOfflineCount(cnt);
                            if (cnt > 0) syncPendingOfflineOrders();
                        } else {
                            pingFailStreakRef.current += 1;
                            if (pingFailStreakRef.current >= 2) setIsOnline(false);
                        }
                    } catch {
                        clearTimeout(timeoutId);
                        pingFailStreakRef.current += 1;
                        if (pingFailStreakRef.current >= 2 || !navigator.onLine) setIsOnline(false);
                    }
                }
            } finally {
                pingInFlight = false;
            }
        };

        const handleOnline = () => {
            pingFailStreakRef.current = 0;
            checkConnection();
        };
        const handleOffline = () => {
            pingFailStreakRef.current = 2;
            setIsOnline(false);
        };

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);

        // Dastlabki tekshiruv
        checkConnection();

        // Har 10 soniyada ulanishni tekshirish va sinxronizatsiya
        const checkTimer = setInterval(checkConnection, 10000);

        return () => {
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
            clearInterval(checkTimer);
        };
    }, [syncPendingOfflineOrders]);

    // ── Wi-Fi IP & App Mode fetch ─────────────────────────────────────────────
    useEffect(() => {
        const fetchNetworkInfo = async () => {
            try {
                const res = await fetch("/api/eviko/pos/network-info", { cache: "no-store" });
                if (res.ok) {
                    const data = await res.json();
                    if (data.ips?.length) {
                        const parsed = (data.ips as any[]).map(x => typeof x === "string" ? x : (x?.address || "")).filter(Boolean);
                        if (parsed.length) setLocalWifiIps(parsed);
                    }
                    if (data.primaryIp) {
                        const pIp = typeof data.primaryIp === "string" ? data.primaryIp : ((data.primaryIp as any)?.address || "");
                        if (pIp) setPrimaryWifiIp(pIp);
                    }
                }
            } catch { /* silent */ }
        };
        fetchNetworkInfo();

        // Electron IPC orqali app mode + localStorage fallback
        const ipc = (window as any).ipcAPI;
        // Avval localStorage dan o'qiymiz (tez va ishonchli)
        try {
            const savedMode = localStorage.getItem("pos_app_mode");
            if (savedMode) setCurrentAppMode(savedMode);
        } catch {}
        // Keyin IPC dan — Electron da aniqroq
        if (ipc?.getAppMode) {
            ipc.getAppMode().then((mode: string) => {
                if (mode) {
                    setCurrentAppMode(mode);
                    try { localStorage.setItem("pos_app_mode", mode); } catch {}
                }
            }).catch(() => {});
        }
        if (ipc?.getLocalIps) {
            ipc.getLocalIps().then((ips: any[]) => {
                if (ips?.length) {
                    const parsed = ips.map(x => typeof x === "string" ? x : (x?.address || "")).filter(Boolean);
                    if (parsed.length) {
                        setLocalWifiIps(parsed);
                        setPrimaryWifiIp(parsed[0]);
                    }
                }
            }).catch(() => {});
        }
        // Har 60 soniyada network-info yangilash
        const netTimer = setInterval(fetchNetworkInfo, 60000);
        return () => clearInterval(netTimer);
    }, []);

    // Background selection states
    const [posBg, setPosBg] = useState("");
    const [showPosBgMenu, setShowPosBgMenu] = useState(false);

    useEffect(() => {
        const savedBg = localStorage.getItem("eviko_pos_bg");
        if (savedBg) setPosBg(savedBg);
    }, []);

    const changePosBg = (val: string) => {
        setPosBg(val);
        localStorage.setItem("eviko_pos_bg", val);
        setShowPosBgMenu(false);
    };
    const [lanDiscoveredList, setLanDiscoveredList] = useState<{ ip: string; port: number; method?: string; name?: string }[]>([]);
    const [loadingLanDiscover, setLoadingLanDiscover] = useState(false);
    const [lanSaving, setLanSaving] = useState("");
    const [lanDebugInfo, setLanDebugInfo] = useState("");
    const [lanManualIp, setLanManualIp] = useState("");




    useEffect(() => {
        const sess = store.kassirSession || store.deviceSession;
        if (sess?.id === "admin") return;

        const rawPerms = sess?.permissions || [];
        const perms: string[] = Array.isArray(rawPerms) ? rawPerms : (typeof rawPerms === "string" ? (() => { try { return JSON.parse(rawPerms); } catch { return []; } })() : []);
        const hasAnyOrderType = perms.some(p => ["zal", "delivery", "takeaway"].includes(p));
        const canZal = perms.includes("zal") || !hasAnyOrderType;
        const canDelivery = perms.includes("delivery") || !hasAnyOrderType;
        const canTakeaway = perms.includes("takeaway") || !hasAnyOrderType;

        const isOfitsiant = ((sess as any)?.role === "Ofitsiant" || perms.includes("Ofitsiant"));
        if (isOfitsiant && !hasAnyOrderType) return;

        if (tab === "tables" && !canZal) {
            if (canTakeaway) setTab("takeaway");
            else if (canDelivery) setTab("delivery");
        } else if (tab === "takeaway" && !canTakeaway) {
            if (canZal) setTab("tables");
            else if (canDelivery) setTab("delivery");
        } else if (tab === "delivery" && !canDelivery) {
            if (canZal) setTab("tables");
            else if (canTakeaway) setTab("takeaway");
        }
    }, [store.kassirSession, store.deviceSession, tab]);

    const [zone, setZone] = useState("all");
    const [selTable, setSelTable] = useState<SmartTable | null>(null);
    const [activeShot, setActiveShot] = useState<number>(1);
    const [actionTable, setActionTable] = useState<SmartTable | null>(null);
    const [showReservation, setShowReservation] = useState(false);
    const [reservations, setReservations] = useState<any[]>([]);

    // Ochiq turgan stolni store.smartTables bilan sinxron ushlab turish (masalan "Boshlash" taymeri yoki status yangilanganda)
    useEffect(() => {
        if (!selTable) return;
        const fresh = store.smartTables.find(t => t.id === selTable.id);
        if (fresh && (
            fresh.status !== selTable.status ||
            fresh.since !== selTable.since ||
            fresh.amount !== selTable.amount ||
            fresh.waiter !== selTable.waiter ||
            fresh.serviceFee !== selTable.serviceFee
        )) {
            setSelTable(fresh);
        }
    }, [store.smartTables, selTable]);

    const fetchReservations = useCallback(async () => {
        const sessState = useStore.getState();
        const token = sessState.kassirSession?.token || sessState.deviceSession?.token;
        if (!token) return;
        try {
            const res = await fetch("/api/eviko/reservations", { headers: { "Authorization": `Bearer ${token}` } });
            if (res.ok) {
                const data = await res.json();
                setReservations(data.reservations || []);
            }
        } catch {}
    }, []);

    useEffect(() => {
        // Oflayn keshdan stollarni darhol tiklash (agar hali yuklanmagan bo'lsa)
        if (!store.smartTables || store.smartTables.length === 0) {
            getMasterCache<any[]>("smart_tables").then(cached => {
                if (cached && cached.length > 0 && (!useStore.getState().smartTables || useStore.getState().smartTables.length === 0)) {
                    useStore.setState({ smartTables: cached });
                }
            }).catch(() => {});
        }
        fetchReservations();
        fetchCurrentShift();
        const intv = setInterval(fetchReservations, 30000); // 30 soniya
        return () => clearInterval(intv);
    }, [fetchReservations]);


    const handleCancelRes = useCallback((resId: string) => {
        if (!window.confirm("Tanlangan bronni bekor qilasizmi yoki yopasizmi? (Ekranda o'chadi)")) return;
        const token = store.kassirSession?.token || store.deviceSession?.token;
        if (!token) return;
        fetch("/api/eviko/reservations", {
            method: "PUT", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify({ id: resId, status: "completed" })
        }).then(fetchReservations);
    }, [store.deviceSession, store.kassirSession, fetchReservations]);

    const [lang, setLang] = useState<Lang>(() => (typeof window !== "undefined" ? (localStorage.getItem("pos_lang") as Lang) ?? "uz" : "uz"));
    const [dark, setDark] = useState<boolean>(false);

    // Dark mode va app mode ni client-side da o'qish (SSR hydration mismatch oldini olish)
    useEffect(() => {
        try {
            const saved = localStorage.getItem("pos_dark");
            if (saved === "true") setDark(true);
        } catch {}
    }, []);

    const toggleDark = () => {
        setDark(prev => {
            const next = !prev;
            try { localStorage.setItem("pos_dark", String(next)); } catch {}
            return next;
        });
    };
    const [isFullscreen, setIsFullscreen] = useState(false);
    const toggleLang = () => { const nl = lang === "uz" ? "ru" : "uz"; setLang(nl); localStorage.setItem("pos_lang", nl); };
    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
            setIsFullscreen(true);
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
                setIsFullscreen(false);
            }
        }
    };


    // Takeaway/Delivery customer info
    const [custName, setCustName] = useState("");
    const [custPhone, setCustPhone] = useState("");
    const [custAddr, setCustAddr] = useState("");
    const [showDlClientModal, setShowDlClientModal] = useState(false);
    // Table order confirm state (for right panel Tasdiqlash button)
    const [tableConfirmed, setTableConfirmed] = useState(false);
    const [tableConfirming, setTableConfirming] = useState(false);

    const [cancelPrompt, setCancelPrompt] = useState<{ action: () => void } | null>(null);
    const [cancelInput, setCancelInput] = useState("");
    const [cancelError, setCancelError] = useState("");

    const requireCancelCode = (action: () => void) => {
        if (hasVoidPerm) {
            action();
            return;
        }
        const adminCode = _menuCache?.cancelCode;
        if (!adminCode) {
            alert("Sizda bekor qilish huquqi yo'q. Iltimos adminga murojaat qiling.");
            return;
        }
        setCancelInput("");
        setCancelError("");
        setCancelPrompt({ action });
    };

    const handleUpdateTableItem = async (c: any, delta: number) => {
        if (!selTable) return;
        const updateLocalAndDb = async () => {
            // Multi-shot: update active shot's cart; else update tableOrders
            const shotState = tableShotMap[selTable.id];
            const activeShotObj = shotState?.shots.find(s => s.id === shotState.activeShot);
            const currentOrders: any[] = activeShotObj ? activeShotObj.cart : (tableOrders[selTable.id] || []);

            let newQty = c.qty + delta;
            const isWt = c.item?.unit?.toLowerCase().match(/kg|gr|g|litr|l|кг|гр/);
            if (!isWt) { newQty = Math.max(0, Math.round(newQty)); }
            else { newQty = Math.max(0, parseFloat(newQty.toFixed(3))); }

            const cancelledQty = c.qty - newQty;

            let nextOrders = currentOrders.map((o: any) => 
                o.item.id === c.item.id && !!o.isSaboy === !!c.isSaboy && (o.shotId || 1) === activeShot
                    ? { ...o, qty: newQty, printedQty: Math.min(o.printedQty || 0, newQty) } 
                    : o
            );
            nextOrders = nextOrders.filter((o: any) => o.qty > 0);

            if (activeShotObj) {
                setTableShotMap(prev => ({
                    ...prev,
                    [selTable.id]: { ...prev[selTable.id], shots: prev[selTable.id].shots.map(s => s.id === shotState.activeShot ? { ...s, cart: nextOrders } : s) }
                }));
            } else {
                setTableOrders({ ...tableOrders, [selTable.id]: nextOrders });
            }

            const token = store.kassirSession?.token || store.deviceSession?.token;
            const hdrs: Record<string, string> = { "Content-Type": "application/json" };
            if (token) hdrs["Authorization"] = `Bearer ${token}`;

            if (selTable.status !== "free") {
                await fetch("/api/eviko/orders-db", {
                    method: "PUT", headers: hdrs,
                    body: JSON.stringify({ tableId: selTable.id, items: nextOrders, waiterName: store.kassirSession?.name })
                }).catch(() => {});
                store.fetchSmartTables();
            }
            
            if (cancelledQty > 0) {
                // ⚠️ FIX: /api/eviko/returns faqat HAQIQATAN TO'LANGAN cheklar uchun ishlatiladi (SalesReturn).
                // Stoldagi buyurtma hali to'lanmagan — bu faqat buyurtma tahrirlash (bekor qilish),
                // shuning uchun returns API chaqirish xato. Faqat oshxona cheki chiqaramiz.

                // Print cancellation to kitchen if it was already printed
                const printedCancelledQty = Math.max(0, (c.printedQty || 0) - newQty);
                if (printedCancelledQty > 0 && c.item?.printerIp) {
                    const now = new Date();
                    const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
                    sendPrintJob({
                        printerIp: c.item.printerIp,
                        port: 9100,
                        receiptType: "kitchen",
                        tableName: selTable.name,
                        time: timeStr,
                        items: [{
                            name: c.isSaboy ? `📦 ${c.item.name} (- Saboy -)` : c.item.name,
                            qty: printedCancelledQty,
                            price: c.item.price,
                            unit: c.item.unit
                        }],
                        total: c.item.price * printedCancelledQty,
                        isCancellation: true
                    }, hdrs).catch(() => {});
                }
            }
        };

        if (delta < 0) { requireCancelCode(updateLocalAndDb); } 
        else { updateLocalAndDb(); }
    };

    // ─── Order types ───────────────────────────────────────────────────────────
    type LocalOrder = { id: number; num: number; total: number; name: string; phone: string; addr?: string; time: string; status: "pending" | "delivering" | "done"; courierId?: string; courierName?: string; items: CartItem[]; };

    // ─── Takeaway orders — DB-backed (+ localStorage fallback during session) ──
    const [twOrders, setTwOrders] = useState<LocalOrder[]>([]);
    const [dlOrders, setDlOrders] = useState<LocalOrder[]>([]);
    const [couriers, setCouriers] = useState<{id: string, name: string, role: string}[]>([]);
    const twCounterRef = useRef(1);

    // Sync twOrders to localStorage to prevent data loss on page refresh
    const [isTwLoaded, setIsTwLoaded] = useState(false);
    useEffect(() => {
        try {
            const saved = localStorage.getItem("ubt_pos_twOrders");
            if (saved) { setTwOrders(JSON.parse(saved)); }
        } catch (e) { console.error("Failed to load twOrders", e); }
        setIsTwLoaded(true);
    }, []);

    useEffect(() => {
        if (!isTwLoaded) return;
        localStorage.setItem("ubt_pos_twOrders", JSON.stringify(twOrders));
    }, [twOrders, isTwLoaded]);

    // saveTwOrders: POST paid takeaway order to DB (Transaction). Fallback to offline storage if network fails
    const saveTwOrders = async (cartItems: CartItem[], custName: string, custPhone: string, payMethod: string, customerId?: string, payments?: {method: string; amount: number}[]) => {
        const token = store.kassirSession?.token || store.deviceSession?.token;
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        const total = Math.round(cartItems.reduce((s, c) => s + c.item.price * c.qty, 0));
        let savedOnline = false;

        try {
            const res = await fetch("/api/eviko/takeaway", {
                method: "POST", headers: hdrs,
                body: JSON.stringify({
                    name: custName, phone: custPhone,
                    items: cartItems,
                    paymentMethod: payMethod,
                    payments,
                    customerId,
                    total,
                    waiterName: store.kassirSession?.name,
                }),
            });
            if (res.ok) {
                savedOnline = true;
            } else if (res.status !== 502 && res.status !== 503 && res.status !== 504) {
                const errData = await res.json().catch(() => ({}));
                alert(errData.error || "Olib ketish to'lovida xatolik yuz berdi.");
                return;
            }
        } catch (e) {
            console.warn("[saveTwOrders] Serverga ulanish xatosi:", e);
        }

        if (!savedOnline) {
            try {
                await addOfflineOrder({
                    tableName: `S soboy: ${custName || "Mijoz"}`,
                    waiterName: store.kassirSession?.name || "Kassir",
                    items: cartItems.filter((c: any) => c?.item).map((c: any) => ({
                        id: c.item.id,
                        name: c.item.name,
                        qty: c.qty,
                        price: c.item.price,
                        printerIp: (c.item as any)?.printerIp,
                    })),
                    paymentMethod: payMethod,
                    payments,
                    total,
                    customerId: customerId || null,
                });
                setPendingOfflineCount(prev => prev + 1);
                setIsOnline(false);
            } catch (err) {
                console.error("[saveTwOrders offline save err]", err);
            }
        }
    };

    // saveDlOrders: POST to /api/eviko/yetkazish then update local state. Fallback to offline storage
    const saveDlOrders = async (cartItems: CartItem[], custName: string, custPhone: string, custAddr: string, payMethod: string, customerId?: string, payments?: {method: string; amount: number}[]) => {
        const token = store.kassirSession?.token || store.deviceSession?.token;
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        const total = Math.round(cartItems.reduce((s, c) => s + c.item.price * c.qty, 0));
        let savedOnline = false;

        try {
            const res = await fetch("/api/eviko/yetkazish", {
                method: "POST", headers: hdrs,
                body: JSON.stringify({
                    customerName: custName, customerPhone: custPhone, address: custAddr,
                    items: cartItems.filter((c: any) => c?.item).map((c: any) => ({ name: c.item.name, qty: c.qty, price: c.item.price })),
                    totalAmount: total,
                    paymentMethod: payMethod,
                    payments,
                    customerId,
                }),
            });
            if (res.ok) {
                savedOnline = true;
            } else if (res.status !== 502 && res.status !== 503 && res.status !== 504) {
                const errData = await res.json().catch(() => ({}));
                alert(errData.error || "Dostavka buyurtmasini saqlashda xatolik yuz berdi.");
                return;
            }
        } catch (e) {
            console.warn("[saveDlOrders] Serverga ulanish xatosi:", e);
        }

        if (!savedOnline) {
            try {
                await addOfflineOrder({
                    tableName: `Dostavka: ${custName || "Mijoz"} (${custAddr || ""})`,
                    waiterName: store.kassirSession?.name || "Kassir",
                    items: cartItems.filter((c: any) => c?.item).map((c: any) => ({
                        id: c.item.id,
                        name: c.item.name,
                        qty: c.qty,
                        price: c.item.price,
                        printerIp: (c.item as any)?.printerIp,
                    })),
                    paymentMethod: payMethod,
                    payments,
                    total,
                    customerId: customerId || null,
                });
                setPendingOfflineCount(prev => prev + 1);
                setIsOnline(false);
            } catch (err) {
                console.error("[saveDlOrders offline save err]", err);
            }
        }

        // Add to local state immediately (optimistic)
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
        setDlOrders(prev => [{
            id: Date.now(), num: prev.length + 1, total,
            name: custName, phone: custPhone, addr: custAddr,
            time: timeStr, status: "pending" as const, items: cartItems,
        }, ...prev]);
    };

    const [selOrder, setSelOrder] = useState<LocalOrder | null>(null);
    const [payingOrder, setPayingOrder] = useState(false);
    const [addMoreOrder, setAddMoreOrder] = useState(false);
    const [showTwMenu, setShowTwMenu] = useState(false);
    const [showDlMenu, setShowDlMenu] = useState(false);
    const [newOrderCart, setNewOrderCart] = useState<CartItem[]>([]);
    const [newOrderPaying, setNewOrderPaying] = useState(false);
    const [tableView, setTableView] = useState<"order" | "menu">("order");
    const [showTablePay, setShowTablePay] = useState(false);
    const [tablePayLoading, setTablePayLoading] = useState(false);
    const [showPrinterPick, setShowPrinterPick] = useState(false);
    const [availablePrinters, setAvailablePrinters] = useState<{id:string;name:string;ipAddress:string}[]>([]);
    const [isSaboyMode, setIsSaboyMode] = useState(false);

    // ─── Table Transfer (Stol Almashtirish) state ─────────────────────────────
    const [showTransferModal, setShowTransferModal] = useState(false);
    const [transferLoading, setTransferLoading] = useState(false);
    const [transferPwInput, setTransferPwInput] = useState("");
    const [transferPwError, setTransferPwError] = useState("");
    const [transferStep, setTransferStep] = useState<"auth" | "pick">("auth");
    
    // ─── Tayyorlash vaqti (Preparation Time) state (REMOVED) ─────────────────────────────

    // ─── Smena Boshqaruvi (Cash Shift Management) ────────────────────────────────
    const [currentShift, setCurrentShift] = useState<any>(null);
    const [showOpenShift, setShowOpenShift] = useState(false);
    const [showCloseShift, setShowCloseShift] = useState(false);
    const [shiftInitialCash, setShiftInitialCash] = useState("");
    const [shiftActualCash, setShiftActualCash] = useState("");
    const [shiftLoading, setShiftLoading] = useState(false);
    const [shiftChecked, setShiftChecked] = useState(false);

    const fetchCurrentShift = async () => {
        const token = store.kassirSession?.token || store.deviceSession?.token;
        const hdrs: Record<string, string> = {};
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        try {
            const res = await fetch("/api/eviko/shifts/current", { headers: hdrs });
            if (res.ok) {
                const data = await res.json();
                setCurrentShift(data.shift || null);
                if (data.shift) {
                    saveMasterCache("current_shift", data.shift);
                    try { localStorage.setItem("pos_current_shift", JSON.stringify(data.shift)); } catch {}
                } else {
                    saveMasterCache("current_shift", null);
                    try { localStorage.removeItem("pos_current_shift"); } catch {}
                }
                setShiftChecked(true);
                return;
            }
        } catch {}

        // Tarmoq ishlamasa (offline) — keshdan tiklaymiz
        try {
            const cachedShift = await getMasterCache<any>("current_shift");
            if (cachedShift) {
                setCurrentShift(cachedShift);
            } else {
                const local = localStorage.getItem("pos_current_shift");
                if (local) {
                    setCurrentShift(JSON.parse(local));
                }
            }
        } catch {}
        setShiftChecked(true);
    };

    const handleOpenShift = async () => {
        setShiftLoading(true);
        const token = store.kassirSession?.token || store.deviceSession?.token;
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        const staffName = store.kassirSession?.name || store.deviceSession?.name || "Kassir";
        const initCash = parseFloat(shiftInitialCash) || 0;

        try {
            const res = await fetch("/api/eviko/shifts/open", {
                method: "POST", headers: hdrs,
                body: JSON.stringify({
                    initialCash: initCash,
                    staffName
                })
            });
            if (res.ok) {
                const data = await res.json();
                setCurrentShift(data.shift);
                saveMasterCache("current_shift", data.shift);
                try { localStorage.setItem("pos_current_shift", JSON.stringify(data.shift)); } catch {}
                setShowOpenShift(false);
                setShiftInitialCash("");
                setShiftLoading(false);
                return;
            } else {
                const data = await res.json().catch(() => ({}));
                if (res.status !== 502 && res.status !== 503 && res.status !== 504) {
                    alert(data.error || "Xatolik yuz berdi");
                    setShiftLoading(false);
                    return;
                }
            }
        } catch (e) {
            console.warn("[handleOpenShift] Tarmoq xatosi, oflayn smena ochilmoqda...", e);
        }

        // Offline smena ochish fallback
        const offlineShift = {
            id: `OFFLINE-SHIFT-${Date.now()}`,
            staffName,
            initialCash: initCash,
            startTime: new Date().toISOString(),
            status: "open",
            isOffline: true,
        };
        setCurrentShift(offlineShift as any);
        saveMasterCache("current_shift", offlineShift);
        try { localStorage.setItem("pos_current_shift", JSON.stringify(offlineShift)); } catch {}
        setShowOpenShift(false);
        setShiftInitialCash("");
        setShiftLoading(false);
        alert("🟢 Oflayn rejimda smena ochildi! Savdolar lokal xotirada saqlanadi.");
    };

    const handleCloseShift = async () => {
        setShiftLoading(true);
        const token = store.kassirSession?.token || store.deviceSession?.token;
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        const actCash = parseFloat(shiftActualCash) || 0;

        try {
            if (currentShift?.id && !String(currentShift.id).startsWith("OFFLINE-")) {
                const res = await fetch("/api/eviko/shifts/close", {
                    method: "POST", headers: hdrs,
                    body: JSON.stringify({
                        shiftId: currentShift?.id,
                        actualCash: actCash
                    })
                });
                if (res.ok) {
                    const data = await res.json();
                    setCurrentShift(null);
                    saveMasterCache("current_shift", null);
                    try { localStorage.removeItem("pos_current_shift"); } catch {}
                    setShowCloseShift(false);
                    setShiftActualCash("");
                    // Show Z-report summary
                    const s = data.shift;
                    const dur = s.endTime && s.startTime
                        ? Math.round((new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / 60000)
                        : 0;
                    alert(`✅ SMENA YOPILDI (Z-OTCHYOT)\n\n` +
                        `📅 Davomiyligi: ${Math.floor(dur/60)}h ${dur%60}m\n` +
                        `💰 Savdo jami: ${fmt(s.salesTotal)}\n` +
                        `🏦 Naqd pul: ${fmt(s.salesTotal - s.cardTotal - s.mixedTotal)}\n` +
                        `💳 Terminal: ${fmt(s.cardTotal)}\n` +
                        `🔀 Aralash: ${fmt(s.mixedTotal)}\n` +
                        `📤 Xarajatlar: ${fmt(s.expensesTotal)}\n` +
                        `─────────────────\n` +
                        `🧾 Kutilgan naqd: ${fmt(s.expectedCash)}\n` +
                        `💵 Haqiqiy naqd: ${fmt(s.actualCash)}\n` +
                        `${s.difference >= 0 ? "✅" : "❌"} Farq: ${s.difference >= 0 ? "+" : ""}${fmt(s.difference)}`
                    );
                    setShiftLoading(false);
                    return;
                }
            }
        } catch {}

        // Offline yoki xatolikda lokal yopish
        setCurrentShift(null);
        saveMasterCache("current_shift", null);
        try { localStorage.removeItem("pos_current_shift"); } catch {}
        setShowCloseShift(false);
        setShiftActualCash("");
        setShiftLoading(false);
        alert(`✅ OFLAYN SMENA YOPILDI\n\nHaqiqiy kiritilgan naqd: ${fmt(actCash)} so'm`);
    };


    useEffect(() => {
        if (!selTable) setIsSaboyMode(false);
    }, [selTable]);

    const handleReservation = async (tableId: string, guestName: string, since: string, customerPhone: string, advance: string, notes: string) => {
        const token = store.kassirSession?.token || store.deviceSession?.token;
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        
        try {
            await fetch("/api/eviko/reservations", {
                method: "POST", headers: hdrs,
                body: JSON.stringify({ 
                    tableId, 
                    guestName,
                    customerPhone,
                    advance,
                    notes,
                    reservationTime: since 
                })
            });
            fetchReservations();
        } catch {}
    };

    // ─── handleTransferShot: active shotni boshqa stolga ko'chirish ─────────────
    const handleTransferShot = async (targetTable: SmartTable) => {
        if (!selTable) return;
        setTransferLoading(true);
        const token = store.kassirSession?.token || store.deviceSession?.token;
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        const getHdrs: Record<string, string> = {};
        if (token) getHdrs["Authorization"] = `Bearer ${token}`;

        try {
            // ── 1. DB'dan eski stolning HAQIQIY ma'lumotlarini olish ──────────
            const freshRes = await fetch(`/api/eviko/orders-db?tableId=${selTable.id}`, { headers: getHdrs });
            if (!freshRes.ok) throw new Error("Eski stol ma'lumotlarini yuklab bo'lmadi");
            const freshData = await freshRes.json();
            const allOrders: any[] = Array.isArray(freshData.items) ? freshData.items : [];

            const shotItems = allOrders.filter((c: any) => (c.shotId || 1) === activeShot);
            const remainingItems = allOrders.filter((c: any) => (c.shotId || 1) !== activeShot);

            if (shotItems.length === 0) {
                alert("Bu shot bo'sh — ko'chiradigan zakaz yo'q");
                setTransferLoading(false);
                return;
            }

            // ── 2. Eski stoldan barcha cart yozuvlarini o'chirish ────────────
            const delRes = await fetch(`/api/eviko/orders-db?tableId=${selTable.id}`, { method: "DELETE", headers: hdrs });
            if (!delRes.ok) throw new Error("Eski stoldan o'chirishda xatolik");

            // ── 3. Agar eski stolda boshqa shotlar bo'lsa — ularni qayta saqlash
            if (remainingItems.length > 0) {
                const putRes = await fetch("/api/eviko/orders-db", {
                    method: "PUT", headers: hdrs,
                    body: JSON.stringify({ tableId: selTable.id, items: remainingItems, waiterName: store.kassirSession?.name })
                });
                if (!putRes.ok) throw new Error("Eski stol qolgan buyurtmalarini saqlashda xatolik");
            }

            // ── 4. Yangi stolning mavjud shotlarini aniqlash ─────────────────
            const targetRes = await fetch(`/api/eviko/orders-db?tableId=${targetTable.id}`, { headers: getHdrs });
            const targetData = targetRes.ok ? await targetRes.json() : { items: [] };
            const targetOrders: any[] = Array.isArray(targetData.items) ? targetData.items : [];
            const existingShots = Array.from(new Set(targetOrders.map((o: any) => o.shotId || 1))) as number[];
            const newShotId = existingShots.length > 0 ? Math.max(...existingShots) + 1 : 1;
            const transferredItems = shotItems.map((c: any) => ({ ...c, shotId: newShotId }));

            // ── 5. Yangi stolga ko'chirilgan shotni qo'shish ─────────────────
            const postRes = await fetch("/api/eviko/orders-db", {
                method: "POST", headers: hdrs,
                body: JSON.stringify({
                    tableId: targetTable.id,
                    items: transferredItems,
                    waiterName: store.kassirSession?.name,
                    replace: false,
                    skipAutoPrint: true,
                })
            });
            if (!postRes.ok) throw new Error("Yangi stolga saqlashda xatolik");

            // ── 6. Ikkala stolning local state'ni DB'dan qayta yuklash ────────
            const [oldRefresh, newRefresh] = await Promise.all([
                fetch(`/api/eviko/orders-db?tableId=${selTable.id}`, { headers: getHdrs }),
                fetch(`/api/eviko/orders-db?tableId=${targetTable.id}`, { headers: getHdrs }),
            ]);
            const oldItems = oldRefresh.ok ? ((await oldRefresh.json()).items || []) : [];
            const newItems = newRefresh.ok ? ((await newRefresh.json()).items || []) : [];

            setTableOrders(prev => ({
                ...prev,
                [selTable.id]: oldItems,
                [targetTable.id]: newItems,
            }));

            store.fetchSmartTables();
            setShowTransferModal(false);
            setSelTable(null);
            alert(`✅ ${activeShot}-Chek → "${targetTable.name}" stolga muvaffaqiyatli ko'chirildi!`);
        } catch (err: any) {
            console.error("[handleTransferShot]", err);
            alert(`Ko'chirishda xatolik: ${err?.message || "Qaytadan urinib ko'ring."}`);
        } finally {
            setTransferLoading(false);
        }
    };

    type TableOrdersType = Record<string, { item: any; qty: number; unit?: string; shotId?: number; printedQty?: number; isSaboy?: boolean; }[]>;

    // ─── Table orders — DB-backed + localStorage fallback ────────────────────────
    const [tableOrders, setTableOrdersRaw] = useState<TableOrdersType>(() => {
        // Sahifa ochilganda localStorage dan yuklaydi — zakazlar yo'qolmaydi
        try {
            const saved = localStorage.getItem("ubt_pos_tableOrders");
            if (saved) return JSON.parse(saved);
        } catch {}
        return {};
    });
    const setTableOrders = useCallback((val: TableOrdersType | ((prev: TableOrdersType) => TableOrdersType)) => {
        setTableOrdersRaw(prev => {
            const next = typeof val === "function" ? val(prev) : val;
            try { localStorage.setItem("ubt_pos_tableOrders", JSON.stringify(next)); } catch {}
            return next;
        });
    }, []);

    // ─── Multi-Shot (Split Bill) state ────────────────────────────────────────
    const [tableShotMap, setTableShotMap] = useState<Record<string, TableShotState>>({});
    const [tableOrdersLoading, setTableOrdersLoading] = useState<string | null>(null);
    const ordersFetchSeqRef = useRef<Record<string, number>>({});

    // Fetch table orders from DB for a specific table
    const fetchTableOrdersFromDB = useCallback(async (tableId: string) => {
        const sessState = useStore.getState();
        const token = sessState.kassirSession?.token || sessState.deviceSession?.token;
        const hdrs: Record<string, string> = {};
        if (token) hdrs["Authorization"] = `Bearer ${token}`;

        const seq = (ordersFetchSeqRef.current[tableId] || 0) + 1;
        ordersFetchSeqRef.current[tableId] = seq;
        setTableOrdersLoading(prev => prev === tableId ? prev : tableId);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        try {
            const res = await fetch(`/api/eviko/orders-db?tableId=${tableId}&_t=${Date.now()}`, { 
                headers: hdrs,
                cache: "no-store",
                signal: controller.signal,
            });
            clearTimeout(timeoutId);
            if (ordersFetchSeqRef.current[tableId] !== seq) return;
            if (res.ok) {
                const data = await res.json();
                const rawItems = Array.isArray(data.items) ? data.items : [];
                // Har bir taomni standart { item, qty, shotId, isSaboy, printedQty } formatiga keltirish
                const normalized = rawItems
                    .filter((ci: any) => ci.item?.id || ci.id)
                    .map((ci: any) => ({
                        item: ci.item ?? {
                            id: ci.id ?? "",
                            name: ci.name ?? "",
                            price: ci.price ?? 0,
                            unit: ci.unit || "ta",
                            categoryId: ci.categoryId || "",
                            inStock: true,
                        },
                        qty: ci.qty ?? 1,
                        shotId: ci.shotId ?? 1,
                        isSaboy: Boolean(ci.isSaboy),
                        printedQty: ci.printedQty ?? 0,
                    }));

                setTableOrders(prev => {
                    const currentLocal = prev[tableId] || [];
                    if (normalized.length > 0) {
                        // DB ma'lumotlari bilan local state ni xavfsiz birlashtirish:
                        // Foydalanuvchi ayni paytda bosgan yangi taomlar yoki oshirilgan miqdorlar aslo yo'qolib ketmasin!
                        const merged = normalized.map((n: any) => ({ ...n }));
                        currentLocal.forEach((loc: any) => {
                            const ex = merged.find((m: any) => 
                                (m.item?.id || m.id) === (loc.item?.id || loc.id) &&
                                Boolean(m.isSaboy) === Boolean(loc.isSaboy) &&
                                (m.shotId || 1) === (loc.shotId || 1)
                            );
                            if (ex) {
                                if (loc.qty > ex.qty) {
                                    ex.qty = loc.qty;
                                }
                            } else {
                                // DB ga hali tushib ulgurmagan yangi urilgan taom bo'lsa — uni saqlab qolamiz!
                                merged.push(loc);
                            }
                        });
                        return { ...prev, [tableId]: merged };
                    }

                    // DB bo'sh bo'lsa:
                    // Agar stol ochiq va lokalda taomlar bo'lsa — ularni aslo o'chirmaymiz!
                    if (currentLocal.length > 0) {
                        return prev;
                    }

                    // Stol haqiqatan ham "free" bo'lsa va hozir tanlanmagan bo'lsa — tozalaymiz
                    const tableState = useStore.getState().smartTables?.find(t => t.id === tableId);
                    if (!tableState || tableState.status === "free") {
                        const cleaned = { ...prev };
                        delete cleaned[tableId];
                        return cleaned;
                    }
                    return prev;
                });
            }
        } catch {
            clearTimeout(timeoutId);
        } finally {
            if (ordersFetchSeqRef.current[tableId] === seq) {
                setTableOrdersLoading(null);
            }
        }
    }, [setTableOrders]);

    const saveTableOrders = async (orders: Record<string, any[]>, tableId?: string, newItems?: any[]) => {
        // Sync to local state immediately
        setTableOrders(orders);
        // If new items posted for a tableId, persist to DB
        if (tableId && newItems && newItems.length > 0) {
            const token = store.kassirSession?.token || store.deviceSession?.token;
            const hdrs: Record<string, string> = { "Content-Type": "application/json" };
            if (token) hdrs["Authorization"] = `Bearer ${token}`;
            fetch("/api/eviko/orders-db", {
                method: "POST", headers: hdrs,
                body: JSON.stringify({
                    tableId,
                    items: newItems,
                    waiterName: store.kassirSession?.name,
                    replace: false,
                    skipAutoPrint: true,
                }),
            }).catch(() => {});
        }
    };

    // ─── Multi-Shot helpers ───────────────────────────────────────────────────
    const initShots = (tableId: string) => {
        setTableShotMap(prev => ({
            ...prev,
            [tableId]: { shots: [{ id: 1, label: "1-shot", cart: [], isPaid: false }], activeShot: 1 }
        }));
    };
    const addShot = (tableId: string) => {
        setTableShotMap(prev => {
            const ex = prev[tableId];
            if (!ex) return prev;
            if (ex.shots.length >= 8) { alert("Maksimal 8-shot"); return prev; }
            const newId = ex.shots.length + 1;
            return { ...prev, [tableId]: { shots: [...ex.shots, { id: newId, label: `${newId}-shot`, cart: [], isPaid: false }], activeShot: newId } };
        });
    };
    const removeShot = (tableId: string, shotId: number) => {
        setTableShotMap(prev => {
            const ex = prev[tableId];
            if (!ex || ex.shots.length <= 1) return prev;
            const shot = ex.shots.find(s => s.id === shotId);
            if (shot && shot.cart.length > 0 && !shot.isPaid) { alert("Avval taomlarni o'chiring yoki to'lovni amalga oshiring"); return prev; }
            const newShots = ex.shots.filter(s => s.id !== shotId);
            const newActive = ex.activeShot === shotId ? (newShots[newShots.length - 1]?.id ?? 1) : ex.activeShot;
            return { ...prev, [tableId]: { shots: newShots, activeShot: newActive } };
        });
    };
    const setActiveShotFn = (tableId: string, shotId: number) => {
        setTableShotMap(prev => prev[tableId] ? { ...prev, [tableId]: { ...prev[tableId], activeShot: shotId } } : prev);
    };
    const updateShotCart = (tableId: string, shotId: number, newCart: CartItem[]) => {
        setTableShotMap(prev => {
            if (!prev[tableId]) return prev;
            return { ...prev, [tableId]: { ...prev[tableId], shots: prev[tableId].shots.map(s => s.id === shotId ? { ...s, cart: newCart } : s) } };
        });
    };

    const fetchPrinterStatus = () => {
        fetch("/api/eviko/printers/ping").then(r => r.json()).then(data => {
            if (Array.isArray(data)) setPrinterStatus(data);
        }).catch(() => {});
    };

    // Role Reports State
    const [showOtchotModal, setShowOtchotModal] = useState(false);
    const [showZakazModal, setShowZakazModal] = useState(false);
    const [reportData, setReportData] = useState<any[]>([]);
    const [reportLoading, setReportLoading] = useState(false);
    const [waiterStats, setWaiterStats] = useState<any>(null);
    const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

    const loadReportData = async () => {
        setReportLoading(true);
        try {
            const token = store.kassirSession?.token || store.deviceSession?.token;
            const res = await fetch("/api/transactions?limit=500", {
                headers: token ? { "Authorization": `Bearer ${token}` } : {}
            });
            if (res.ok) {
                const data = await res.json();
                const txs = data.transactions || [];
                // Filter for today
                const today = new Date().toISOString().split("T")[0];
                const todaysTxs = txs.filter((t: any) => String(t.createdAt).startsWith(today));
                
                // Map API fields to UI format
                const formatted = todaysTxs.map((t: any) => {
                    let receiptNumber = "N/A";
                    let tableLabel = "";
                    const notes = t.notes || "";
                    if (notes.includes("Chek: ")) {
                        const parts = notes.split("Chek: ")[1]?.split(" - ");
                        if (parts) { receiptNumber = parts[0] || "N/A"; tableLabel = parts[1] || "Olib ketish"; }
                    } else if (notes.includes("Olib ketish: ")) {
                        receiptNumber = notes.split("Olib ketish: ")[1] || "N/A";
                        tableLabel = "Olib ketish";
                    } else if (notes.startsWith("EVIKO - ") || notes.startsWith("SMART - ")) {
                        // EVIKO (yangi) va SMART (eski ma'lumot) — ikkalasi ham qo'llab-quvvatlanadi
                        tableLabel = notes.replace(/^(EVIKO|SMART) - /, "");
                    }

                    return {
                        ...t,
                        totalAmount: t.amount,
                        paymentMethod: t.method,
                        waiter: t.kassirName,
                        receiptNumber,
                        tableLabel
                    };
                });
                setReportData(formatted);
            } else if (res.status === 401) {
                setShowOtchotModal(false);
                setShowZakazModal(false);
                useStore.getState().setKassirSession(null);
                router.replace("/kassa/login");
            } else {
                const errTxt = await res.text();
                window.alert(`Xatolik: API javobi qoniqarsiz (Status: ${res.status}). ${errTxt}`);
            }
        } catch (e: any) {
            window.alert(`Tarmoq xatosi: ${e?.message}`);
            console.error("Report load check:", e);
        } finally { setReportLoading(false); }
    };

    const handleOpenOtchot = () => { console.log('Opening Otchot'); setShowOtchotModal(true); loadReportData(); };
    const handleOpenZakaz = async () => {
        console.log('Opening Zakaz');
        setShowZakazModal(true);
        setWaiterStats(null);
        setReportLoading(true);
        try {
            const token = store.kassirSession?.token || store.deviceSession?.token;
            // Load both in parallel: my-stats (KDS-based) + transactions (fallback)
            const [statsRes] = await Promise.allSettled([
                fetch(`/api/mobile/my-stats?staffName=${encodeURIComponent(waiterName)}`, {
                    headers: token ? { "Authorization": `Bearer ${token}` } : {}
                }),
            ]);
            if (statsRes.status === "fulfilled" && statsRes.value.ok) {
                const data = await statsRes.value.json();
                if (data && data.today !== undefined) {
                    setWaiterStats(data);
                }
            }
            // Always load transactions as well (for fallback table)
            await loadReportData();
        } catch (e) {
            console.error("Waiter stats error", e);
            await loadReportData();
        } finally {
            setReportLoading(false);
        }
    };

    // Kassa (cashier) printerini saqlangan ro'yxatdan aniqlaydi.
    // Tartib: session IP mosi → default kassa → kassa roli → birinchi printer.
    const resolveCashierPrinter = async (): Promise<{ ip: string; port: number } | null> => {
        const token = store.kassirSession?.token || store.deviceSession?.token;
        let list: any[] = availablePrinters;
        if (!list || list.length === 0) {
            try {
                const res = await fetch("/api/eviko/printers", { headers: token ? { Authorization: `Bearer ${token}` } : {} });
                if (res.ok) { const d = await res.json(); if (Array.isArray(d) && d.length) { list = d; setAvailablePrinters(d); } }
            } catch {}
        }
        const sessIp = (store.kassirSession as any)?.printerIp || (store.deviceSession as any)?.printerIp || "";
        const target =
            (sessIp ? list.find((p: any) => p.ipAddress === sessIp) : undefined)
            || list.find((p: any) => p.isDefault && (p.role || "cashier") === "cashier")
            || list.find((p: any) => (p.role || "cashier") === "cashier")
            || list[0];
        if (target) return { ip: target.ipAddress, port: target.port || 9100 };
        if (sessIp) return { ip: sessIp, port: 9100 };
        return null;
    };

    const handlePrintOtchot = async () => {
        const printer = await resolveCashierPrinter();
        if (!printer) {
            window.alert("Printer topilmadi! Avval Printer sahifasidan kassa printerini qo'shing.");
            return;
        }

        const jami = reportData.reduce((s:any, t:any) => s + (t.totalAmount||0), 0);
        const naqd = reportData.filter((t:any) => t.paymentMethod==="Naqd pul").reduce((s:any, t:any) => s + (t.totalAmount||0), 0);
        const plastik = reportData.filter((t:any) => t.paymentMethod==="Plastik karta").reduce((s:any, t:any) => s + (t.totalAmount||0), 0);

        try {
            const token = store.kassirSession?.token || store.deviceSession?.token;
            const res = await fetch("/api/eviko/print", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                },
                body: JSON.stringify({
                    printerIp: printer.ip,
                    port: printer.port,
                    receiptType: "report",
                    waiter: waiterName,
                    total: jami,
                    cashAmount: naqd,
                    cardAmount: plastik,
                    items: []
                })
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || `HTTP ${res.status}`);
            }
            window.alert("✅ Hisobot printerga muvaffaqiyatli yuborildi!");
        } catch (e: any) {
            window.alert(`❌ Chop etish xatosi: ${e?.message}`);
        }
    };

    const prevCountRef = useRef({ dl: 0, tables: 0 });

    const playBeep = useCallback(() => {
        try {
            const audioEl = document.getElementById("notification-audio") as HTMLAudioElement;
            if (audioEl) {
                audioEl.currentTime = 0;
                audioEl.play().catch((e) => console.error("Audio block:", e));
            }
        } catch (e) {}
    }, []);

    const fetchTwAndDlOrders = useCallback(async () => {
        const sessState = useStore.getState();
        const token = sessState.kassirSession?.token || sessState.deviceSession?.token;
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;

        const normalizeItems = (raw: any[]): any[] => raw.map((it: any) =>
            it?.item ? it : {
                item: { id: it.name || "", name: it.name || "", price: Number(it.price) || 0, categoryId: "", inStock: true },
                qty: Number(it.qty ?? it.quantity ?? 1),
            }
        );

        try {
            // ─── Delivery zakazlari DB'dan ───────────────────────────────────────
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 5000);
            const resDl = await fetch("/api/eviko/yetkazish", { headers: hdrs, signal: controller.signal });
            clearTimeout(timer);
            if (resDl.ok) {
                const data = await resDl.json();
                const activeOrders = Array.isArray(data.orders)
                    ? data.orders.filter((o: any) => o.status !== "delivered" && o.status !== "cancelled")
                    : [];

                if (Array.isArray(data.couriers)) {
                    setCouriers(data.couriers);
                }

                if (activeOrders.length > prevCountRef.current.dl) playBeep();
                prevCountRef.current.dl = activeOrders.length;

                setDlOrders(activeOrders.map((o: any, i: number) => ({
                    id: o.id || i + 1,
                    num: o.num || i + 1,
                    total: o.totalAmount ?? o.total ?? 0,
                    name: o.customerName ?? o.name ?? "",
                    phone: o.customerPhone ?? o.phone ?? "",
                    addr: o.address ?? o.addr ?? "",
                    time: o.createdAt ? new Date(o.createdAt).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" }) : (o.time ?? ""),
                    status: (o.status === "new" ? "pending" : o.status) as any,
                    courierId: o.courierId,
                    courierName: o.courierName,
                    items: normalizeItems(typeof o.items === "string" ? JSON.parse(o.items) : (o.items ?? [])),
                })));
            }
        } catch {}
    }, [playBeep]);

    useEffect(() => {
        const busyTables = store.smartTables.filter(t => t.order).length;
        if (busyTables > prevCountRef.current.tables) playBeep();
        prevCountRef.current.tables = busyTables;
    }, [store.smartTables, playBeep]);

    useEffect(() => {
        const refreshAll = () => {
            useStore.getState().fetchSmartTables();
            fetchTwAndDlOrders();
        };

        refreshAll();
        fetchPrinterStatus();

        // ─── Jadval/buyurtma polling — har 10 soniyada ───────────────────────────
        const ti = setInterval(refreshAll, 10000);

        // Printer status (90 seconds)
        const pi = setInterval(() => fetchPrinterStatus(), 90000);

        // Session validation (60 seconds) — faqat online holatda tekshiriladi
        const si = setInterval(async () => {
            if (!isOnlineRef.current) return;
            const sess = useStore.getState().kassirSession;
            if (sess?.id && sess?.sessionToken) {
                try {
                    const res = await fetch("/api/auth/staff-check", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ staffId: sess.id, sessionToken: sess.sessionToken })
                    });
                    if (res.ok) {
                        const d = await res.json();
                        if (d.valid === false) {
                            useStore.getState().setKassirSession(null);
                            window.location.href = "/kassa/login?lock=1";
                        }
                    }
                } catch {}
            }
        }, 60000);

        // ─── Brauzer diqqatga qaytganda DARHOL yangilanadi ───────────────────────
        const handleVisible = () => {
            if (document.visibilityState === "visible") refreshAll();
        };
        const handleFocus = () => refreshAll();
        document.addEventListener("visibilitychange", handleVisible);
        window.addEventListener("focus", handleFocus);

        return () => {
            clearInterval(ti);
            clearInterval(pi);
            clearInterval(si);
            document.removeEventListener("visibilitychange", handleVisible);
            window.removeEventListener("focus", handleFocus);
        };
    }, [fetchTwAndDlOrders]);

    // ─── Ochiq stol buyurtmalarini DB'dan har 4 soniyada yangilash ─────────────
    // (boshqa qurilmadan — ofitsiant plansheti, boshqa kassa — qo'shilgan taomlar tez ko'rinadi)
    useEffect(() => {
        if (!selTable || !isOnline) return;
        const tableId = selTable.id;
        const interval = setInterval(() => {
            fetchTableOrdersFromDB(tableId);
        }, 4000);
        return () => clearInterval(interval);
    }, [selTable?.id, fetchTableOrdersFromDB, isOnline]);

    // ─── Tables yangilanganda yopilgan/bo'sh stollarni localStorage'dan tozalash ──
    // (To'lov qilingan stol buyurtmalari eski keshda qolmasin. Oflaynda esa buyurtmalarga tegilmaydi)
    useEffect(() => {
        if (!store.smartTables.length || !isOnline) return;
        const freeTables = new Set(
            store.smartTables.filter(t => t.status === "free").map(t => t.id)
        );
        if (!freeTables.size) return;
        setTableOrders(prev => {
            const cleaned = { ...prev };
            let changed = false;
            freeTables.forEach(id => {
                // MUHIM: Hozir ochiq turgan stolni aslo o'chirma! Foydalanuvchi taom urayotgan bo'lishi mumkin
                if (selTable && selTable.id === id) return;
                if (cleaned[id] && cleaned[id].length > 0) {
                    delete cleaned[id];
                    changed = true;
                }
            });
            return changed ? cleaned : prev;
        });
    }, [store.smartTables, setTableOrders, selTable?.id]);

    // Fullscreen state listener
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener("fullscreenchange", handleFullscreenChange);
        return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
    }, []);

    // Qulf: sessiya tozalanadi, reklama ekrani chiqadi; 2 marta tegilganda login sahifasi ochiladi
    const logout = () => { store.setKassirSession(null); setShowScreensaver(true); };

    // Load available printers for printer picker
    const loadAvailablePrinters = async () => {
        try {
            const res = await fetch("/api/eviko/printers");
            const data = await res.json();
            setAvailablePrinters(Array.isArray(data) ? data : []);
        } catch {}
    };

    const handleLanDiscover = async () => {
        setLoadingLanDiscover(true);
        setShowLanDiscover(true);
        setLanDiscoveredList([]);
        setLanDebugInfo("");
        try {
            const ipc = typeof window !== "undefined" ? (window as any).ipcAPI : null;

            if (ipc?.discoverPrinters) {
                // EXE rejimi: IPC to'g'ridan (USB + LAN + COM hammasi)
                setLanDebugInfo("IPC orqali skanerlanyapti...");
                const found = await ipc.discoverPrinters();
                const all = Array.isArray(found) ? found : [];
                setLanDiscoveredList(all);
                setLanDebugInfo(all.length > 0
                    ? `IPC: ${all.length} ta qurilma topildi`
                    : "IPC: hech narsa topilmadi");
            } else {
                // Web rejimi: server TCP scan
                setLanDebugInfo("Server-side TCP scan...");
                const res = await fetch("/api/eviko/discover-printers", { method: "POST" });
                const data = await res.json();
                const all = Array.isArray(data.printers) ? data.printers : [];
                setLanDiscoveredList(all);
                const sub = Array.isArray(data.subnets) ? data.subnets.join(", ") : "?";
                setLanDebugInfo(all.length > 0
                    ? `Subnet ${sub}: ${all.length} ta topildi`
                    : `Subnet ${sub}: topilmadi`);
            }
        } catch (e) {
            setLanDebugInfo("Xato: " + String(e));
        }
        setLoadingLanDiscover(false);
    };

    const handleLanSavePrinter = async (ip: string, port: number, name?: string) => {
        const key = ip;
        setLanSaving(key);
        try {
            const token = store.kassirSession?.token || store.deviceSession?.token;
            const hdrs: Record<string, string> = { "Content-Type": "application/json" };
            if (token) hdrs["Authorization"] = `Bearer ${token}`;
            const isUsb = port === 0;
            const ipAddress = isUsb ? `usb://${ip}` : ip;
            const printerName = name || (isUsb ? `USB: ${ip}` : `LAN: ${ip}`);
            await fetch("/api/eviko/printers", {
                method: "POST",
                headers: hdrs,
                body: JSON.stringify({ name: printerName, ipAddress, port: isUsb ? 9100 : port }),
            });
            await loadAvailablePrinters();
            setShowLanDiscover(false);
            setLanDiscoveredList([]);
            setLanManualIp("");
        } catch {}
        setLanSaving("");
    };

    // ─── Vaqtni boshlash (Soatlik stolni band qilish) ────────────────────────────
    const [timerStarting, setTimerStarting] = useState(false);
    const handleStartTimer = async () => {
        if (!selTable) return;
        setTimerStarting(true);
        const token = store.kassirSession?.token || store.deviceSession?.token;
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        try {
            await fetch("/api/eviko/tables", {
                method: "PUT", headers: hdrs,
                body: JSON.stringify({
                    id: selTable.id,
                    status: "occupied",
                    since: new Date().toISOString(),
                    waiter: store.kassirSession?.name || null,
                })
            });
            await store.fetchSmartTables();
        } catch {}
        setTimerStarting(false);
    };

    const handleTablePayDirect = async (method: string, customerId?: string, payments?: { method: string; amount: number }[]) => {
        if (!currentShift && shiftChecked) {
            alert("⚠️ Smena ochilmagan!\n\nTo'lovlarni qabul qilish va kassa hisobotlarini to'g'ri yuritish uchun avval smenani oching.");
            setShowOpenShift(true);
            return;
        }
        if (!selTable) return;
        setTablePayLoading(true);
        const allOrders = tableOrders[selTable.id] || [];
        const activeOrders = allOrders.filter((c: any) => (c.shotId || 1) === activeShot);
        if (activeOrders.length === 0) {
            setTablePayLoading(false);
            alert("Bu chek bo'sh — avval taom qo'shing");
            return;
        }
        
        const token = store.kassirSession?.token || store.deviceSession?.token;
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        
        const subtotal = activeOrders.reduce((s: number, c: any) => s + c.item.price * c.qty, 0);
        const svcPct = (selTable.serviceFee ?? 0) / 100;
        // Soatlik narx bo'lsa — vaqt hisobini qo'shish; oddiy narx bo'lsa — xizmat foizi
        const isTimeBased = (selTable as any).extraPriceType === "Soatlik narx";
        const timeFee = isTimeBased ? calcTimeFee(selTable.since, (selTable as any).extraPriceValue ?? 0) : 0;
        const grandTotal = isTimeBased
            ? Math.round(subtotal + timeFee)
            : Math.round(subtotal * (1 + svcPct));
        
        let paidOnline = false;
        if (isOnline) {
            try {
                const payRes = await fetch("/api/eviko/pay", {
                    method: "POST", headers: hdrs,
                    body: JSON.stringify({
                        tableId: selTable.id,
                        items: activeOrders.filter((c: any) => c?.item).map((c: any) => ({ menuItemId: c.item.id, name: c.item.name, qty: c.qty, price: c.item.price })),
                        paymentMethod: method,
                        payments,
                        customerId,
                        total: subtotal,
                        waiterName: store.kassirSession?.name,
                        tableLabel: activeShot > 1 || allOrders.some((c: any) => (c.shotId || 1) !== activeShot) ? `${selTable.name} / ${activeShot}-Chek` : selTable.name,
                        serviceFee: isTimeBased ? 0 : svcPct,
                        extraFeeAmount: isTimeBased && timeFee > 0 ? timeFee : undefined,
                    }),
                });
                if (payRes.ok) {
                    paidOnline = true;
                } else if (payRes.status !== 502 && payRes.status !== 503 && payRes.status !== 504) {
                    const errData = await payRes.json().catch(() => ({}));
                    alert(errData.error || "To'lov amalga oshmadi. Qayta urinib ko'ring.");
                    setTablePayLoading(false);
                    return;
                }
            } catch (payErr) {
                console.warn("[handleTablePayDirect] Server xatosi, oflayn saqlashga o'tilmoqda...", payErr);
            }
        }

        if (!paidOnline) {
            try {
                await addOfflineOrder({
                    tableId: selTable.id,
                    tableName: selTable.name,
                    waiterName: store.kassirSession?.name || "Kassir",
                    items: activeOrders.filter((c: any) => c?.item).map((c: any) => ({
                        id: c.item.id,
                        name: c.item.name,
                        qty: c.qty,
                        price: c.item.price,
                        printerIp: (c.item as any).printerIp,
                    })),
                    paymentMethod: method,
                    payments,
                    total: subtotal,
                    serviceFee: isTimeBased ? 0 : svcPct,
                    extraFeeAmount: isTimeBased && timeFee > 0 ? timeFee : undefined,
                    customerId: customerId || null,
                });
                setPendingOfflineCount(prev => prev + 1);
                setIsOnline(false);
            } catch (storeErr) {
                console.error("[OFFLINE SAVE ERR]", storeErr);
            }
        }
        // ✅ To'lov muvaffaqiyatli — buyurtmalarni o'chirish va UI yangilash
        // 🗳️ Update cart orders in DB to only delete the paid shot
        const remainingOrders = allOrders.filter((c: any) => (c.shotId || 1) !== activeShot);
        if (remainingOrders.length === 0) {
            fetch(`/api/eviko/orders-db?tableId=${selTable.id}`, { method: "DELETE", headers: hdrs }).catch(() => {});
        } else {
            fetch("/api/eviko/orders-db", {
                method: "PUT", headers: hdrs,
                body: JSON.stringify({ tableId: selTable.id, items: remainingOrders, waiterName: store.kassirSession?.name })
            }).catch(() => {});
        }
        
        // Chek print (faqat autoPrintReceipt yoqilgan bo'lsa)
        if (autoPrintReceipt) {
            const cashierPrinter = await resolveCashierPrinter();
            if (cashierPrinter && activeOrders.length > 0) {
                const now = new Date();
                const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
                const cashAmt = payments?.length
                    ? payments.filter(p => checkIsCashMethod(p.method)).reduce((s, p) => s + p.amount, 0)
                    : (checkIsCashMethod(method) ? grandTotal : 0);
                const cardAmt = payments?.length
                    ? payments.filter(p => !checkIsCashMethod(p.method) && !checkIsDebtMethod(p.method)).reduce((s, p) => s + p.amount, 0)
                    : (!checkIsCashMethod(method) && !checkIsDebtMethod(method) ? grandTotal : 0);
                sendPrintJob({
                    printerIp: cashierPrinter.ip, port: cashierPrinter.port,
                    receiptType: "client",
                    tableName: selTable.name,
                    tableZone: selTable.zone || "",
                    tableType: "Na stol",
                    waiter: store.kassirSession?.name || "",
                    time: timeStr,
                    orderNum: Math.floor(Math.random() * 9000) + 1000,
                    servicePercent: isTimeBased ? 0 : (selTable.serviceFee ?? 0),
                    paymentMethod: payments?.length ? "Aralash" : method,
                    cashAmount: cashAmt,
                    cardAmount: cardAmt,
                    items: activeOrders.filter((c: any) => c?.item).map((c: any) => ({ name: c.item.name, qty: c.qty, price: c.item.price, unit: c.item.unit })),
                    total: grandTotal,
                }, hdrs).catch(() => {});
            }
        }
        if (remainingOrders.length === 0) {
            setTableOrders(prev => {
                const updated = { ...prev };
                delete updated[selTable.id];
                return updated;
            });
            useStore.setState(s => ({
                smartTables: s.smartTables.map(t => t.id === selTable.id ? { ...t, status: "free", amount: 0, since: null } : t)
            }));
            setSelTable(null);
            setActiveShot(1);
        } else {
            setTableOrders(prev => ({ ...prev, [selTable.id]: remainingOrders }));
            setActiveShot(remainingOrders[0]?.shotId || 1);
        }
        setShowTablePay(false);
        setTablePayLoading(false);
        useStore.getState().fetchSmartTables();
    };

    // ─── Multi-shot payment ───────────────────────────────────────────────────
    const handleShotPay = async (method: string, customerId?: string, payments?: { method: string; amount: number }[]) => {
        if (!currentShift && shiftChecked) {
            alert("⚠️ Smena ochilmagan!\n\nTo'lovlarni qabul qilish va kassa hisobotlarini to'g'ri yuritish uchun avval smenani oching.");
            setShowOpenShift(true);
            return;
        }
        if (!selTable) return;
        const shotState = tableShotMap[selTable.id];
        if (!shotState) { return handleTablePayDirect(method, customerId, payments); }

        const activeShotObj = shotState.shots.find(s => s.id === shotState.activeShot);
        if (!activeShotObj || activeShotObj.cart.length === 0) { alert("Bu shot bo'sh — avval taom qo'shing"); return; }

        setTablePayLoading(true);
        const token = store.kassirSession?.token || store.deviceSession?.token;
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        const subtotal = activeShotObj.cart.reduce((s: number, c: any) => s + c.item.price * c.qty, 0);
        const svcPct = (selTable.serviceFee ?? 0) / 100;
        
        const isTimeBased = (selTable as any).extraPriceType === "Soatlik narx";
        const timeFee = isTimeBased ? calcTimeFee(selTable.since, (selTable as any).extraPriceValue ?? 0) : 0;
        const grandTotal = isTimeBased
            ? Math.round(subtotal + timeFee)
            : Math.round(subtotal * (1 + svcPct));

        let paidOnline = false;
        if (isOnline) {
            try {
                const payRes = await fetch("/api/eviko/pay", {
                    method: "POST", headers: hdrs,
                    body: JSON.stringify({
                        tableId: selTable.id,
                        items: activeShotObj.cart.filter((c: any) => c?.item).map((c: any) => ({ menuItemId: c.item.id, name: c.item.name, qty: c.qty, price: c.item.price })),
                        paymentMethod: method,
                        payments,
                        customerId,
                        total: subtotal,
                        waiterName: store.kassirSession?.name,
                        tableLabel: `${selTable.name} / ${activeShotObj.label}`,
                        serviceFee: isTimeBased ? 0 : svcPct,
                        extraFeeAmount: isTimeBased && timeFee > 0 ? timeFee : undefined,
                    }),
                });
                if (payRes.ok) {
                    paidOnline = true;
                } else if (payRes.status !== 502 && payRes.status !== 503 && payRes.status !== 504) {
                    const errData = await payRes.json().catch(() => ({}));
                    alert(errData.error || "To'lov amalga oshmadi. Qayta urinib ko'ring.");
                    setTablePayLoading(false);
                    return;
                }
            } catch (payErr) {
                console.warn("[handleShotPay] Server xatosi, oflayn saqlashga o'tilmoqda...", payErr);
            }
        }

        if (!paidOnline) {
            try {
                await addOfflineOrder({
                    tableId: selTable.id,
                    tableName: `${selTable.name} / ${activeShotObj.label}`,
                    waiterName: store.kassirSession?.name || "Kassir",
                    items: activeShotObj.cart.filter((c: any) => c?.item).map((c: any) => ({
                        id: c.item.id,
                        name: c.item.name,
                        qty: c.qty,
                        price: c.item.price,
                        printerIp: (c.item as any).printerIp,
                    })),
                    paymentMethod: method,
                    payments,
                    total: subtotal,
                    serviceFee: isTimeBased ? 0 : svcPct,
                    extraFeeAmount: isTimeBased && timeFee > 0 ? timeFee : undefined,
                    customerId: customerId || null,
                });
                setPendingOfflineCount(prev => prev + 1);
                setIsOnline(false);
            } catch (e) {
                console.error("[OFFLINE SHOT SAVE ERR]", e);
            }
        }

        // Chek chop etish (faqat shu shot uchun va autoPrintReceipt yoqilgan bo'lsa)
        if (autoPrintReceipt) {
            const shotPrinter = await resolveCashierPrinter();
            if (shotPrinter && activeShotObj.cart.length > 0) {
                const now = new Date();
                const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
                const cashAmt = payments?.length
                    ? payments.filter(p => checkIsCashMethod(p.method)).reduce((s, p) => s + p.amount, 0)
                    : (checkIsCashMethod(method) ? grandTotal : 0);
                const cardAmt = payments?.length
                    ? payments.filter(p => !checkIsCashMethod(p.method) && !checkIsDebtMethod(p.method)).reduce((s, p) => s + p.amount, 0)
                    : (!checkIsCashMethod(method) && !checkIsDebtMethod(method) ? grandTotal : 0);
                sendPrintJob({
                    printerIp: shotPrinter.ip, port: shotPrinter.port, receiptType: "client",
                    tableName: `${selTable.name} / ${activeShotObj.label}`,
                    tableZone: selTable.zone || "", tableType: "Na stol",
                    waiter: store.kassirSession?.name || "",
                    time: timeStr, orderNum: Math.floor(Math.random() * 9000) + 1000,
                    servicePercent: isTimeBased ? 0 : (selTable.serviceFee ?? 0),
                    paymentMethod: payments?.length ? "Aralash" : method,
                    cashAmount: cashAmt,
                    cardAmount: cardAmt,
                    items: activeShotObj.cart.filter((c: any) => c?.item).map((c: any) => ({ name: c.item.name, qty: c.qty, price: c.item.price, unit: c.item.unit })),
                    total: grandTotal,
                }, hdrs).catch(() => {});
            }
        }

        // Ushbu shotni paid deb belgilash
        const updatedShots = shotState.shots.map(s => s.id === activeShotObj.id ? { ...s, isPaid: true, paymentMethod: method } : s);
        const allPaid = updatedShots.every(s => s.isPaid);

        if (allPaid) {
            // Barcha shotlar to'langan — stolni bo'shatish
            fetch(`/api/eviko/orders-db?tableId=${selTable.id}`, { method: "DELETE", headers: hdrs }).catch(() => {});
            const updated = { ...tableOrders }; delete updated[selTable.id];
            setTableOrders(updated);
            const updatedMap = { ...tableShotMap }; delete updatedMap[selTable.id];
            setTableShotMap(updatedMap);
            setShowTablePay(false);
            setTablePayLoading(false);
            setSelTable(null);
            store.fetchSmartTables();
        } else {
            // Qolgan shotlar bor — birinchi to'lanmaganga o'tish
            const remainingCart = updatedShots.filter(s => !s.isPaid).flatMap(s => s.cart);
            await fetch("/api/eviko/orders-db", {
                method: "PUT", headers: hdrs,
                body: JSON.stringify({ tableId: selTable.id, items: remainingCart, waiterName: store.kassirSession?.name }),
            }).catch(() => {});
            setTableOrders(prev => ({ ...prev, [selTable.id]: remainingCart }));
            const firstUnpaid = updatedShots.find(s => !s.isPaid);
            setTableShotMap(prev => ({
                ...prev,
                [selTable.id]: { shots: updatedShots, activeShot: firstUnpaid?.id ?? updatedShots[0].id }
            }));
            setShowTablePay(false);
            setTablePayLoading(false);
            store.fetchSmartTables();
        }
    };

    const handlePrintClientReceiptHelper = async (cart: any[], tableName: string, orderNumOverride?: string | number) => {
        if (cart.length === 0) { alert("Chek bo'sh — avval taom qo'shing"); return; }
        const printer = await resolveCashierPrinter();
        if (!printer) { alert("Printer topilmadi! Avval Printer sahifasidan kassa printerini qo'shing."); return; }
        const now = new Date(); const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
        const total = cart.reduce((s, c) => s + c.item.price * c.qty, 0);
        const token = store.kassirSession?.token || store.deviceSession?.token;
        fetch("/api/eviko/print", {
            method: "POST", headers: { "Content-Type": "application/json", ...(token ? { "Authorization": `Bearer ${token}` } : {}) },
            body: JSON.stringify({ printerIp: printer.ip, port: printer.port, receiptType: "client", tableName, time: timeStr, items: cart.filter((c: any) => c?.item).map((c: any) => ({ name: c.item.name, qty: c.qty, price: c.item.price, unit: c.item.unit })), total, waiterName: store.kassirSession?.name || "", orderNum: orderNumOverride || (Math.floor(Math.random() * 9000) + 1000), isReprint: !!orderNumOverride })
        }).then(async (res) => {
            if (!res.ok) { const err = await res.json().catch(() => ({})); alert("Chek chop etilmadi: " + (err.error || `HTTP ${res.status}`)); }
        }).catch((e) => alert("Chek chop etilmadi: " + (e?.message || "tarmoq xatosi")));
    };

        // Chek chop etish (to'lov qilmasdan — mijozga preview chek)
    const handlePrintReceipt = async (overrideIp?: string) => {
        if (!selTable) return;

        // 1. Lokal xotiradan olish
        let allOrders = tableOrders[selTable.id] || [];

        // 2. Lokal bo'sh bo'lsa → DBdan yukla (sahifa yangilanganda lokal state yo'qoladi)
        if (allOrders.length === 0) {
            try {
                const token = store.kassirSession?.token || store.deviceSession?.token;
                const hdrs: Record<string, string> = {};
                if (token) hdrs["Authorization"] = `Bearer ${token}`;
                const res = await fetch(`/api/eviko/orders-db?tableId=${selTable.id}`, { headers: hdrs });
                if (res.ok) {
                    const data = await res.json();
                    // Normalize: {item, qty} formatiga keltirish
                    const normalized = (data.items || [])
                        .filter((ci: any) => ci.item?.id || ci.id)
                        .map((ci: any) => ({
                            item: ci.item ?? {
                                id: ci.id ?? "",
                                name: ci.name ?? "",
                                price: ci.price ?? 0,
                                categoryId: "",
                                inStock: true,
                            },
                            qty: ci.qty ?? 1,
                            shotId: ci.shotId ?? 1,
                            isSaboy: ci.isSaboy ?? false,
                        }));
                    if (normalized.length > 0) {
                        allOrders = normalized;
                        // Lokal state ga ham saqlab qo'yamiz
                        setTableOrders(prev => ({ ...prev, [selTable.id]: normalized }));
                    }
                }
            } catch (dbErr) {
                console.error("[handlePrintReceipt] DBdan yuklashda xatolik:", dbErr);
            }
        }

        // 3. Shot filtri
        const activeOrders = allOrders.filter((c: any) => (c.shotId || 1) === activeShot);
        if (activeOrders.length === 0) {
            alert("Bu shotda zakaz yo'q — avval taom qo'shing");
            return;
        }

        // 4. Saqlangan printerlar ro'yxati
        const token = store.kassirSession?.token || store.deviceSession?.token;
        let printers: any[] = availablePrinters;
        if (printers.length === 0) {
            try {
                const res = await fetch("/api/eviko/printers", {
                    headers: token ? { Authorization: `Bearer ${token}` } : {}
                });
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data) && data.length > 0) {
                        printers = data;
                        setAvailablePrinters(data);
                    }
                }
            } catch {}
        }

        // 5. Kassa printerini tanlash: session IP mosi → default kassa → kassa → birinchi
        const sessionIp = overrideIp
            || store.kassirSession?.printerIp
            || store.deviceSession?.printerIp
            || "";
        const target =
            (sessionIp ? printers.find((p: any) => p.ipAddress === sessionIp) : undefined)
            || printers.find((p: any) => p.isDefault && (p.role || "cashier") === "cashier")
            || printers.find((p: any) => (p.role || "cashier") === "cashier")
            || printers[0];

        // 6. Printer umuman yo'q → modal ko'rsatish
        if (!target && !sessionIp) {
            setShowPrinterPick(true);
            return;
        }

        // 7. Chek chop etish
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
        const subtotal = activeOrders.reduce((s: number, c: any) => s + (c.item?.price ?? 0) * c.qty, 0);
        const svcPct = (selTable.serviceFee ?? 0) / 100;

        const isTimeBased = (selTable as any).extraPriceType === "Soatlik narx";
        const timeFee = isTimeBased ? calcTimeFee(selTable.since, (selTable as any).extraPriceValue ?? 0) : 0;
        const grandTotal = isTimeBased
            ? Math.round(subtotal + timeFee)
            : Math.round(subtotal * (1 + svcPct));

        const receiptPayload = {
            receiptType: "client",
            tableName: selTable.name,
            tableZone: selTable.zone || "",
            tableType: "Na stol",
            waiter: store.kassirSession?.name || store.deviceSession?.name || "",
            time: timeStr,
            orderNum: Math.floor(Math.random() * 9000) + 1000,
            servicePercent: (selTable.serviceFee ?? 0),
            items: activeOrders
                .filter((c: any) => c?.item)
                .map((c: any) => ({
                    name: c.item.name,
                    qty: c.qty,
                    price: c.item.price,
                    unit: c.item.unit || "ta",
                })),
            total: grandTotal,
        };
        const hdrsPrint: Record<string, string> = {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        };

        // TO'G'RIDAN-TO'G'RI, darhol chop etish (navbatsiz — tez chiqadi)
        const printIp = target?.ipAddress || sessionIp;
        if (printIp) {
            fetch("/api/eviko/print", {
                method: "POST",
                headers: hdrsPrint,
                body: JSON.stringify({ printerIp: printIp, port: target?.port || 9100, ...receiptPayload }),
            }).then(async (res) => {
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    console.error("[handlePrintReceipt] Chop xatosi:", err);
                    alert("Chek chop etilmadi: " + (err.error || `HTTP ${res.status}`));
                } else {
                    console.log("[handlePrintReceipt ✅] Chek chiqdi →", printIp);
                }
            }).catch(err => console.error("[handlePrintReceipt] Tarmoq xatosi:", err));
        }

        // 8. Stol statusini "receipt" ga o'tkazish (sariq rang — hisob kutmoqda)
        const hdrs: Record<string, string> = { "Content-Type": "application/json" };
        if (token) hdrs["Authorization"] = `Bearer ${token}`;
        fetch("/api/eviko/tables", {
            method: "PUT",
            headers: hdrs,
            body: JSON.stringify({
                id: selTable.id,
                status: "receipt",
                amount: grandTotal,
            }),
        }).then(() => store.fetchSmartTables()).catch(() => {});

        setShowPrinterPick(false);
    };
    // Build zones list
    const zones = useMemo(() => Array.from(new Set(tables.map(t => t.zone).filter(Boolean))), [tables]);

    // Tables filtered by zone
    const visibleByZone = useMemo(() => {
        if (zone === "all") {
            // Group by zone
            const map: Record<string, SmartTable[]> = {};
            tables.forEach(t => {
                const z = t.zone || "Umumiy";
                if (!map[z]) map[z] = [];
                map[z].push(t);
            });
            return map;
        }
        return { [zone]: tables.filter(t => t.zone === zone) };
    }, [tables, zone]);

    const activeCnt = useMemo(() => tables.filter(t => t.status !== "free").length, [tables]);
    const zoneCnts = useMemo(() => {
        const c: Record<string, number> = {};
        tables.forEach(t => { const z = t.zone || "Umumiy"; c[z] = (c[z] || 0) + (t.status !== "free" ? 1 : 0); });
        return c;
    }, [tables]);

    const _canZal = _perms.includes("zal") || !_perms.some((p: string) => ["zal", "delivery", "takeaway"].includes(p));
    const _canDelivery = _perms.includes("delivery") || !_perms.some((p: string) => ["zal", "delivery", "takeaway"].includes(p));
    const _canTakeaway = _perms.includes("takeaway") || !_perms.some((p: string) => ["zal", "delivery", "takeaway"].includes(p));

    const TABS = [
        ...(_canZal ? [{ id: "tables",      icon: UtensilsCrossed, label: t("tablesLabel", lang),    count: activeCnt, color: "bg-sky-500" }] : []),
        ...(_canTakeaway ? [{ id: "takeaway",    icon: Package,          label: t("takeawayLabel", lang), count: twOrders.filter(o => o.status === "pending").length, color: "bg-blue-500" }] : []),
        ...(_canDelivery ? [{ id: "delivery",    icon: Bike,             label: t("deliveryLabel", lang), count: dlOrders.filter(o => o.status === "pending").length, color: "bg-purple-500" }] : []),
    ] as any;

    return (
    <PosCtx.Provider value={{ lang, dark, uiMode, setUiMode }}>
        <div 
            className={`h-screen flex flex-col overflow-hidden select-none relative ${!posBg ? th.bg(dark) : (dark ? "text-white" : "text-slate-800")}`}
            style={
                posBg 
                ? (posBg.includes("gradient"))
                    ? { backgroundImage: posBg }
                    : (posBg.startsWith("http") || posBg.startsWith("/") || posBg.startsWith("data:"))
                        ? { backgroundImage: `url(${posBg})`, backgroundSize: "cover", backgroundPosition: "center" }
                        : { backgroundColor: posBg, backgroundImage: "none" }
                : {}
            }
        >
            {/* Dark mode overlay — posBg ustiga qoraytirilgan qatlam */}
            {dark && posBg && (
                <div className="absolute inset-0 bg-black/65 backdrop-blur-[1px] pointer-events-none z-0" />
            )}
            {showScreensaver && (
                <LockScreensaver onUnlock={() => {
                    setShowScreensaver(false);
                    router.replace("/kassa/login?lock=1");
                }} />
            )}

            {/* ── Wi-Fi Hub & App Mode Modal ───────────────────────────────── */}
            {showWifiModal && (
                <div
                    className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-sm"
                    onClick={() => setShowWifiModal(false)}
                >
                    <div
                        className={`relative w-full max-w-md rounded-3xl shadow-2xl border p-6 ${dark ? "bg-slate-900 border-slate-700" : "bg-white border-slate-200"}`}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Close */}
                        <button
                            onClick={() => setShowWifiModal(false)}
                            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-500/20 hover:bg-slate-500/40 flex items-center justify-center transition-all"
                        >
                            <X size={16} className={dark ? "text-white" : "text-slate-700"} />
                        </button>

                        {/* Title */}
                        <div className="flex items-center gap-3 mb-5">
                            <div className="w-10 h-10 rounded-2xl bg-sky-500/20 flex items-center justify-center">
                                <Wifi size={20} className="text-sky-400" />
                            </div>
                            <div>
                                <h2 className={`font-black text-lg ${dark ? "text-white" : "text-slate-800"}`}>Wi-Fi Hub</h2>
                                <p className={`text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>Rejim sozlamalari & Ofitsiant ulanishi</p>
                            </div>
                        </div>

                        {/* Mode Switcher */}
                        <div className={`rounded-2xl p-1 flex gap-1 mb-5 ${dark ? "bg-slate-800" : "bg-slate-100"}`}>
                            <button
                                onClick={async () => {
                                    const ipc = (window as any).ipcAPI;
                                    if (ipc?.setAppMode) await ipc.setAppMode("hybrid").catch(() => {});
                                    setCurrentAppMode("hybrid");
                                    try { localStorage.setItem("pos_app_mode", "hybrid"); } catch {}
                                }}
                                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all ${
                                    currentAppMode === "hybrid"
                                        ? "bg-sky-500 text-white shadow-lg shadow-sky-500/30"
                                        : dark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-700"
                                }`}
                            >
                                <span>⚡</span> Gibrid (Lokal Server)
                            </button>
                            <button
                                onClick={async () => {
                                    const ipc = (window as any).ipcAPI;
                                    if (ipc?.setAppMode) await ipc.setAppMode("cloud").catch(() => {});
                                    setCurrentAppMode("cloud");
                                    try { localStorage.setItem("pos_app_mode", "cloud"); } catch {}
                                }}
                                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all ${
                                    currentAppMode === "cloud"
                                        ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                                        : dark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-700"
                                }`}
                            >
                                <span>🌐</span> Sof Online
                            </button>
                        </div>

                        {/* Mode description */}
                        <div className={`rounded-xl p-3 mb-5 text-xs ${dark ? "bg-slate-800/60 text-slate-400" : "bg-slate-50 text-slate-500"}`}>
                            {currentAppMode === "hybrid" ? (
                                <p>⚡ <strong className={dark ? "text-sky-400" : "text-sky-600"}>Gibrid rejim:</strong> Internet bo'lmasa ham lokal server orqali ishlaydi. Ofitsiantlar bir xil Wi-Fi da ulanib buyurtma beradi. Internet qayta kelganda avtomatik sinxronlanadi.</p>
                            ) : (
                                <p>🌐 <strong className={dark ? "text-blue-400" : "text-blue-600"}>Sof Online rejim:</strong> To'g'ridan-to'g'ri <code>eviko.uz</code> bulut serveriga ulanadi. Internet uzilganda ishlashda muammo bo'lishi mumkin.</p>
                            )}
                        </div>

                        {/* QR Code - only in hybrid mode */}
                        {currentAppMode === "hybrid" && primaryWifiIp && (
                            <div className="flex flex-col items-center gap-3">
                                <p className={`text-xs font-semibold ${dark ? "text-slate-300" : "text-slate-600"}`}>
                                    📱 Ofitsiantlar uchun QR kod
                                </p>
                                <div className="bg-white p-3 rounded-2xl shadow-lg">
                                    <QRCodeSVG value={waiterWifiUrl} size={160} level="H" includeMargin={false} />
                                </div>
                                <div className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-mono ${dark ? "bg-slate-800 text-sky-300" : "bg-slate-50 text-blue-700"}`}>
                                    <span className="truncate max-w-[240px]">{waiterWifiUrl}</span>
                                    <button
                                        onClick={() => {
                                            navigator.clipboard.writeText(waiterWifiUrl).catch(() => {});
                                            setWifiCopied(true);
                                            setTimeout(() => setWifiCopied(false), 2000);
                                        }}
                                        className="shrink-0"
                                        title="Nusxa olish"
                                    >
                                        {wifiCopied
                                            ? <Check size={14} className="text-emerald-400" />
                                            : <Copy size={14} className="opacity-60 hover:opacity-100" />
                                        }
                                    </button>
                                </div>
                                {localWifiIps.length > 1 && (
                                    <div className={`flex flex-wrap gap-2 justify-center`}>
                                        {localWifiIps.map(item => {
                                            const ipStr = typeof item === "string" ? item : ((item as any)?.address || "");
                                            if (!ipStr) return null;
                                            return (
                                                <button
                                                    key={ipStr}
                                                    onClick={() => setPrimaryWifiIp(ipStr)}
                                                    className={`text-[10px] px-2.5 py-1 rounded-full border font-mono transition-all ${
                                                        ipStr === primaryWifiIp
                                                            ? "bg-sky-500 text-white border-sky-500"
                                                            : dark ? "border-slate-600 text-slate-400 hover:border-sky-500 hover:text-sky-400"
                                                            : "border-slate-200 text-slate-500 hover:border-sky-500 hover:text-sky-600"
                                                    }`}
                                                >
                                                    {ipStr}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {currentAppMode === "hybrid" && !primaryWifiIp && (
                            <div className={`text-center text-xs py-4 ${dark ? "text-slate-500" : "text-slate-400"}`}>
                                <Wifi size={24} className="mx-auto mb-2 opacity-30" />
                                <p>Wi-Fi IP aniqlanmadi.<br/>Tarmoqqa ulanib qaytadan urinib ko'ring.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {cancelPrompt && (
                <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className={`rounded-2xl shadow-2xl p-6 w-[320px] max-w-full text-center animate-fade-in translate-y-0 relative ${dark ? "bg-slate-900 border border-slate-700" : "bg-white"}`}>
                        <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Lock size={24} />
                        </div>
                        <h3 className={`text-lg font-black mb-1 ${dark ? "text-slate-200" : "text-slate-800"}`}>Bekor qilish paroli</h3>
                        <p className={`text-xs mb-4 ${dark ? "text-slate-400" : "text-slate-500"}`}>Ushbu amalni bajarish uchun administrator parolini kiriting.</p>
                        
                        <input 
                            type="password" autoFocus placeholder="****"
                            className={`w-full text-center text-xl font-bold tracking-widest py-3 rounded-xl border-2 outline-none transition mb-2 ${dark ? "bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500 focus:border-red-500" : "border-slate-200 focus:border-red-500 bg-slate-50 text-slate-800"}`}
                            value={cancelInput}
                            onChange={e => setCancelInput(e.target.value)}
                            onKeyDown={e => {
                                if (e.key === "Enter") {
                                    if (cancelInput === _menuCache?.cancelCode) { setCancelPrompt(null); cancelPrompt.action(); } 
                                    else { setCancelError("Parol noto'g'ri!"); }
                                }
                            }}
                        />
                        {cancelError && <p className="text-xs font-bold text-red-500 mb-4">{cancelError}</p>}
                        
                        <div className="flex gap-2 mt-4">
                            <button onClick={() => setCancelPrompt(null)} className="flex-1 py-3 rounded-xl bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 transition">O&apos;tkazish</button>
                            <button 
                                onClick={() => {
                                    if (cancelInput === _menuCache?.cancelCode) { setCancelPrompt(null); cancelPrompt.action(); } 
                                    else { setCancelError("Parol noto'g'ri!"); }
                                }}
                                className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 transition"
                            >Tasdiqlash</button>
                        </div>
                    </div>
                </div>
            )}
            {showReservation && (
                <ReservationModal 
                    tables={tables} 
                    onConfirm={handleReservation} 
                    onClose={() => setShowReservation(false)} 
                />
            )}
            {/* ── HEADER ──────────────────────────────────────────────────── */}
            <header className={`relative h-[56px] border-b flex items-center gap-3 px-4 shrink-0 shadow-sm z-30 ${th.header(dark)}`}>
                {/* Brand */}
                <div className="flex items-center shrink-0 mr-4 border-r border-slate-300/20 pr-5">
                    <span className="font-black text-[24px] tracking-tight">
                        <span className={dark ? "text-white" : "text-slate-800"}>EVIKO</span><span className={dark ? "text-sky-400" : "text-blue-500"}> POS</span>
                    </span>
                </div>

                {/* CENTER: Beautiful Digital Clock + Online Status */}
                <div className="flex-1 flex items-center justify-center gap-3 pointer-events-none">
                    <ClockWidget dark={dark} />

                    {/* Online / Offline Sync Badge */}
                    <div
                        onClick={() => {
                            if (pendingOfflineCount > 0 && !isSyncingOffline) {
                                syncPendingOfflineOrders();
                            }
                        }}
                        className={`pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border cursor-pointer transition-all ${
                            isOnline
                                ? (pendingOfflineCount > 0
                                    ? "bg-amber-500/15 text-amber-500 border-amber-500/30 hover:bg-amber-500/25"
                                    : "bg-emerald-500/15 text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/25")
                                : "bg-red-500/15 text-red-400 border-red-500/30 animate-pulse hover:bg-red-500/25"
                        }`}
                        title={isOnline ? (pendingOfflineCount > 0 ? `${pendingOfflineCount} ta offline chek sinxronlanmagan. Bosib yuklang.` : "Bulutga ulangan") : "Offline rejim — barcha savdolar lokal saqlanmoqda"}
                    >
                        <span className={`w-2 h-2 rounded-full ${isOnline ? (pendingOfflineCount > 0 ? "bg-amber-400 animate-ping" : "bg-emerald-400") : "bg-red-500"}`} />
                        <span>
                            {isOnline
                                ? (pendingOfflineCount > 0 ? `Sinxronlash (${pendingOfflineCount})` : "Online")
                                : `OFFLINE (${pendingOfflineCount})`}
                        </span>
                        {isSyncingOffline && <RefreshCw size={10} className="animate-spin ml-1" />}
                    </div>
                </div>

                {/* RIGHT: Wi-Fi Hub & Printer buttons */}
                <div className="flex items-center gap-2 shrink-0">
                    {/* Wi-Fi Hub Button */}
                    <button
                        onClick={() => setShowWifiModal(true)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                            currentAppMode === "hybrid"
                                ? "bg-sky-500/15 text-sky-400 border-sky-500/30 hover:bg-sky-500/25"
                                : "bg-slate-500/10 text-slate-400 border-slate-500/20 hover:bg-slate-500/20"
                        }`}
                        title="Wi-Fi Hub & Rejim sozlamalari"
                    >
                        <Wifi size={13} />
                        <span className="hidden sm:inline">
                            {currentAppMode === "hybrid" ? "Gibrid" : "Online"}
                        </span>
                        {primaryWifiIp && currentAppMode === "hybrid" && (
                            <span className="text-[9px] opacity-60 hidden lg:inline">
                                {typeof primaryWifiIp === "string" ? primaryWifiIp : ((primaryWifiIp as any)?.address || "")}
                            </span>
                        )}
                    </button>
                </div>

            </header>

            {/* ── BODY ────────────────────────────────────────────────────── */}
            <div className="relative flex flex-col sm:flex-row flex-1 overflow-hidden pb-[64px] sm:pb-0 z-[1]">

                {/* ── LEFT SIDEBAR / BOTTOM NAV — Premium Modern UI ── */}
                <aside className={`fixed bottom-0 left-0 right-0 md:relative md:w-[86px] w-full h-[66px] md:h-full flex flex-row md:flex-col justify-around md:justify-start items-center py-2 md:py-4 z-[100] md:z-40 transition-all duration-300 gap-1 md:gap-3 ${dark ? "bg-slate-950 border-t md:border-t-0 md:border-r border-slate-700" : "bg-white border-t md:border-t-0 md:border-r border-slate-200"}`}>
                    {([
                        { id: "tables" as const,   icon: UtensilsCrossed, label: t("tablesLabel", lang),   count: activeCnt, badge: "bg-orange-500" },
                        { id: "takeaway" as const, icon: Package,          label: t("takeawayLabel", lang), count: twOrders.filter(o => o.status === "pending").length, badge: "bg-pink-500" },
                        { id: "delivery" as const, icon: Bike,             label: t("deliveryLabel", lang), count: dlOrders.filter(o => o.status === "pending").length, badge: "bg-red-500" },
                    ] as const).filter(item => {
                        const sess = store.kassirSession || store.deviceSession;
                        if (sess?.id === "admin") return true; 

                        const rawPerms2 = sess?.permissions || [];
                        const perms: string[] = Array.isArray(rawPerms2) ? rawPerms2 : (typeof rawPerms2 === "string" ? (() => { try { return JSON.parse(rawPerms2); } catch { return []; } })() : []);
                        const hasAnyOrderType = perms.some(p => ["zal", "delivery", "takeaway"].includes(p));
                        const canZal = perms.includes("zal") || !hasAnyOrderType;
                        const canDelivery = perms.includes("delivery") || !hasAnyOrderType;
                        const canTakeaway = perms.includes("takeaway") || !hasAnyOrderType;

                        const isOfitsiant = ((sess as any)?.role === "Ofitsiant" || perms.includes("Ofitsiant"));
                        if (isOfitsiant && !hasAnyOrderType) {
                            return item.id === "tables";
                        }

                        if (item.id === "tables") return canZal;
                        if (item.id === "delivery") return canDelivery;
                        if (item.id === "takeaway") return canTakeaway;

                        return true;
                    }).map(item => {
                        const active = tab === item.id;
                        return (
                            <button key={item.id} onClick={() => { setTab(item.id); setSelTable(null); setSelOrder(null); }}
                                title={item.label}
                                className={`relative flex flex-col items-center justify-center p-2 rounded-[22px] w-[70px] md:w-[74px] h-[64px] md:h-[72px] transition-all duration-200 active:scale-95 group
                                    ${active 
                                        ? (dark ? "bg-sky-500/20 text-sky-400" : "bg-[#eaf5ff] text-[#0088cc]") 
                                        : (dark ? "text-slate-300 hover:text-white hover:bg-slate-800/60" : "text-slate-500 hover:text-slate-700 hover:bg-slate-50")
                                    }`}>
                                <item.icon size={21} strokeWidth={active ? 2.5 : 2} className={`transition-transform duration-200 ${active ? "scale-105" : "group-hover:scale-105"}`} />
                                
                                {item.id === "tables" && (
                                    <div className="flex flex-col items-center leading-none mt-1">
                                        <span className={`text-[10px] tracking-wider uppercase ${active ? "font-black" : "font-bold"}`}>{lang === "ru" ? "НА" : "NA"}</span>
                                        <span className={`text-[10px] tracking-wider uppercase mt-0.5 ${active ? "font-black" : "font-bold"}`}>{lang === "ru" ? "СТОЛ" : "STOL"}</span>
                                    </div>
                                )}
                                {item.id === "takeaway" && (
                                    <div className="flex flex-col items-center leading-none mt-1">
                                        <span className={`text-[10px] tracking-wider uppercase ${active ? "font-black" : "font-bold"}`}>{lang === "ru" ? "С" : "S"}</span>
                                        <span className={`text-[10px] tracking-wider uppercase mt-0.5 ${active ? "font-black" : "font-bold"}`}>{lang === "ru" ? "СОБОЙ" : "SOBOY"}</span>
                                    </div>
                                )}
                                {item.id === "delivery" && (
                                    <div className="flex flex-col items-center leading-none mt-1">
                                        <span className={`text-[10px] tracking-wider uppercase ${active ? "font-black" : "font-bold"}`}>{lang === "ru" ? "ДОСТАВКА" : "DOSTAVKA"}</span>
                                    </div>
                                )}

                                {item.count > 0 && (
                                    <span className={`absolute -top-1 -right-1 w-[18px] h-[18px] rounded-full text-[9px] font-black flex items-center justify-center text-white shadow-sm ${dark ? "ring-2 ring-slate-900" : "ring-2 ring-white"} ${item.badge}`}>
                                        {item.count}
                                    </span>
                                )}
                            </button>
                        );
                    })}

                    {/* ── BOTTOM CONTROLS — sidebar past qismi ── */}
                    <div className="hidden md:flex flex-col items-center mt-auto pb-4 pt-2 w-full gap-2">
                        <div className={`w-10 h-px mb-1 ${dark ? "bg-white/10" : "bg-slate-200"}`} />

                        {/* Profile avatar with dropdown — opens upward */}
                        <div className="relative z-[120]">
                            <div 
                                onClick={() => setShowProfileMenu(!showProfileMenu)}
                                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm cursor-pointer border-2 transition-all ${dark ? "bg-gray-600 text-gray-200 border-gray-500 hover:border-sky-400" : "bg-gray-200 text-gray-700 border-gray-300 hover:border-sky-400"} ${showProfileMenu ? "border-sky-400" : ""}`}>
                                {waiterName.charAt(0)}
                            </div>
                            
                            {/* Overlay to close menu when clicking outside */}
                            {showProfileMenu && (
                                <div 
                                    className="fixed inset-0 z-[125]" 
                                    onClick={() => setShowProfileMenu(false)}
                                />
                            )}

                            {/* Dropdown opens UPWARD — fixed so overflow:hidden parents don't clip it */}
                            <div className={`fixed bottom-20 left-[88px] w-72 transition-all origin-bottom-left transform z-[999] ${showProfileMenu ? "opacity-100 pointer-events-auto scale-100" : "opacity-0 pointer-events-none scale-95"}`}>
                                <div className={`rounded-xl shadow-2xl border overflow-hidden ${dark ? "bg-gray-800 border-gray-700 shadow-black/50" : "bg-white border-gray-200 shadow-gray-200/50"}`}>
                                    <div className="p-3">
                                        {/* User Header */}
                                        <div className="flex items-center gap-2.5 pb-2.5 mb-2.5 border-b border-slate-200 dark:border-slate-700">
                                            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm shrink-0 ${dark ? "bg-sky-600 text-white" : "bg-sky-100 text-sky-700"}`}>
                                                {waiterName.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-black truncate leading-tight">{waiterName}</p>
                                                <p className={`text-[10px] font-bold uppercase tracking-wider ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                                    {(store.kassirSession as any)?.role || "Foydalanuvchi"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Interfeys Uslubi: Klassik / Oddiy rejim */}
                                        <div className={`mb-3 p-2 rounded-xl border ${dark ? "bg-slate-700/40 border-slate-600" : "bg-slate-50 border-slate-200"}`}>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <span className={`text-[10px] font-black uppercase tracking-wider ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                                    {lang === "ru" ? "Стиль интерфейса" : "Interfeys uslubi"}
                                                </span>
                                                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider ${uiMode === "rkeeper" ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-700"}`}>
                                                    {uiMode === "rkeeper" ? (lang === "ru" ? "ОБЫЧНЫЙ РЕЖИМ" : "ODDIY REJIM") : (lang === "ru" ? "КЛАССИЧЕСКИЙ РЕЖИМ" : "KLASSIK REJIM")}
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setUiMode("classic")}
                                                    className={`py-1.5 px-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 whitespace-nowrap ${
                                                        uiMode === "classic"
                                                            ? (dark ? "bg-slate-800 text-white shadow-sm border border-slate-600" : "bg-white text-slate-800 shadow-sm border border-slate-200")
                                                            : (dark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-800")
                                                    }`}
                                                >
                                                    <span>📱</span> {lang === "ru" ? "Классический" : "Klassik rejim"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setUiMode("rkeeper")}
                                                    className={`py-1.5 px-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 whitespace-nowrap ${
                                                        uiMode === "rkeeper"
                                                            ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                                                            : (dark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-800")
                                                    }`}
                                                >
                                                    <span>🍽️</span> {lang === "ru" ? "Обычный" : "Oddiy rejim"}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Tungi / Kunduzgi rejim (Dark Mode) */}
                                        <div className={`mb-3 p-2 rounded-xl border flex items-center justify-between ${dark ? "bg-slate-700/40 border-slate-600" : "bg-slate-50 border-slate-200"}`}>
                                            <div className="flex items-center gap-2">
                                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${dark ? "bg-amber-400/20 text-amber-400" : "bg-indigo-100 text-indigo-600"}`}>
                                                    {dark ? <Moon size={15} /> : <Sun size={15} />}
                                                </div>
                                                <div>
                                                    <p className={`text-xs font-black leading-none ${dark ? "text-slate-100" : "text-slate-800"}`}>
                                                        {dark ? (lang === "ru" ? "Ночной режим" : "Tungi rejim") : (lang === "ru" ? "Дневной режим" : "Kunduzgi rejim")}
                                                    </p>
                                                    <p className={`text-[10px] font-semibold mt-0.5 ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                                        {dark ? (lang === "ru" ? "Тёмная тема активна" : "To'q mavzu faol") : (lang === "ru" ? "Светлая тема активна" : "Yorug' mavzu faol")}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={toggleDark}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-black transition active:scale-95 ${dark ? "bg-amber-400 text-slate-900 shadow-md shadow-amber-400/20" : "bg-slate-900 text-white shadow-md shadow-slate-900/20"}`}
                                            >
                                                {dark ? (lang === "ru" ? "☀️ Светлый" : "☀️ Yorug'") : (lang === "ru" ? "🌙 Тёмный" : "🌙 To'q")}
                                            </button>
                                        </div>

                                        {/* Menu Items */}
                                        <div className={`pt-2 border-t ${dark ? "border-gray-700" : "border-gray-200"} flex flex-col gap-0.5`}>
                                            {/* Kunlik Hisobot */}
                                            <button 
                                                onClick={() => { setShowProfileMenu(false); handleOpenOtchot(); }} 
                                                className={`w-full text-left px-3 py-2 text-sm font-bold rounded-lg transition-colors flex items-center gap-2.5 ${dark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-100"}`}
                                            >
                                                <span className="text-base">📊</span> 
                                                <span>{lang === "ru" ? "ДНЕВНОЙ ОТЧЕТ" : "KUNLIK OTCHOT (HISOBOT)"}</span>
                                            </button>

                                            {/* Cheklar va Qaytaruv */}
                                            <button 
                                                onClick={() => { setShowProfileMenu(false); setShowRefundModal(true); }} 
                                                className={`w-full text-left px-3 py-2 text-sm font-bold rounded-lg transition-colors flex items-center gap-2.5 ${dark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-100"}`}
                                            >
                                                <span className="text-base">🔙</span> 
                                                <span>{lang === "ru" ? "ЧЕКИ И ВОЗВРАТ" : "CHEKLAR & QAYTARUV (VOZVRAT)"}</span>
                                            </button>

                                            {/* Smena ochish / yopish */}
                                            {currentShift ? (
                                                <button 
                                                    onClick={() => { 
                                                        setShowProfileMenu(false); 
                                                        if (!hasCloseShiftPerm) {
                                                            alert("Sizda smenani yopish huquqi yo'q!\nIltimos, menejer yoki adminga murojaat qiling.");
                                                            return;
                                                        }
                                                        setShowCloseShift(true); 
                                                    }} 
                                                    className={`w-full text-left px-3 py-2 text-sm font-bold rounded-lg transition-colors flex items-center gap-2.5 ${hasCloseShiftPerm ? "text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40" : "text-slate-400 cursor-not-allowed opacity-50"}`}
                                                >
                                                    <span className="text-base">🔒</span> 
                                                    <span>{lang === "ru" ? "ЗАКРЫТЬ СМЕНУ (Z-ОТЧЕТ)" : "SMENANI YOPISH (Z-OTCHYOT)"}</span>
                                                    {!hasCloseShiftPerm && <span className="text-[10px] ml-auto text-slate-400">Ruxsat yo'q</span>}
                                                </button>
                                            ) : (
                                                <button 
                                                    onClick={() => { setShowProfileMenu(false); setShowOpenShift(true); }} 
                                                    className={`w-full text-left px-3 py-2 text-sm font-bold rounded-lg transition-colors flex items-center gap-2.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40`}
                                                >
                                                    <span className="text-base">🟢</span> 
                                                    <span>{lang === "ru" ? "ОТКРЫТЬ СМЕНУ" : "SMENANI OCHISH"}</span>
                                                </button>
                                            )}

                                            {/* Mening zakazlarim (Buyurtmalar) */}
                                            <button 
                                                onClick={() => { setShowProfileMenu(false); handleOpenZakaz(); }} 
                                                className={`w-full text-left px-3 py-2 text-sm font-bold rounded-lg transition-colors flex items-center gap-2.5 ${dark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-100"}`}
                                            >
                                                <span className="text-base">🍽️</span> 
                                                <span>{lang === "ru" ? "МОИ ЗАКАЗЫ" : "MENING BUYURTMALARIM (ZAKAZLAR)"}</span>
                                            </button>

                                            {/* KDS Oshxona */}
                                            <button 
                                                onClick={() => { setShowProfileMenu(false); router.push("/kds"); }} 
                                                className={`w-full text-left px-3 py-2 text-sm font-bold rounded-lg transition-colors flex items-center gap-2.5 ${dark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-100"}`}
                                            >
                                                <span className="text-base">🍳</span> 
                                                <span>{lang === "ru" ? "KDS КУХНЯ" : "KDS OSHXONA EKRANI"}</span>
                                            </button>

                                            {/* TV Zal Ekrani */}
                                            <button 
                                                onClick={() => { setShowProfileMenu(false); router.push("/tv"); }} 
                                                className={`w-full text-left px-3 py-2 text-sm font-bold rounded-lg transition-colors flex items-center gap-2.5 ${dark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-100"}`}
                                            >
                                                <span className="text-base">📺</span> 
                                                <span>{lang === "ru" ? "ТВ ЭКРАН" : "TV ZAL EKRANI"}</span>
                                            </button>

                                            {/* Printer Sozlamalari */}
                                            <button 
                                                onClick={() => { setShowProfileMenu(false); router.push("/eviko-pos/printers"); }} 
                                                className={`w-full text-left px-3 py-2 text-sm font-bold rounded-lg transition-colors flex items-center gap-2.5 ${dark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-100"}`}
                                            >
                                                <span className="text-base">🖨️</span> 
                                                <span>{lang === "ru" ? "НАСТРОЙКИ ПРИНТЕРА" : "PRINTER SOZLAMALARI"}</span>
                                            </button>

                                            {/* Tex Yordam */}
                                            <button 
                                                onClick={() => { setShowProfileMenu(false); router.push("/eviko-pos/support"); }} 
                                                className={`w-full text-left px-3 py-2 text-sm font-bold rounded-lg transition-colors flex items-center gap-2.5 ${dark ? "text-gray-200 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-100"}`}
                                            >
                                                <span className="text-base">🎧</span> 
                                                <span>{lang === "ru" ? "ТЕХПОДДЕРЖКА" : "TEX YORDAM"}</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Background selection */}
                        <div className="relative z-[120]">
                            <button 
                                onClick={() => setShowPosBgMenu(!showPosBgMenu)}
                                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${dark ? "bg-slate-700 text-white hover:bg-slate-600" : "bg-slate-200 text-slate-800 hover:bg-slate-300"} ${showPosBgMenu ? "ring-2 ring-sky-400" : ""}`} 
                                title="Fonni o'zgartirish"
                            >
                                <ImageIcon size={15} />
                            </button>
                            
                            {/* Overlay */}
                            {showPosBgMenu && (
                                <div className="fixed inset-0 z-[125]" onClick={() => setShowPosBgMenu(false)} />
                            )}

                            {/* Dropdown opens UPWARD/RIGHTWARD */}
                            <div className={`fixed bottom-12 left-[88px] w-64 transition-all origin-bottom-left transform z-[999] ${showPosBgMenu ? "opacity-100 pointer-events-auto scale-100" : "opacity-0 pointer-events-none scale-95"}`}>
                                <div className={`rounded-xl shadow-2xl border p-3 ${dark ? "bg-gray-800 border-gray-700 shadow-black/50" : "bg-white border-gray-200 shadow-gray-200/50"}`}>
                                    <h4 className={`text-xs font-bold mb-3 ${dark ? "text-slate-300" : "text-slate-700"}`}>Orqa fonni tanlash</h4>
                                    <div className="grid grid-cols-4 gap-2">
                                        {POS_BACKGROUNDS.map((bg) => (
                                            <button
                                                key={bg.id}
                                                onClick={() => changePosBg(bg.value)}
                                                className={`relative w-full aspect-square rounded-lg overflow-hidden border-2 transition-all hover:scale-105 active:scale-95 ${posBg === bg.value ? "border-amber-400 shadow-md" : "border-transparent"}`}
                                                title={bg.name}
                                                style={
                                                    bg.type === "color" && bg.value ? { backgroundColor: bg.value } 
                                                    : bg.type === "gradient" ? { backgroundImage: bg.value }
                                                    : {}
                                                }
                                            >
                                                {bg.type === "color" && !bg.value && (
                                                    <div className={`w-full h-full flex items-center justify-center ${dark ? "bg-slate-900" : "bg-slate-100"}`}>
                                                        <span className="text-[9px] font-bold">X</span>
                                                    </div>
                                                )}
                                                {bg.type === "image" && (
                                                    <img src={bg.value} className="w-full h-full object-cover" alt={bg.name} />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Lang toggle */}
                        <button onClick={toggleLang} className={`px-2 py-1 rounded-full text-[10px] font-black border-2 transition-all ${lang === "uz" ? "bg-sky-500 text-white border-sky-500" : "bg-purple-600 text-white border-purple-600"}`}>
                            {lang === "uz" ? "OʻZ" : "RU"}
                        </button>

                        {/* Refresh */}
                        <button onClick={() => window.location.reload()} className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${dark ? "bg-slate-700 text-white hover:bg-slate-600" : "bg-slate-200 text-slate-800 hover:bg-slate-300"}`} title="Yangilash">
                            <RefreshCw size={15} />
                        </button>

                        {/* Minimize */}
                        <MinimizeButton dark={dark} />

                        {/* Lock / Logout */}
                        <button onClick={logout} className="w-9 h-9 rounded-full flex items-center justify-center text-white" style={{ background: "#0ea5e9" }} title="Blokirovka">
                            <Lock size={15} />
                        </button>
                    </div>
                </aside>


                {/* TABLE TAB — full-width grid, menu opens as overlay modal */}
                {tab === "tables" && (
                    <div className="relative flex-1 overflow-hidden flex flex-col">
                        {/* R-KEEPER TOP ZONE TABS & COLOR LEGEND */}
                        {uiMode === "rkeeper" && tables.length > 0 && (
                            <div className={`px-5 py-2.5 border-b flex items-center justify-between gap-4 shrink-0 shadow-sm sticky top-0 z-20 ${dark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200"}`}>
                                {/* Zone Tabs */}
                                <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
                                    <button
                                        type="button"
                                        onClick={() => setZone("all")}
                                        className={`px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider transition whitespace-nowrap ${
                                            zone === "all"
                                                ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                                                : (dark ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-slate-100 hover:bg-slate-200 text-slate-700")
                                        }`}
                                    >
                                        Barchasi ({tables.length})
                                    </button>
                                    {zones.map(zName => {
                                        const zTablesCount = tables.filter(t => t.zone === zName).length;
                                        return (
                                            <button
                                                type="button"
                                                key={zName}
                                                onClick={() => setZone(zName)}
                                                className={`px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition whitespace-nowrap ${
                                                    zone === zName
                                                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                                                        : (dark ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-slate-100 hover:bg-slate-200 text-slate-700")
                                                }`}
                                            >
                                                {zName} ({zTablesCount})
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Color Legend (R-Keeper Standarti) */}
                                <div className={`hidden lg:flex items-center gap-3.5 text-xs font-bold shrink-0 ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm"></span> Bo&apos;sh</span>
                                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-600 shadow-sm"></span> Band</span>
                                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm"></span> Pre-chek</span>
                                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-fuchsia-600 shadow-sm"></span> Bron</span>
                                </div>
                            </div>
                        )}

                        {/* Tables grid — full width */}
                        <main className={`flex-1 overflow-y-auto p-5 ${dark ? (posBg ? "bg-slate-950/75 backdrop-blur-sm" : "") : ""}`}>
                            {tables.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center gap-3 text-gray-400">
                                    <UtensilsCrossed size={48} className="text-gray-300" />
                                    <p className="font-bold text-gray-500">Stollar topilmadi</p>
                                    <p className="text-sm">Admin panelda stol va joy qo&apos;shing</p>
                                    <button onClick={() => store.fetchSmartTables()} className="mt-2 px-4 py-2 rounded-xl bg-sky-500 text-white font-bold text-sm flex items-center gap-2"><RefreshCw size={14} /> Yangilash</button>
                                </div>
                            ) : (
                                <>

                                    {Object.entries(visibleByZone).map(([zoneName, zoneTables]) => (
                                    <div key={zoneName} className="mb-8">
                                        <h2 className={`text-sm font-black uppercase tracking-widest mb-4 flex items-center gap-2 ${dark ? "text-slate-200" : "text-slate-500"}`}>
                                            <span className={dark ? "text-slate-300" : "text-slate-400"}>#</span> {zoneName}
                                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${th.tabInact(dark)}`}>{zoneTables.length} stol</span>
                                        </h2>
                                        <div className="grid gap-3.5" style={{ gridTemplateColumns: uiMode === "rkeeper" ? "repeat(auto-fill, minmax(145px, 1fr))" : "repeat(auto-fill, minmax(130px, 1fr))" }}>
                                            {zoneTables.map(t => {
                                                const uRes = reservations.find(r => r.tableId === t.id && r.status === "confirmed");
                                                return (
                                                <TableCard key={t.id} table={t} isSelected={selTable?.id === t.id} upcomingRes={uRes} onCancelRes={handleCancelRes}
                                                    onClick={() => {
                                                        if (uRes) {
                                                            const resTime = new Date(uRes.reservationTime).getTime();
                                                            const diffMins = (resTime - Date.now()) / 60000;
                                                            if (diffMins <= 20) {
                                                                if (t.status === "free") {
                                                                    const timeStr = new Date(uRes.reservationTime).toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
                                                                    const isOwner = window.confirm(`Bu stol bugun ${timeStr} da ${uRes.customerName} uchun band qilingan.\n\nFaqat haqiqiy buyurtma egalarigina o'tira oladi. Xoziroq mehmonga joy ko'rsatasizmi? (Tasdiqlasangiz stol band etiladi)`);
                                                                    if (!isOwner) return;
                                                                } else if (t.status === "occupied" || t.status === "receipt") {
                                                                    alert(`Diqqat! Ushbu stol ${new Date(uRes.reservationTime).toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"})} da mijozga band qilingan.\n\nYangi qo'shimcha zakaz urish taqiqlanadi! Iltimos, hozirgi mehmonlarni tezda hisob-kitob qilib stolni kutayotgan mijozga bo'shatib bering.`);
                                                                    // Do NOT return here! The cashier MUST be able to open the table to checkout the guests!
                                                                    // Allowing them to proceed to the cart:
                                                                }
                                                            }
                                                        }

                                                        if (t.status === "reserved") {
                                                            setActionTable(t);
                                                        } else {
                                                            setSelTable(t); setActiveShot(1);
                                                            setTableView(t.status === "free" ? "menu" : "order"); 
                                                            fetchTableOrdersFromDB(t.id);
                                                        }
                                                    }} />
                                                )
                                            })}
                                        </div>
                                    </div>
                                    ))}
                                </>
                            )}
                        </main>

                        {/* FULLSCREEN MENU MODAL — opens when table clicked */}
                        {/* FULLSCREEN MODAL — split: left=menu, right=receipt+actions */}

                        {selTable && (
                            <div className={`absolute inset-0 z-50 flex flex-col ${th.panel(dark)}`}>
                                {/* Header */}
                                <div className="flex items-center justify-between px-4 md:px-6 py-3 md:py-3.5 shrink-0 border-b border-white/10 shadow-md z-10" style={{ background: uiMode === "rkeeper" ? "linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 60%, #2563eb 100%)" : "linear-gradient(135deg, #0284c7 0%, #2563eb 100%)" }}>
                                    <div className="flex items-center gap-3 md:gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center border border-white/20 backdrop-blur-sm shadow-inner">
                                            <UtensilsCrossed size={20} className="text-white" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <p className="font-black text-lg md:text-xl text-white leading-none tracking-tight">{selTable.name}-STOL</p>
                                                {uiMode === "rkeeper" && (
                                                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-black/30 border border-white/20 text-white">
                                                        Oddiy rejim
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[10px] md:text-[11px] text-sky-100 mt-1 font-bold uppercase tracking-widest leading-none opacity-90">{selTable.zone} · {selTable.waiter || store.kassirSession?.name || "Ofitsiant"}</p>
                                        </div>
                                        {selTable.amount > 0 && (
                                            <div className="ml-2 md:ml-6 flex items-center">
                                                <span className="px-3 py-1.5 rounded-xl bg-white text-blue-700 text-xs md:text-sm font-black shadow-lg shadow-black/10 tracking-tight">
                                                    {fmt(selTable.amount)} <span className="text-[9px] md:text-[10px] uppercase font-bold opacity-70">UZS</span>
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    <button onClick={() => {
                                        if (selTable.status === "free") {
                                            setTableOrders(prev => {
                                                const next = { ...prev };
                                                delete next[selTable.id];
                                                return next;
                                            });
                                        } else {
                                            fetchTableOrdersFromDB(selTable.id);
                                        }
                                        setSelTable(null);
                                    }} className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/25 flex items-center justify-center transition-all border border-transparent hover:border-white/40 shadow-sm active:scale-95">
                                        <X size={22} className="text-white" />
                                    </button>
                                </div>



                                {/* Body: left=MenuPanel, right=receipt+actions */}
                                <div className="flex flex-col lg:flex-row flex-1 overflow-y-auto lg:overflow-hidden relative custom-scrollbar">

                                    {/* LEFT: MenuPanel (always visible) */}
                                    <div className="w-full h-[75vh] lg:h-auto lg:flex-1 shrink-0 overflow-hidden lg:border-r border-gray-200">

                                        <MenuPanel

                                            onConfirm={async (cart) => {
                                                const modCart = isSaboyMode ? cart.map(c => ({...c, isSaboy: true, shotId: activeShot})) : cart.map(c => ({...c, shotId: activeShot}));

                                                // Faqat LOCAL STATE ni yangilaymiz — buyurtma faqat "TASDIQLASH" bosilgandagina bazaga saqlanadi
                                                setTableOrders(prev => {
                                                    const existing = prev[selTable.id] || [];
                                                    const merged = existing.map((m: any) => ({ ...m }));
                                                    modCart.forEach(c => {
                                                        const idx = merged.findIndex((m: any) => m.item.id === c.item.id && !!m.isSaboy === !!c.isSaboy && (m.shotId || 1) === activeShot);
                                                        if (idx >= 0) merged[idx] = { ...merged[idx], qty: merged[idx].qty + c.qty };
                                                        else merged.push({ ...c });
                                                    });
                                                    return { ...prev, [selTable.id]: merged };
                                                });
                                            }}

                                            onPay={async (cart, method, customerId, payments) => {
                                                if (!currentShift && shiftChecked) {
                                                    alert("⚠️ Smena ochilmagan!\n\nTo'lovlarni qabul qilish uchun avval smenani oching.");
                                                    setShowOpenShift(true);
                                                    return;
                                                }
                                                const token = store.kassirSession?.token || store.deviceSession?.token;
                                                const hdrs: Record<string, string> = { "Content-Type": "application/json" };
                                                if (token) hdrs["Authorization"] = `Bearer ${token}`;
                                                const subtotal = Math.round(cart.reduce((s, c) => s + c.item.price * c.qty, 0));
                                                let paidOnline = false;
                                                if (isOnline) {
                                                    try {
                                                        const payRes = await fetch("/api/eviko/pay", {
                                                            method: "POST", headers: hdrs,
                                                            body: JSON.stringify({
                                                                tableId: selTable.id,
                                                                items: cart.filter((c: any) => c?.item).map((c: any) => ({ menuItemId: c.item.id, name: c.item.name, qty: c.qty, price: c.item.price })),
                                                                paymentMethod: method,
                                                                payments,
                                                                customerId,
                                                                total: subtotal,
                                                                waiterName: store.kassirSession?.name,
                                                                tableLabel: selTable.name,
                                                                serviceFee: (selTable.serviceFee ?? 0) / 100,
                                                            }),
                                                        });
                                                        if (payRes.ok) {
                                                            paidOnline = true;
                                                            fetch(`/api/eviko/orders-db?tableId=${selTable.id}`, { method: "DELETE", headers: hdrs }).catch(() => {});
                                                        } else if (payRes.status !== 502 && payRes.status !== 503 && payRes.status !== 504) {
                                                            const errData = await payRes.json().catch(() => ({}));
                                                            alert(errData.error || "To'lov amalga oshmadi. Qayta urinib ko'ring.");
                                                            return;
                                                        }
                                                    } catch (e) {
                                                        console.warn("[MenuPanel onPay] Server xatosi, offline saqlanmoqda...", e);
                                                    }
                                                }

                                                if (!paidOnline) {
                                                    try {
                                                        await addOfflineOrder({
                                                            tableId: selTable.id,
                                                            tableName: selTable.name,
                                                            waiterName: store.kassirSession?.name || "Kassir",
                                                            items: cart.filter((c: any) => c?.item).map((c: any) => ({
                                                                id: c.item.id,
                                                                name: c.item.name,
                                                                qty: c.qty,
                                                                price: c.item.price,
                                                                printerIp: (c.item as any).printerIp,
                                                            })),
                                                            paymentMethod: method,
                                                            payments,
                                                            total: subtotal,
                                                            serviceFee: (selTable.serviceFee ?? 0) / 100,
                                                            customerId: customerId || null,
                                                        });
                                                        setPendingOfflineCount(prev => prev + 1);
                                                        setIsOnline(false);
                                                    } catch (err) {
                                                        console.error("[OFFLINE SAVE ERR]", err);
                                                    }
                                                }
                                                setTableOrders(prev => {
                                                    const updated = { ...prev };
                                                    delete updated[selTable.id];
                                                    return updated;
                                                });
                                                useStore.setState(s => ({
                                                    smartTables: s.smartTables.map(t => t.id === selTable.id ? { ...t, status: "free", amount: 0, since: null } : t)
                                                }));
                                                setSelTable(null);
                                                useStore.getState().fetchSmartTables();
                                            }}

                                            kassirPrinterIp={store.kassirSession?.printerIp || store.deviceSession?.printerIp || ""}
                                            autoPrintReceipt={store.kassirSession?.autoPrintReceipt !== false && store.deviceSession?.autoPrintReceipt !== false}
                                            instantAdd
                                            servicePct={selTable.serviceFee ?? 0}
                                            tableName={selTable.name}
                                        />

                                    </div>



                                    {/* RIGHT: Receipt + action buttons */}
                                    <div className={`w-full lg:w-[420px] h-auto lg:h-full shrink-0 flex flex-col lg:border-l z-20 transition-all duration-300 ${dark ? "bg-slate-900 border-white/[0.06]" : "bg-white border-slate-100"}`}>

                                        {/* Table info header — premium minimal */}
                                        <div className={`px-4 py-3 border-b shrink-0 flex items-center justify-between ${dark ? "border-white/[0.06]" : "border-slate-100"}`}>
                                            <div className="flex items-center gap-3">
                                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${dark ? "bg-sky-500/15 text-sky-400" : "bg-sky-50 text-sky-600"}`}>
                                                    <Receipt size={16} strokeWidth={2} />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className={`font-black text-[15px] leading-none tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>{selTable.name}</p>
                                                    <p className={`text-[10px] mt-0.5 font-semibold tracking-widest uppercase ${dark ? "text-slate-500" : "text-slate-400"}`}>{selTable.zone}</p>
                                                </div>
                                            </div>
                                            {selTable.amount > 0 && (
                                                <div className={`flex flex-col items-end px-2.5 py-1.5 rounded-xl ${dark ? "bg-emerald-900/20" : "bg-emerald-50"}`}>
                                                    <span className={`text-[9px] font-bold uppercase tracking-widest leading-none mb-0.5 ${dark ? "text-emerald-500" : "text-emerald-600"}`}>Jami</span>
                                                    <span className={`text-sm font-black tracking-tight ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{fmt(selTable.amount)}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Multi-Shot Tabs */}
                                        {(() => {
                                            const tableOps = tableOrders[selTable.id] || [];
                                            const distinctShots = Array.from(new Set(tableOps.map((o: any) => o.shotId || 1))).sort((a: any, b: any) => a - b);
                                            return (
                                                <div className={`px-3 py-2.5 flex items-center gap-2 overflow-x-auto border-b shrink-0 custom-scrollbar ${dark ? "border-white/5 bg-black/20" : "border-slate-200 bg-blue-50/40"}`}>
                                                    {distinctShots.map(shot => (
                                                        <button key={shot as number} onClick={() => setActiveShot(shot as number)}
                                                            className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all whitespace-nowrap flex-shrink-0 ${activeShot === shot ? "bg-blue-600 text-white shadow-md shadow-blue-500/30 ring-2 ring-blue-400" : (dark ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-300")}`}>
                                                            {shot}-Chek
                                                        </button>
                                                    ))}
                                                    {(!distinctShots.includes(activeShot)) && (
                                                        <button className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all whitespace-nowrap flex-shrink-0 bg-blue-600 text-white shadow-md shadow-blue-500/30 ring-2 ring-blue-400`}>
                                                            {activeShot}-Chek
                                                        </button>
                                                    )}
                                                    <button onClick={() => setActiveShot(Math.max(...(distinctShots.length ? distinctShots as number[] : [1]), activeShot) + 1)}
                                                        className={`px-2.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center justify-center shrink-0 ${dark ? "bg-emerald-900/30 text-emerald-400 hover:bg-emerald-900/60" : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200 shadow-sm"}`} title="Yangi chek qo'shish">
                                                        <Plus size={14} strokeWidth={3} />
                                                    </button>
                                                </div>
                                            );
                                        })()}

                                        {/* Buyurtma tarkibi */}
                                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                                            {(() => {
                                                const activeOrders = (tableOrders[selTable.id] || []).filter((c: any) => (c.shotId || 1) === activeShot);
                                                const isTableLoading = tableOrdersLoading === selTable.id;

                                                if (isTableLoading && activeOrders.length === 0) {
                                                    return (
                                                        <div className="flex flex-col items-center justify-center h-full gap-3 py-12">
                                                            <div className="w-8 h-8 border-3 border-sky-500/30 border-t-sky-500 rounded-full animate-spin" />
                                                            <p className={`text-xs font-bold tracking-wide uppercase ${dark ? "text-slate-400" : "text-slate-500"}`}>Buyurtmalar yuklanmoqda...</p>
                                                        </div>
                                                    );
                                                }

                                                if (activeOrders.length === 0) {
                                                    return (
                                                        <div className="flex flex-col items-center justify-center h-full gap-4 py-12 opacity-80">
                                                            <div className={`w-20 h-20 rounded-[2rem] flex items-center justify-center border-2 border-dashed ${dark ? "bg-slate-800/50 border-slate-700 text-slate-600" : "bg-slate-100 border-slate-300 text-slate-400"}`}>
                                                                <ShoppingBag size={32} />
                                                            </div>
                                                            <div className="text-center">
                                                                <p className={`text-base font-bold mb-1 ${dark ? "text-slate-300" : "text-slate-600"}`}>{activeShot}-Chek hali bo'sh</p>
                                                                <p className={`text-xs font-semibold ${dark ? "text-slate-500" : "text-slate-400"}`}>Chapdan taom tanlang</p>
                                                            </div>
                                                        </div>
                                                    );
                                                }
                                                return (
                                                    <div className="px-3 pt-3 pb-2 space-y-1.5">
                                                        {activeOrders.map((c: any, i: number) => {
                                                            const itemObj = c.item || { id: c.id, name: c.name, price: c.price, unit: c.unit };
                                                            return (
                                                                <div key={i} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-colors group ${
                                                                    uiMode === "rkeeper" 
                                                                        ? (dark ? "bg-slate-800/60 border-slate-700/60 hover:bg-slate-800" : "bg-white border-slate-200 hover:bg-slate-50 shadow-sm")
                                                                        : (dark ? "hover:bg-white/[0.04] border-transparent" : "hover:bg-slate-50 border-transparent")
                                                                }`}>
                                                                    {/* Item index */}
                                                                    {uiMode === "rkeeper" && (
                                                                        <span className={`w-4 text-center text-[11px] font-black shrink-0 ${dark ? "text-slate-500" : "text-slate-400"}`}>
                                                                            {i + 1}.
                                                                        </span>
                                                                    )}
                                                                    {/* Item name & meta */}
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className={`text-[13px] font-black leading-tight truncate ${dark ? "text-slate-100" : "text-slate-800"}`}>
                                                                            {c.isSaboy && <span className="mr-1 text-amber-500">📦 [SABOY]</span>}
                                                                            {itemObj.name}
                                                                        </p>
                                                                        <p className={`text-[11px] font-bold mt-0.5 ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                                                            {c.qty} {itemObj.unit || "ta"} × {fmt(itemObj.price || 0)}
                                                                        </p>
                                                                    </div>
                                                                    {/* Controls */}
                                                                    <div className="flex items-center gap-1">
                                                                        <button onClick={() => handleUpdateTableItem(c, isWeightUnit(itemObj?.unit) ? -0.1 : -1)} className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors font-bold ${dark ? "bg-slate-700 text-red-400 hover:bg-red-900/40" : "bg-red-50 text-red-500 hover:bg-red-100 border border-red-200"}`}>
                                                                            <Minus size={12} strokeWidth={3} />
                                                                        </button>
                                                                        <span className={`w-6 text-center font-black text-xs ${dark ? "text-white" : "text-slate-800"}`}>
                                                                            {c.qty}
                                                                        </span>
                                                                        <button onClick={() => handleUpdateTableItem(c, isWeightUnit(itemObj?.unit) ? 0.1 : 1)} className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors font-bold ${dark ? "bg-slate-700 text-sky-400 hover:bg-sky-900/40" : "bg-sky-50 text-sky-600 hover:bg-sky-100 border border-sky-200"}`}>
                                                                            <Plus size={12} strokeWidth={3} />
                                                                        </button>
                                                                    </div>
                                                                    {/* Price */}
                                                                    <p className={`text-[13px] font-black shrink-0 tabular-nums ${dark ? "text-emerald-400" : "text-emerald-700"}`}>{fmt((itemObj.price || 0) * c.qty)}</p>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                );
                                            })()}
                                                    </div>

                                                    {/* Total Area */}
                                                    <div className="px-3 py-3">
                                                        {((selTable as any).extraPriceType === "Soatlik narx") && (
                                                             <div className={`flex items-center justify-between px-3 py-2.5 mb-2 rounded-2xl border ${dark ? "bg-amber-950/30 border-amber-900/40" : "bg-amber-50 border-amber-100"}`}>
                                                                 <span className={`text-[11px] font-bold flex items-center gap-1.5 ${dark ? "text-amber-400" : "text-amber-700"}`}>
                                                                     <Clock size={12} /> Vaqt:
                                                                 </span>
                                                                 {selTable.since ? (
                                                                     <span className={`text-[14px] font-black tabular-nums ${dark ? "text-amber-300" : "text-amber-700"}`}>
                                                                         <LiveTimerDisplay since={selTable.since} />
                                                                     </span>
                                                                 ) : (
                                                                     <button
                                                                         onClick={handleStartTimer}
                                                                         disabled={timerStarting}
                                                                         className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 active:scale-95 transition-all flex items-center justify-center gap-1"
                                                                     >
                                                                         {timerStarting ? <Loader size={13} className="animate-spin" /> : "Boshlash"}
                                                                     </button>
                                                                 )}
                                                             </div>
                                                         )}
                                                         <div className={`flex items-center justify-between px-3 py-3 rounded-2xl ${dark ? "bg-emerald-950/30 border border-emerald-900/30" : "bg-emerald-50 border border-emerald-100"}`}>
                                                             <span className={`text-[11px] font-bold uppercase tracking-wider ${dark ? "text-emerald-500" : "text-emerald-700"}`}>Stol Jami:</span>
                                                             <span className={`text-[18px] font-black tabular-nums ${dark ? "text-emerald-300" : "text-emerald-700"}`}>
                                                                 {(() => {
                                                                     const subtotal = (tableOrders[selTable.id] || []).reduce((s: number, c: any) => s + (c.item?.price ?? c.price ?? 0) * c.qty, 0);
                                                                     const isTimeBased = (selTable as any).extraPriceType === "Soatlik narx";
                                                                     const timeFee = isTimeBased ? calcTimeFee(selTable.since, (selTable as any).extraPriceValue ?? 0) : 0;
                                                                     const isTableLoading = tableOrdersLoading === selTable.id;
                                                                     const displayTotal = (subtotal === 0 && (selTable.amount ?? 0) > 0 && isTableLoading)
                                                                         ? selTable.amount + timeFee
                                                                         : subtotal + timeFee;
                                                                     return fmt(displayTotal);
                                                                 })()}
                                                                 <span className={`text-[10px] font-semibold ml-1 ${dark ? "text-emerald-600" : "text-emerald-500"}`}>UZS</span>
                                                             </span>
                                                         </div>
                                                     </div>

                                        {/* Action buttons footer — clean premium hierarchy */}
                                        <div className={`shrink-0 border-t px-3 pt-3 pb-4 flex flex-col gap-2.5 ${dark ? "border-white/[0.06] bg-slate-900" : "border-slate-100 bg-white"}`}>

                                            {/* Row 1: CHEK (secondary) + TASDIQLASH (primary) */}
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    onClick={async () => { await loadAvailablePrinters(); await handlePrintReceipt(); }}
                                                    className={`flex items-center justify-center gap-2 h-11 rounded-2xl transition-all active:scale-[0.97] border font-bold text-[11px] uppercase tracking-wide ${dark ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10" : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"}`}>
                                                    <Receipt size={15} strokeWidth={2} />
                                                    Chek
                                                </button>

                                                <button
                                                    disabled={tableConfirming}
                                                    onClick={async () => {
                                                        if (!selTable) return;
                                                        const allOrders = tableOrders[selTable.id] || [];
                                                        const activeOrders = allOrders.filter((c: any) => (c.shotId || 1) === activeShot);
                                                        if (activeOrders.length === 0) return;
                                                        setTableConfirming(true);
                                                        try {
                                                            const token = store.kassirSession?.token || store.deviceSession?.token;
                                                            const authHdr: Record<string, string> = { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
                                                            const waiterName = store.kassirSession?.name || selTable.waiter || "Kassir";

                                                            // 1. Buyurtmani DB ga to'liq saqlaymiz va stolni band qilamiz
                                                            const saveRes = await fetch("/api/eviko/orders-db", {
                                                                method: "PUT",
                                                                headers: authHdr,
                                                                body: JSON.stringify({
                                                                    tableId: selTable.id,
                                                                    items: allOrders,
                                                                    waiterName: waiterName,
                                                                }),
                                                            });
                                                            if (!saveRes.ok) {
                                                                throw new Error("Buyurtmani saqlashda xatolik yuz berdi");
                                                            }

                                                            // 2. Oshxona chekini chiqaramiz
                                                            const hasBridge = typeof window !== "undefined" && !!(window as any).ipcAPI?.localPrint;
                                                            const r = await fetch("/api/eviko/print-kitchen", {
                                                                method: "POST", headers: authHdr,
                                                                body: JSON.stringify({ tableId: selTable.id, shotId: activeShot, waiterName: waiterName, clientPrint: hasBridge }),
                                                            });
                                                            const d = await r.json().catch(() => ({}));
                                                            if (!r.ok || d.success === false) {
                                                                const msg = (d.failed && d.failed.length) ? d.failed.join("\n") : (d.error || `HTTP ${r.status}`);
                                                                console.warn("⚠️ Oshxona cheki chiqmadi:\n" + msg);
                                                            } else if (hasBridge && Array.isArray(d.jobs)) {
                                                                for (const job of d.jobs) {
                                                                    const pr = await sendPrintJob(job, authHdr);
                                                                    if (!pr.ok) console.warn(`⚠️ Oshxona cheki chiqmadi (${job.printerIp}).`);
                                                                }
                                                            }

                                                            // 3. Stol holatini va buyurtmalarni yangilaymiz
                                                            useStore.setState(s => ({
                                                                smartTables: s.smartTables.map(t => t.id === selTable.id ? { ...t, status: "occupied" } : t)
                                                            }));
                                                            await useStore.getState().fetchSmartTables();
                                                            await fetchTableOrdersFromDB(selTable.id);
                                                            setTableConfirmed(true);
                                                            setTimeout(() => setTableConfirmed(false), 3000);
                                                            setSelTable(null);
                                                        } catch (e: any) {
                                                            alert("Tasdiqlashda xato: " + (e?.message || "tarmoq xatosi"));
                                                        } finally {
                                                            setTableConfirming(false);
                                                        }
                                                    }}
                                                    className={`flex items-center justify-center gap-2 h-11 rounded-2xl transition-all active:scale-[0.97] border font-bold text-[11px] uppercase tracking-wide ${
                                                        tableConfirmed
                                                            ? "bg-emerald-500 border-emerald-600 text-white shadow-md shadow-emerald-500/30"
                                                            : dark
                                                                ? "bg-indigo-600 border-indigo-700 text-white hover:bg-indigo-500"
                                                                : "bg-indigo-600 border-indigo-700 text-white hover:bg-indigo-700"
                                                    }`}>
                                                    {tableConfirming ? <Loader size={15} className="animate-spin" /> : <Check size={15} strokeWidth={2.5} />}
                                                    {tableConfirmed ? "Yuborildi" : "Tasdiqlash"}
                                                </button>
                                            </div>

                                            {/* Row 2: SABOY toggle + ALMASHTIRISH */}
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    onClick={() => setIsSaboyMode(v => !v)}
                                                    className={`flex items-center justify-center gap-2 h-10 rounded-2xl transition-all active:scale-[0.97] border font-bold text-[11px] uppercase tracking-wide ${
                                                        isSaboyMode
                                                            ? "bg-amber-500 border-amber-600 text-white shadow-sm shadow-amber-500/30"
                                                            : dark
                                                                ? "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                                                                : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                                                    }`}>
                                                    <Package size={14} strokeWidth={2} />
                                                    Saboy {isSaboyMode && "✓"}
                                                </button>

                                                <button
                                                    onClick={() => {
                                                        setTransferPwInput("");
                                                        setTransferPwError("");
                                                        setTransferStep("auth");
                                                        setShowTransferModal(true);
                                                    }}
                                                    className={`flex items-center justify-center gap-2 h-10 rounded-2xl transition-all active:scale-[0.97] border font-bold text-[11px] uppercase tracking-wide ${
                                                        dark
                                                            ? "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                                                            : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                                                    }`}>
                                                    <span className="text-sm">⇔</span> Almash.
                                                </button>
                                            </div>

                                            {/* Row 3: KASSAGA TO'LOV — dominant CTA */}
                                            {hasPaymentPerm && (
                                                <button
                                                    onClick={() => setShowTablePay(true)}
                                                    className="w-full h-13 py-3.5 rounded-2xl font-black text-sm uppercase tracking-wider text-white flex items-center justify-center gap-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 transition-all shadow-lg shadow-emerald-500/25 active:scale-[0.98] border border-emerald-600/50">
                                                    <CreditCard size={17} strokeWidth={2} /> Kassaga To‘lov
                                                </button>
                                            )}

                                            {/* ─── Stol Almashtirish Modal ─── */}
                                            {showTransferModal && (
                                                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setShowTransferModal(false)}>
                                                    <div
                                                        className={`w-full max-w-sm rounded-3xl shadow-2xl border overflow-hidden ${
                                                            dark ? "bg-[#0F172A] border-white/10" : "bg-white border-slate-100"
                                                        }`}
                                                        onClick={e => e.stopPropagation()}
                                                    >
                                                        {/* Modal header */}
                                                        <div className="bg-indigo-600 px-6 py-5 flex items-center justify-between">
                                                            <div>
                                                                <p className="text-white font-black text-lg leading-none">↔ Stol Almashtirish</p>
                                                                <p className="text-indigo-200 text-xs mt-1 font-semibold">{selTable?.name} — {activeShot}-Chek</p>
                                                            </div>
                                                            <button onClick={() => setShowTransferModal(false)} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors">
                                                                <X size={16} />
                                                            </button>
                                                        </div>

                                                        {transferStep === "auth" ? (
                                                            /* Step 1: Kassir parolini tekshirish */
                                                            <div className="p-6">
                                                                <p className={`text-sm font-bold mb-4 ${
                                                                    dark ? "text-slate-300" : "text-slate-600"
                                                                }`}>
                                                                    🔐 Davom etish uchun kassir maxfiy kodini kiriting:
                                                                </p>
                                                                <input
                                                                    type="password"
                                                                    value={transferPwInput}
                                                                    onChange={e => { setTransferPwInput(e.target.value); setTransferPwError(""); }}
                                                                    onKeyDown={e => {
                                                                        if (e.key === "Enter") {
                                                                            const code = _menuCache?.cancelCode;
                                                                            if (!code || transferPwInput === code) {
                                                                                setTransferStep("pick");
                                                                            } else {
                                                                                setTransferPwError("Noto'g'ri kod! Qaytadan urinib ko'ring.");
                                                                            }
                                                                        }
                                                                    }}
                                                                    placeholder="Maxfiy kod..."
                                                                    autoFocus
                                                                    className={`w-full border rounded-xl px-4 py-3 text-base font-bold tracking-widest outline-none transition-all ${
                                                                        transferPwError
                                                                            ? "border-red-400 bg-red-50 text-red-700 dark:bg-red-900/20"
                                                                            : dark
                                                                                ? "border-white/10 bg-white/5 text-slate-200 focus:border-indigo-500"
                                                                                : "border-slate-200 bg-slate-50 text-slate-800 focus:border-indigo-400"
                                                                    }`}
                                                                />
                                                                {transferPwError && (
                                                                    <p className="mt-2 text-xs text-red-500 font-bold">{transferPwError}</p>
                                                                )}
                                                                <div className="flex gap-3 mt-5">
                                                                    <button
                                                                        onClick={() => setShowTransferModal(false)}
                                                                        className={`flex-1 py-3 rounded-xl font-bold text-sm border transition-all ${
                                                                            dark ? "border-white/10 text-slate-400 hover:bg-white/5" : "border-slate-200 text-slate-500 hover:bg-slate-50"
                                                                        }`}
                                                                    >
                                                                        Bekor qilish
                                                                    </button>
                                                                    <button
                                                                        onClick={() => {
                                                                            const code = _menuCache?.cancelCode;
                                                                            if (!code || transferPwInput === code) {
                                                                                setTransferStep("pick");
                                                                            } else {
                                                                                setTransferPwError("Noto'g'ri kod! Qaytadan urinib ko'ring.");
                                                                            }
                                                                        }}
                                                                        className="flex-1 py-3 rounded-xl font-bold text-sm bg-indigo-600 text-white hover:bg-indigo-700 transition-all"
                                                                    >
                                                                        Tasdiqlash →
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            /* Step 2: Stol tanlash */
                                                            <div className="p-4">
                                                                <p className={`text-xs font-bold uppercase tracking-widest mb-3 opacity-60 ${
                                                                    dark ? "text-slate-400" : "text-slate-500"
                                                                }`}>
                                                                    Qaysi stolga ko'chirmoqchisiz?
                                                                </p>
                                                                <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto custom-scrollbar">
                                                                    {tables
                                                                        .filter(t => t.id !== selTable?.id)
                                                                        .map(t => (
                                                                            <button
                                                                                key={t.id}
                                                                                disabled={transferLoading}
                                                                                onClick={() => handleTransferShot(t)}
                                                                                className={`flex flex-col items-center justify-center gap-1 p-3 rounded-2xl border-2 text-center transition-all active:scale-[0.97] ${
                                                                                    t.status === "occupied" || t.status === "receipt"
                                                                                        ? dark
                                                                                            ? "border-amber-700/60 bg-amber-900/20 text-amber-300"
                                                                                            : "border-amber-200 bg-amber-50 text-amber-700"
                                                                                        : dark
                                                                                            ? "border-white/10 bg-white/5 text-slate-200 hover:bg-indigo-900/30 hover:border-indigo-600/60"
                                                                                            : "border-slate-100 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:border-indigo-200"
                                                                                }`}
                                                                            >
                                                                                <span className="text-lg">{t.status === "occupied" || t.status === "receipt" ? "🟡" : "🟢"}</span>
                                                                                <span className="font-black text-xs leading-tight">{t.name}</span>
                                                                                <span className={`text-[9px] font-semibold uppercase ${
                                                                                    t.status === "occupied" || t.status === "receipt"
                                                                                        ? "text-amber-500"
                                                                                        : dark ? "text-emerald-500" : "text-emerald-600"
                                                                                }`}>
                                                                                    {t.status === "occupied" || t.status === "receipt" ? "Band" : "Bo'sh"}
                                                                                </span>
                                                                            </button>
                                                                        ))
                                                                    }
                                                                </div>
                                                                {transferLoading && (
                                                                    <p className="text-center text-xs text-indigo-500 font-bold mt-3 animate-pulse">Ko'chirilmoqda...</p>
                                                                )}
                                                                <button
                                                                    onClick={() => setTransferStep("auth")}
                                                                    className={`w-full mt-3 py-2.5 rounded-xl font-bold text-xs border transition-all ${
                                                                        dark ? "border-white/10 text-slate-400 hover:bg-white/5" : "border-slate-200 text-slate-500 hover:bg-slate-50"
                                                                    }`}
                                                                >
                                                                    ← Orqaga
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {showTablePay && (
                                                <PayModal
                                                    total={(tableOrders[selTable.id] || []).filter((c: any) => (c.shotId || 1) === activeShot).reduce((s: number, c: any) => s + c.item.price * c.qty, 0)}
                                                    onPay={handleTablePayDirect}
                                                    onClose={() => setShowTablePay(false)}
                                                    loading={tablePayLoading}
                                                    servicePct={selTable.serviceFee ?? 0}
                                                    canPayCash={canPayCash}
                                                    canPayCard={canPayCard}
                                                    canPayDebt={canPayDebt}
                                                />
                                            )}

                                            {/* Printer Tanlash Modal */}
                                            {showPrinterPick && (
                                                <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowPrinterPick(false)}>
                                                    <div className={`w-full max-w-sm rounded-t-3xl shadow-2xl p-5 pb-8 border-t ${dark ? "bg-slate-900 border-slate-700" : "bg-white border-transparent"}`} onClick={e => e.stopPropagation()}>
                                                        <div className="flex items-center justify-between mb-4">
                                                            <p className={`font-black text-base ${dark ? "text-slate-200" : "text-gray-800"}`}>🖨️ Printer tanlang</p>
                                                            <button onClick={() => setShowPrinterPick(false)} className={`w-7 h-7 rounded-full flex items-center justify-center text-lg leading-none transition-colors ${dark ? "bg-slate-800 text-slate-400 hover:bg-slate-700" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}>&times;</button>
                                                        </div>
                                                        {availablePrinters.length === 0 ? (
                                                            <div className={`text-center py-6 ${dark ? "text-slate-500" : "text-gray-400"}`}>
                                                                <p className="font-bold">Printer topilmadi</p>
                                                                <p className="text-xs mt-1">Sozlamalar &rarr; Printerlar bo&apos;limida printer qo&apos;shing</p>
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-2">
                                                                {availablePrinters.map(p => (
                                                                    <button key={p.id}
                                                                        onClick={() => handlePrintReceipt(p.ipAddress)}
                                                                        className={`w-full flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left ${dark ? "border-slate-800 hover:border-orange-500/50 hover:bg-orange-900/20" : "border-gray-100 hover:border-orange-300 hover:bg-orange-50"}`}>
                                                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${dark ? "bg-orange-900/40" : "bg-orange-100"}`}>
                                                                            <span className="text-orange-500 text-lg">🖨️</span>
                                                                        </div>
                                                                        <div>
                                                                            <p className={`font-black text-sm ${dark ? "text-slate-200" : "text-gray-800"}`}>{p.name}</p>
                                                                            <p className={`text-xs font-mono ${dark ? "text-slate-500" : "text-gray-400"}`}>{p.ipAddress.replace("usb://", "USB: ")}</p>
                                                                        </div>
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                        </div>



                                    </div>

                                </div>

                            </div>

                        )}


                    </div>
                )}

                {/* TAKEAWAY TAB */}
                {tab === "takeaway" && (
                    <div className={`flex-1 overflow-hidden flex flex-col relative ${uiMode === "rkeeper" ? (dark ? "bg-[#0a0f1e]" : "bg-[#f0f4ff]") : th.bg(dark)}`}>

                        {/* ── R-KEEPER TAKEAWAY HEADER ── */}
                        {uiMode === "rkeeper" ? (
                            <div className="shrink-0 flex items-center justify-between px-5 py-3 text-white shadow-xl" style={{ background: "linear-gradient(135deg,#1e40af 0%,#1d4ed8 60%,#2563eb 100%)" }}>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shadow-inner">
                                        <Package size={20} />
                                    </div>
                                    <div>
                                        <p className="font-black text-xl leading-none tracking-tight">OLIB KETISH</p>
                                        <p className="text-xs text-blue-200 font-bold mt-0.5 uppercase tracking-widest">Takeaway · {twOrders.length} ta zakaz</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="text-right">
                                        <p className="text-[10px] text-blue-200 font-bold uppercase tracking-widest">Kutilmoqda</p>
                                        <p className="text-2xl font-black leading-none">{twOrders.filter(o => o.status === "pending").length}</p>
                                    </div>
                                    <button
                                        onClick={() => { setNewOrderCart([]); setShowTwMenu(true); }}
                                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-sm bg-white text-blue-700 hover:bg-blue-50 active:scale-[0.97] transition-all shadow-lg">
                                        <Plus size={16} /> Yangi zakaz
                                    </button>
                                </div>
                            </div>
                        ) : (
                            /* ── KLASSIK TAKEAWAY HEADER ── */
                            <div className={`shrink-0 px-5 py-3 border-b flex items-center gap-3 ${th.header(dark)}`}>
                                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0" style={{ background: "linear-gradient(135deg,#3b82f6,#1d4ed8)" }}>
                                    <Package size={17} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className={`font-black text-base leading-none ${dark ? "text-slate-100" : "text-gray-900"}`}>Olib ketish</p>
                                    <p className="text-[11px] text-gray-400 mt-0.5">{twOrders.filter(o => o.status === "pending").length} ta kutilmoqda</p>
                                </div>
                                <button
                                    onClick={() => { setNewOrderCart([]); setShowTwMenu(true); }}
                                    className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-white font-black text-sm shadow-lg active:scale-[0.97] transition-all"
                                    style={{ background: "linear-gradient(135deg,#3b82f6,#1d4ed8)", boxShadow: "0 4px 14px #3b82f655" }}>
                                    <Plus size={16} /> Yangi zakaz
                                </button>
                            </div>
                        )}

                        {/* ── ORDERS CONTENT ── */}
                        <div className="flex-1 overflow-y-auto p-4">
                            {twOrders.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full gap-4">
                                    <div className={`w-20 h-20 rounded-3xl flex items-center justify-center ${uiMode === "rkeeper" ? "bg-blue-600/20 border-2 border-blue-500/30" : (dark ? "bg-blue-900/40" : "bg-blue-50")}`}>
                                        <ShoppingBag size={40} className={uiMode === "rkeeper" ? "text-blue-400" : "text-blue-200"} />
                                    </div>
                                    <p className={`text-base font-bold ${dark ? "text-slate-400" : "text-slate-500"}`}>Hali zakaz yo&apos;q</p>
                                    <button onClick={() => { setNewOrderCart([]); setShowTwMenu(true); }}
                                        className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-white font-black text-sm shadow-lg ${uiMode === "rkeeper" ? "rounded-xl" : "rounded-2xl"}`}
                                        style={{ background: "linear-gradient(135deg,#3b82f6,#1d4ed8)" }}>
                                        <Plus size={16} /> Yangi zakaz qo&apos;shish
                                    </button>
                                </div>
                            ) : uiMode === "rkeeper" ? (
                                /* ── R-KEEPER CARD GRID ── */
                                <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))" }}>
                                    {twOrders.map((o, idx) => {
                                        const isPending = o.status === "pending";
                                        const isDone    = o.status === "done";
                                        const elapsed   = (() => {
                                            const [hh, mm] = (o.time || "00:00").split(":").map(Number);
                                            const orderMs  = new Date().setHours(hh, mm, 0, 0);
                                            return Math.max(0, Math.floor((Date.now() - orderMs) / 60000));
                                        })();
                                        return (
                                            <button key={o.id} onClick={() => setSelOrder(o)}
                                                className={`relative flex flex-col justify-between p-4 rounded-2xl border-2 text-left transition-all active:scale-[0.97] shadow-lg min-h-[150px]
                                                    ${isDone
                                                        ? (dark ? "bg-gradient-to-br from-emerald-900 to-green-950 border-emerald-600/50 shadow-emerald-900/20" : "bg-gradient-to-br from-emerald-50 to-green-100 border-emerald-300 shadow-emerald-100")
                                                        : elapsed > 30
                                                            ? (dark ? "bg-gradient-to-br from-rose-900 to-red-950 border-rose-600/50 shadow-rose-900/20" : "bg-gradient-to-br from-rose-50 to-red-100 border-rose-300 shadow-rose-100")
                                                            : (dark ? "bg-gradient-to-br from-blue-900 to-indigo-950 border-blue-600/50 shadow-blue-900/20" : "bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-300 shadow-blue-100")
                                                    }`}>
                                                {/* Top: number + status badge */}
                                                <div className="flex items-start justify-between w-full">
                                                    <div className="flex items-center gap-2">
                                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm ${isDone ? "bg-emerald-500" : elapsed > 30 ? "bg-rose-500" : "bg-blue-600"}`}>
                                                            <Package size={18} className="text-white" />
                                                        </div>
                                                        <div>
                                                            <p className={`text-xl font-black leading-none ${dark ? "text-white" : "text-slate-800"}`}>#{o.num}</p>
                                                            <p className={`text-[10px] font-bold uppercase tracking-widest mt-0.5 ${isDone ? (dark ? "text-emerald-400" : "text-emerald-600") : elapsed > 30 ? (dark ? "text-rose-400" : "text-rose-600") : (dark ? "text-blue-300" : "text-blue-600")}`}>
                                                                {isDone ? "✓ TAYYOR" : elapsed > 30 ? "⚠ KECHIKDI" : "⏳ KUTILMOQDA"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <span className={`text-[11px] font-black px-2 py-1 rounded-lg ${isDone ? "bg-emerald-500 text-white" : elapsed > 30 ? "bg-rose-500 text-white" : "bg-blue-600 text-white"}`}>
                                                        {elapsed} min
                                                    </span>
                                                </div>
                                                {/* Middle: customer info */}
                                                <div className="my-2">
                                                    {o.name && <p className={`text-sm font-bold flex items-center gap-1 ${dark ? "text-slate-200" : "text-slate-700"}`}><User size={11}/> {o.name}</p>}
                                                    {o.phone && <p className={`text-xs flex items-center gap-1 mt-0.5 ${dark ? "text-slate-400" : "text-slate-500"}`}><Phone size={10}/> {o.phone}</p>}
                                                </div>
                                                {/* Bottom: total + time */}
                                                <div className={`flex items-center justify-between pt-2 border-t ${isDone ? (dark ? "border-emerald-700/40" : "border-emerald-200") : elapsed > 30 ? (dark ? "border-rose-700/40" : "border-rose-200") : (dark ? "border-blue-700/40" : "border-blue-200")}`}>
                                                    <span className={`text-base font-black ${isDone ? (dark ? "text-emerald-300" : "text-emerald-700") : elapsed > 30 ? (dark ? "text-rose-300" : "text-rose-700") : (dark ? "text-blue-300" : "text-blue-700")}`}>{fmt(o.total)} <span className="text-[10px] font-bold opacity-70">UZS</span></span>
                                                    <span className={`text-[11px] font-bold ${dark ? "text-slate-400" : "text-slate-500"}`}>{o.time}</span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                /* ── KLASSIK CARD GRID ── */
                                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                                    {twOrders.map(o => (
                                        <button key={o.id} onClick={() => setSelOrder(o)}
                                            className={`p-3 rounded-2xl border-2 text-left transition-all hover:scale-[1.02] active:scale-[0.98] shadow-sm
                                                ${o.status === "done" ? (dark ? "bg-gray-800 border-emerald-900 shadow-none" : "bg-white border-emerald-200") : (dark ? "bg-gray-800 border-amber-900 shadow-none" : "bg-white border-amber-200")}`}>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className={`font-black text-lg ${th.label(dark)}`}>#{o.num}</span>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${o.status === "done" ? (dark ? "bg-emerald-900 text-emerald-300" : "bg-emerald-100 text-emerald-700") : (dark ? "bg-amber-900 text-amber-300" : "bg-amber-100 text-amber-800")}`}>
                                                    {o.status === "done" ? "Tayyor" : "Kutilmoqda"}
                                                </span>
                                            </div>
                                            <p className={`text-xs flex items-center gap-1 mb-0.5 ${th.label(dark)}`}><User size={10}/> {o.name || "Mijoz"}</p>
                                            <p className={`text-xs flex items-center gap-1 mb-2 ${th.sub(dark)}`}><Clock size={10}/> {o.time}</p>
                                            <p className="font-black text-blue-600 text-sm">{fmt(o.total)} <span className="text-[10px] font-semibold text-gray-400">so&apos;m</span></p>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        {/* New order overlay — split layout */}
                        {showTwMenu && (
                            <div className={`absolute inset-0 z-[50] flex flex-col ${th.panel(dark)}`}>
                                {/* Header */}
                                <div className="shrink-0 flex items-center gap-3 px-4 py-3 text-white shadow" style={{ background: "linear-gradient(135deg,#3b82f6,#1d4ed8)" }}>
                                    <button onClick={() => { setShowTwMenu(false); setCustName(""); setCustPhone(""); setNewOrderCart([]); }} className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center hover:bg-white/30 transition">
                                        <ChevronLeft size={18} />
                                    </button>
                                    <Package size={18} />
                                    <p className="font-black text-base flex-1">Yangi olib ketish zakazi</p>
                                    <div className="flex items-center gap-2">
                                        <div className="relative">
                                            <User size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/60" />
                                            <input value={custName} onChange={e => setCustName(e.target.value)} placeholder="Mijoz ismi"
                                                className="pl-7 pr-3 py-1.5 rounded-xl bg-white/20 text-white placeholder-white/50 text-xs font-semibold focus:outline-none focus:bg-white/30 w-32" />
                                        </div>
                                        <div className="relative">
                                            <Phone size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/60" />
                                            <input value={custPhone} onChange={e => setCustPhone(e.target.value)} placeholder="Telefon"
                                                className="pl-7 pr-3 py-1.5 rounded-xl bg-white/20 text-white placeholder-white/50 text-xs font-semibold focus:outline-none focus:bg-white/30 w-28" />
                                        </div>
                                    </div>
                                </div>
                                {/* Body: split */}
                                <div className="flex-1 overflow-hidden flex">
                                    {/* LEFT: food menu */}
                                    <div className={`flex-1 overflow-hidden border-r ${th.border(dark)} ${th.panel(dark)}`}>
                                        <MenuPanel
                                            onConfirm={async (added) => {
                                                setNewOrderCart(prev => {
                                                    const result = prev.map(e => ({ ...e }));
                                                    for (const a of added) {
                                                        const idx = result.findIndex(r => r.item.id === a.item.id);
                                                        if (idx >= 0) result[idx].qty += a.qty;
                                                        else result.push({ ...a });
                                                    }
                                                    return result;
                                                });
                                            }}
                                            onPay={async () => {}}
                                            kassirPrinterIp={store.kassirSession?.printerIp || store.deviceSession?.printerIp || ""}
                                            autoPrintReceipt={store.kassirSession?.autoPrintReceipt !== false && store.deviceSession?.autoPrintReceipt !== false}
                                            instantAdd
                                        />
                                    </div>
                                    {/* RIGHT: receipt + actions */}
                                    <div className={`w-[450px] shrink-0 flex flex-col border-l ${th.border(dark)} ${th.panel(dark)}`}>
                                        <div className="flex-1 overflow-y-auto">
                                            <div className="px-3 pt-3">
                                                <p className={`text-[9px] font-black uppercase tracking-widest text-center mb-2 ${th.sub(dark)}`}>· · · BUYURTMA TARKIBI · · ·</p>
                                                {newOrderCart.length === 0 ? (
                                                    <div className="flex flex-col items-center justify-center py-12 gap-2">
                                                        <ShoppingBag size={32} className="text-gray-200" />
                                                        <p className="text-xs text-gray-300 font-semibold">Taom tanlang</p>
                                                    </div>
                                                ) : newOrderCart.map((c, i) => c?.item && (
                                                    <div key={i} className="flex items-center gap-2.5 py-2 border-b border-dashed border-gray-100 last:border-0">
                                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 overflow-hidden ${dark ? "bg-gray-800" : "bg-gray-100"}`}>
                                                            {c.item.image
                                                                ? <img src={c.item.image} alt={c.item.name} className="w-8 h-8 object-cover"/>
                                                                : <span className="text-sky-400 font-black text-xs">{c.item.name.charAt(0)}</span>}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className={`text-[13px] font-bold truncate ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{c.item.name}</p>
                                                            <div className="flex items-center gap-1.5 mt-1">
                                                                <button onClick={() => setNewOrderCart(prev => prev.map(x => x.item.id === c.item.id ? { ...x, qty: Math.max(0, parseFloat((x.qty - (isWeightUnit(x.item.unit) ? 0.1 : 1)).toFixed(3))) } : x).filter(x => x.qty > 0))} className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${dark ? "bg-red-500/10 text-red-400 hover:bg-red-500/20" : "bg-red-50 text-red-500 hover:bg-red-100"}`}>
                                                                    <Minus size={12} strokeWidth={3} />
                                                                </button>
                                                                <span className={`text-[12px] font-black tabular-nums w-6 text-center ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{c.qty}</span>
                                                                <button onClick={() => setNewOrderCart(prev => prev.map(x => x.item.id === c.item.id ? { ...x, qty: parseFloat((x.qty + (isWeightUnit(x.item.unit) ? 0.1 : 1)).toFixed(3)) } : x))} className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${dark ? "bg-sky-500/10 text-sky-400 hover:bg-sky-500/20" : "bg-sky-50 text-sky-600 hover:bg-sky-100"}`}>
                                                                    <Plus size={12} strokeWidth={3} />
                                                                </button>
                                                                <span className={`text-[11px] font-bold ml-1 ${dark ? "text-emerald-500" : "text-emerald-700"}`}>× {fmt(c.item.price)}</span>
                                                            </div>
                                                        </div>
                                                        <p className={`text-[13px] font-black shrink-0 tabular-nums ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{fmt(c.item.price * c.qty)}</p>
                                                    </div>
                                                ))}
                                            </div>
                                            {newOrderCart.length > 0 && (
                                                <div className={`mx-3 mt-2 mb-3 rounded-xl px-3 py-2.5 flex justify-between items-baseline ${th.row(dark)}`}>
                                                    <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">Jami</span>
                                                    <span className={`text-base font-black tabular-nums ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{fmt(newOrderCart.reduce((s, c) => s + c.item.price * c.qty, 0))} <span className="text-xs text-emerald-600/70 font-semibold">so&apos;m</span></span>
                                                </div>
                                            )}
                                        </div>
                                        {/* Action buttons */}
                                        <div className={`shrink-0 border-t px-3 py-3 flex flex-col gap-2 ${th.border(dark)}`}>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button onClick={() => handlePrintClientReceiptHelper(newOrderCart, `Olib ketish${custName ? ' (' + custName + ')' : ''}`)} className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border transition ${dark ? "bg-emerald-900/30 border-emerald-800/50 hover:bg-emerald-800/50" : "bg-emerald-50 border-emerald-200 hover:bg-emerald-100"}`}>
                                                    <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm"><Receipt size={15} className="text-white"/></div>
                                                    <p className={`text-[10px] font-black ${dark ? "text-emerald-400" : "text-emerald-700"}`}>Chek</p>
                                                </button>
                                                <button className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border transition ${dark ? "bg-purple-900/30 border-purple-800/50 hover:bg-purple-800/50" : "bg-purple-50 border-purple-200 hover:bg-purple-100"}`}>
                                                    <div className="w-8 h-8 rounded-xl bg-purple-500 flex items-center justify-center shadow-sm"><Users size={15} className="text-white"/></div>
                                                    <p className={`text-[10px] font-black ${dark ? "text-purple-400" : "text-purple-700"}`}>Tip</p>
                                                </button>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    disabled={newOrderCart.length === 0}
                                                    onClick={async () => {
                                                        if (newOrderCart.length === 0) return;
                                                        await printKitchenReceipt(newOrderCart, `Olib ketish${custName ? ' (' + custName + ')' : ''}`, store.kassirSession?.token || store.deviceSession?.token);
                                                        // Add to local pending list (NO Transaction yet — payment happens separately)
                                                        const _now = new Date();
                                                        const _time = `${String(_now.getHours()).padStart(2,"0")}:${String(_now.getMinutes()).padStart(2,"0")}`;
                                                        setTwOrders(prev => [{
                                                            id: Date.now(), num: prev.length + 1,
                                                            total: Math.round(newOrderCart.reduce((s, c) => s + c.item.price * c.qty, 0)),
                                                            name: custName, phone: custPhone,
                                                            time: _time, status: "pending" as const,
                                                            items: newOrderCart,
                                                        }, ...prev]);
                                                        setNewOrderCart([]); setCustName(""); setCustPhone("");
                                                        setShowTwMenu(false);
                                                    }}
                                                    className="py-4 rounded-2xl font-black text-base text-white flex items-center justify-center gap-2 shadow active:scale-[0.98] transition disabled:opacity-40"
                                                    style={{ background: "linear-gradient(135deg,#f97316,#dc2626)" }}>
                                                    <Check size={18}/> Tasdiqlash
                                                </button>
                                                <button
                                                    disabled={newOrderCart.length === 0}
                                                    onClick={() => setNewOrderPaying(true)}
                                                    className="py-4 rounded-2xl font-black text-base text-white flex items-center justify-center gap-2 shadow-xl shadow-green-200 active:scale-[0.98] transition disabled:opacity-40"
                                                    style={{ background: "linear-gradient(135deg,#22c55e,#15803d)" }}>
                                                    <CreditCard size={18}/> To&apos;lov
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                {/* Pay modal */}
                                {newOrderPaying && (
                                    <PayModal
                                        total={newOrderCart.reduce((s, c) => s + c.item.price * c.qty, 0)}
                                        loading={false}
                                        onClose={() => setNewOrderPaying(false)}
                                        canPayCash={canPayCash}
                                        canPayCard={canPayCard}
                                        canPayDebt={canPayDebt}
                                        onPay={async (method, customerId, payments) => {
                                            // Create Transaction in DB (records the payment)
                                            await saveTwOrders(newOrderCart, custName, custPhone, method, customerId, payments);
                                            setNewOrderCart([]); setCustName(""); setCustPhone("");
                                            setNewOrderPaying(false); setShowTwMenu(false);
                                            // NOTE: No pending list entry was added (user went straight to payment),
                                            // so nothing to remove from twOrders here.
                                        }}
                                    />
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* DELIVERY TAB */}
                {tab === "delivery" && (
                    <div className={`flex-1 overflow-hidden flex flex-col relative ${uiMode === "rkeeper" ? (dark ? "bg-[#0a0f1e]" : "bg-[#f5f0ff]") : th.bg(dark)}`}>

                        {/* ── R-KEEPER DELIVERY HEADER ── */}
                        {uiMode === "rkeeper" ? (
                            <div className="shrink-0 flex items-center justify-between px-5 py-3 text-white shadow-xl" style={{ background: "linear-gradient(135deg,#6b21a8 0%,#7c3aed 60%,#8b5cf6 100%)" }}>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shadow-inner">
                                        <Bike size={20} />
                                    </div>
                                    <div>
                                        <p className="font-black text-xl leading-none tracking-tight">YETKAZIB BERISH</p>
                                        <p className="text-xs text-purple-200 font-bold mt-0.5 uppercase tracking-widest">Delivery · {dlOrders.length} ta zakaz</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="text-right">
                                        <p className="text-[10px] text-purple-200 font-bold uppercase tracking-widest">Yo&apos;lda</p>
                                        <p className="text-2xl font-black leading-none">{dlOrders.filter(o => o.status === "delivering").length}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] text-purple-200 font-bold uppercase tracking-widest">Kutilmoqda</p>
                                        <p className="text-2xl font-black leading-none">{dlOrders.filter(o => o.status === "pending").length}</p>
                                    </div>
                                    <button
                                        onClick={() => { setNewOrderCart([]); setShowDlMenu(true); }}
                                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-sm bg-white text-purple-700 hover:bg-purple-50 active:scale-[0.97] transition-all shadow-lg">
                                        <Plus size={16} /> Yangi zakaz
                                    </button>
                                </div>
                            </div>
                        ) : (
                            /* ── KLASSIK DELIVERY HEADER ── */
                            <div className={`shrink-0 px-5 py-3 border-b flex items-center gap-3 ${th.header(dark)}`}>
                                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0" style={{ background: "linear-gradient(135deg,#a855f7,#7c3aed)" }}>
                                    <Bike size={17} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className={`font-black text-base leading-none ${dark ? "text-slate-100" : "text-gray-900"}`}>Yetkazib berish</p>
                                    <p className="text-[11px] text-gray-400 mt-0.5">{dlOrders.filter(o => o.status === "pending").length} ta kutilmoqda</p>
                                </div>
                                <button
                                    onClick={() => { setNewOrderCart([]); setShowDlMenu(true); }}
                                    className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-white font-black text-sm shadow-lg active:scale-[0.97] transition-all"
                                    style={{ background: "linear-gradient(135deg,#a855f7,#7c3aed)", boxShadow: "0 4px 14px #a855f755" }}>
                                    <Plus size={16} /> Yangi zakaz
                                </button>
                            </div>
                        )}

                        {/* ── ORDERS CONTENT ── */}
                        <div className="flex-1 overflow-y-auto p-4">
                            {/* Faqat pending va delivering (yetkazilmagan) orderlarni ko'rsatamiz */}
                            {dlOrders.filter(o => o.status !== "done").length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full gap-4">
                                    <div className={`w-20 h-20 rounded-3xl flex items-center justify-center ${uiMode === "rkeeper" ? "bg-purple-600/20 border-2 border-purple-500/30" : (dark ? "bg-purple-900/40" : "bg-purple-50")}`}>
                                        <Bike size={40} className={uiMode === "rkeeper" ? "text-purple-400" : "text-purple-200"} />
                                    </div>
                                    <p className={`text-base font-bold ${dark ? "text-slate-400" : "text-slate-500"}`}>Hali zakaz yo&apos;q</p>
                                    <button onClick={() => { setNewOrderCart([]); setShowDlMenu(true); }}
                                        className="flex items-center gap-2 px-5 py-3 rounded-2xl text-white font-black text-sm shadow-lg"
                                        style={{ background: "linear-gradient(135deg,#a855f7,#7c3aed)" }}>
                                        <Plus size={16} /> Yangi zakaz qo&apos;shish
                                    </button>
                                </div>
                            ) : uiMode === "rkeeper" ? (
                                /* ── R-KEEPER DELIVERY CARD GRID ── */
                                <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))" }}>
                                    {dlOrders.filter(o => o.status !== "done").map((o) => {
                                        const isDelivering = o.status === "delivering";
                                        const isPending    = o.status === "pending";
                                        const elapsed = (() => {
                                            const [hh, mm] = (o.time || "00:00").split(":").map(Number);
                                            const orderMs  = new Date().setHours(hh, mm, 0, 0);
                                            return Math.max(0, Math.floor((Date.now() - orderMs) / 60000));
                                        })();
                                        const isLate = elapsed > 45;
                                        return (
                                            <button key={o.id} onClick={() => setSelOrder(o)}
                                                className={`relative flex flex-col justify-between p-4 rounded-2xl border-2 text-left transition-all active:scale-[0.97] shadow-lg min-h-[165px]
                                                    ${isDelivering
                                                        ? (dark ? "bg-gradient-to-br from-purple-900 to-violet-950 border-purple-600/50 shadow-purple-900/20" : "bg-gradient-to-br from-purple-50 to-violet-100 border-purple-300 shadow-purple-100")
                                                        : isLate
                                                            ? (dark ? "bg-gradient-to-br from-rose-900 to-red-950 border-rose-600/50 shadow-rose-900/20" : "bg-gradient-to-br from-rose-50 to-red-100 border-rose-300 shadow-rose-100")
                                                            : (dark ? "bg-gradient-to-br from-amber-900 to-orange-950 border-amber-600/50 shadow-amber-900/20" : "bg-gradient-to-br from-amber-50 to-orange-100 border-amber-300 shadow-amber-100")
                                                    }`}>
                                                {/* Top */}
                                                <div className="flex items-start justify-between w-full">
                                                    <div className="flex items-center gap-2">
                                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm ${isDelivering ? "bg-purple-600" : isLate ? "bg-rose-500" : "bg-amber-500"}`}>
                                                            <Bike size={18} className="text-white" />
                                                        </div>
                                                        <div>
                                                            <p className={`text-xl font-black leading-none ${dark ? "text-white" : "text-slate-800"}`}>#{o.num}</p>
                                                            <p className={`text-[10px] font-bold uppercase tracking-widest mt-0.5 ${isDelivering ? (dark ? "text-purple-400" : "text-purple-600") : isLate ? (dark ? "text-rose-400" : "text-rose-600") : (dark ? "text-amber-400" : "text-amber-600")}`}>
                                                                {isDelivering ? "🚴 YO'LDA" : isLate ? "⚠ KECHIKDI" : "⏳ KUTILMOQDA"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <span className={`text-[11px] font-black px-2 py-1 rounded-lg ${isDelivering ? "bg-purple-600 text-white" : isLate ? "bg-rose-500 text-white" : "bg-amber-500 text-white"}`}>
                                                        {elapsed} min
                                                    </span>
                                                </div>
                                                {/* Middle */}
                                                <div className="my-2 space-y-0.5">
                                                    {o.name && <p className={`text-sm font-bold flex items-center gap-1 ${dark ? "text-slate-200" : "text-slate-700"}`}><User size={11}/> {o.name}</p>}
                                                    {o.phone && <p className={`text-xs flex items-center gap-1 ${dark ? "text-slate-400" : "text-slate-500"}`}><Phone size={10}/> {o.phone}</p>}
                                                    {o.addr && <p className={`text-xs flex items-center gap-1 truncate ${dark ? "text-slate-400" : "text-slate-500"}`}><MapPin size={10}/> {o.addr}</p>}
                                                    {o.courierName && <p className={`text-xs flex items-center gap-1 ${dark ? "text-purple-400" : "text-purple-600"}`}><Bike size={10}/> {o.courierName}</p>}
                                                </div>
                                                {/* Bottom */}
                                                <div className={`flex items-center justify-between pt-2 border-t ${isDelivering ? (dark ? "border-purple-700/40" : "border-purple-200") : isLate ? (dark ? "border-rose-700/40" : "border-rose-200") : (dark ? "border-amber-700/40" : "border-amber-200")}`}>
                                                    <span className={`text-base font-black ${isDelivering ? (dark ? "text-purple-300" : "text-purple-700") : isLate ? (dark ? "text-rose-300" : "text-rose-700") : (dark ? "text-amber-300" : "text-amber-700")}`}>{fmt(o.total)} <span className="text-[10px] font-bold opacity-70">UZS</span></span>
                                                    <span className={`text-[11px] font-bold ${dark ? "text-slate-400" : "text-slate-500"}`}>{o.time}</span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                /* ── KLASSIK DELIVERY CARD GRID ── */
                                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                                    {dlOrders.filter(o => o.status !== "done").map(o => (
                                        <button key={o.id} onClick={() => setSelOrder(o)}
                                            className={`p-3 rounded-2xl border-2 text-left transition-all hover:scale-[1.02] active:scale-[0.98] shadow-sm
                                                ${o.status === "done" ? (dark ? "bg-gray-800 border-emerald-900 shadow-none" : "bg-white border-emerald-200") :
                                                  o.status === "delivering" ? (dark ? "bg-gray-800 border-purple-900 shadow-none" : "bg-white border-purple-200") :
                                                  (dark ? "bg-gray-800 border-amber-900 shadow-none" : "bg-white border-amber-200")}`}>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className={`font-black text-lg ${th.label(dark)}`}>#{o.num}</span>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${o.status === "done" ? (dark ? "bg-emerald-900 text-emerald-300" : "bg-emerald-100 text-emerald-700") :
                                                    o.status === "delivering" ? (dark ? "bg-purple-900 text-purple-300" : "bg-purple-100 text-purple-700") :
                                                    (dark ? "bg-amber-900 text-amber-300" : "bg-amber-100 text-amber-800")}`}>
                                                    {o.status === "done" ? "Yetkazildi" : (o.status === "delivering" ? "Yetkazilmoqda" : "Kutilmoqda")}
                                                </span>
                                            </div>
                                            <p className={`text-xs flex items-center gap-1 mb-0.5 ${th.label(dark)}`}><User size={10}/> {o.name || "Mijoz"}</p>
                                            {o.addr && <p className={`text-xs flex items-center gap-1 mb-0.5 ${th.sub(dark)}`}><MapPin size={10}/> {o.addr}</p>}
                                            {o.courierName && <p className={`text-xs flex items-center gap-1 mb-0.5 ${th.sub(dark)}`}><Bike size={10}/> {o.courierName}</p>}
                                            <p className={`text-xs flex items-center gap-1 mb-2 ${th.sub(dark)}`}><Clock size={10}/> {o.time}</p>
                                            <p className="font-black text-purple-600 text-sm">{fmt(o.total)} <span className="text-[10px] font-semibold text-gray-400">so&apos;m</span></p>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        {/* New order overlay — split layout */}
                        {showDlMenu && (
                            <div className={`absolute inset-0 z-[50] flex flex-col ${th.panel(dark)}`}>
                                {/* Header */}
                                <div className="shrink-0 flex items-center gap-3 px-4 py-3 text-white shadow" style={{ background: "linear-gradient(135deg,#a855f7,#7c3aed)" }}>
                                    <button onClick={() => { setShowDlMenu(false); setCustName(""); setCustPhone(""); setCustAddr(""); setNewOrderCart([]); }} className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center hover:bg-white/30 transition">
                                        <ChevronLeft size={18} />
                                    </button>
                                    <Bike size={18} />
                                    <p className="font-black text-base flex-1">Yangi yetkazib berish zakazi</p>
                                    </div>
                                {/* Body: split */}
                                <div className="flex-1 overflow-hidden flex">
                                    {/* LEFT: food menu */}
                                    <div className={`flex-1 overflow-hidden border-r ${th.border(dark)} ${th.panel(dark)}`}>
                                        <MenuPanel
                                            onConfirm={async (added) => {
                                                setNewOrderCart(prev => {
                                                    const result = prev.map(e => ({ ...e }));
                                                    for (const a of added) {
                                                        const idx = result.findIndex(r => r.item.id === a.item.id);
                                                        if (idx >= 0) result[idx].qty += a.qty;
                                                        else result.push({ ...a });
                                                    }
                                                    return result;
                                                });
                                            }}
                                            onPay={async () => {}}
                                            kassirPrinterIp={store.kassirSession?.printerIp || store.deviceSession?.printerIp || ""}
                                            autoPrintReceipt={store.kassirSession?.autoPrintReceipt !== false && store.deviceSession?.autoPrintReceipt !== false}
                                            instantAdd
                                        />
                                    </div>
                                    {/* RIGHT: receipt + actions */}
                                    <div className={`w-[450px] shrink-0 flex flex-col border-l ${th.border(dark)} ${th.panel(dark)}`}>
                                        <div className="flex-1 overflow-y-auto">
                                            <div className="px-3 pt-3">
                                                <p className={`text-[9px] font-black uppercase tracking-widest text-center mb-2 ${th.sub(dark)}`}>· · · BUYURTMA TARKIBI · · ·</p>
                                                {newOrderCart.length === 0 ? (
                                                    <div className="flex flex-col items-center justify-center py-12 gap-2">
                                                        <Bike size={32} className="text-gray-200" />
                                                        <p className="text-xs text-gray-300 font-semibold">Taom tanlang</p>
                                                    </div>
                                                ) : newOrderCart.map((c, i) => c?.item && (
                                                    <div key={i} className="flex items-center gap-2.5 py-2 border-b border-dashed border-gray-100 last:border-0">
                                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 overflow-hidden ${dark ? "bg-gray-800" : "bg-gray-100"}`}>
                                                            {c.item.image
                                                                ? <img src={c.item.image} alt={c.item.name} className="w-8 h-8 object-cover"/>
                                                                : <span className="text-purple-400 font-black text-xs">{c.item.name.charAt(0)}</span>}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className={`text-[13px] font-bold truncate ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{c.item.name}</p>
                                                            <div className="flex items-center gap-1.5 mt-1">
                                                                <button onClick={() => setNewOrderCart(prev => prev.map(x => x.item.id === c.item.id ? { ...x, qty: Math.max(0, parseFloat((x.qty - (isWeightUnit(x.item.unit) ? 0.1 : 1)).toFixed(3))) } : x).filter(x => x.qty > 0))} className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${dark ? "bg-red-500/10 text-red-400 hover:bg-red-500/20" : "bg-red-50 text-red-500 hover:bg-red-100"}`}>
                                                                    <Minus size={12} strokeWidth={3} />
                                                                </button>
                                                                <span className={`text-[12px] font-black tabular-nums w-6 text-center ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{c.qty}</span>
                                                                <button onClick={() => setNewOrderCart(prev => prev.map(x => x.item.id === c.item.id ? { ...x, qty: parseFloat((x.qty + (isWeightUnit(x.item.unit) ? 0.1 : 1)).toFixed(3)) } : x))} className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${dark ? "bg-sky-500/10 text-sky-400 hover:bg-sky-500/20" : "bg-sky-50 text-sky-600 hover:bg-sky-100"}`}>
                                                                    <Plus size={12} strokeWidth={3} />
                                                                </button>
                                                                <span className={`text-[11px] font-bold ml-1 ${dark ? "text-emerald-500" : "text-emerald-700"}`}>× {fmt(c.item.price)}</span>
                                                            </div>
                                                        </div>
                                                        <p className={`text-[13px] font-black shrink-0 tabular-nums ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{fmt(c.item.price * c.qty)}</p>
                                                    </div>
                                                ))}
                                            </div>
                                            {newOrderCart.length > 0 && (
                                                <div className={`mx-3 mt-2 mb-3 rounded-xl px-3 py-2.5 flex justify-between items-baseline ${th.row(dark)}`}>
                                                    <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">Jami</span>
                                                    <span className={`text-base font-black tabular-nums ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{fmt(newOrderCart.reduce((s, c) => s + c.item.price * c.qty, 0))} <span className="text-xs text-emerald-600/70 font-semibold">so&apos;m</span></span>
                                                </div>
                                            )}
                                        </div>
                                        {/* Action buttons */}
                                        <div className={`shrink-0 border-t px-3 py-3 flex flex-col gap-2 ${th.border(dark)}`}>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button onClick={() => handlePrintClientReceiptHelper(newOrderCart, `Yetkazib berish${custName ? ' (' + custName + ')' : ''}`)} className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border transition ${dark ? "bg-emerald-900/30 border-emerald-800/50 hover:bg-emerald-800/50" : "bg-emerald-50 border-emerald-200 hover:bg-emerald-100"}`}>
                                                    <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm"><Receipt size={15} className="text-white"/></div>
                                                    <p className={`text-[10px] font-black ${dark ? "text-emerald-400" : "text-emerald-700"}`}>Chek</p>
                                                </button>
                                                <button className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border transition ${dark ? "bg-purple-900/30 border-purple-800/50 hover:bg-purple-800/50" : "bg-purple-50 border-purple-200 hover:bg-purple-100"}`}>
                                                    <div className="w-8 h-8 rounded-xl bg-purple-500 flex items-center justify-center shadow-sm"><Users size={15} className="text-white"/></div>
                                                    <p className={`text-[10px] font-black ${dark ? "text-purple-400" : "text-purple-700"}`}>Tip</p>
                                                </button>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    disabled={newOrderCart.length === 0}
                                                     onClick={() => setShowDlClientModal(true)}
                                                    className="py-4 rounded-2xl font-black text-base text-white flex items-center justify-center gap-2 shadow active:scale-[0.98] transition disabled:opacity-40"
                                                    style={{ background: "linear-gradient(135deg,#f97316,#dc2626)" }}>
                                                    <Check size={18}/> Tasdiqlash
                                                </button>
                                                {hasPaymentPerm && (
                                                    <button
                                                        disabled={newOrderCart.length === 0}
                                                        onClick={() => setNewOrderPaying(true)}
                                                        className="py-4 rounded-2xl font-black text-base text-white flex items-center justify-center gap-2 shadow-xl shadow-green-200 active:scale-[0.98] transition disabled:opacity-40"
                                                        style={{ background: "linear-gradient(135deg,#22c55e,#15803d)" }}>
                                                        <CreditCard size={18}/> To&apos;lov
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                {/* Pay modal */}
                                {newOrderPaying && (
                                    <PayModal
                                        total={newOrderCart.reduce((s, c) => s + c.item.price * c.qty, 0)}
                                        loading={false}
                                        onClose={() => setNewOrderPaying(false)}
                                        canPayCash={canPayCash}
                                        canPayCard={canPayCard}
                                        canPayDebt={canPayDebt}
                                        onPay={async (method, customerId, payments) => {
                                            const total = Math.round(newOrderCart.reduce((s, c) => s + c.item.price * c.qty, 0));
                                            await saveDlOrders(newOrderCart, custName, custPhone, custAddr, method, customerId, payments);
                                            setNewOrderCart([]); setCustName(""); setCustPhone(""); setCustAddr("");
                                            setNewOrderPaying(false); setShowDlMenu(false);
                                        }}
                                    />
                                )}
                                {/* 📋 Mijoz ma'lumotlari modal */}
                                {showDlClientModal && (
                                    <div className="absolute inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm">
                                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
                                            <div className="px-6 py-5 text-white" style={{ background: "linear-gradient(135deg,#a855f7,#7c3aed)" }}>
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <Bike size={20} />
                                                        <h3 className="font-black text-lg">Mijoz ma&apos;lumotlari</h3>
                                                    </div>
                                                    <button onClick={() => setShowDlClientModal(false)} className="w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition"><X size={16} /></button>
                                                </div>
                                                <p className="text-white/70 text-xs mt-1">Zakazni tasdiqlash uchun quyidagilarni to&apos;ldiring</p>
                                            </div>
                                            <div className="px-6 py-5 space-y-4">
                                                <div>
                                                    <label className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1.5"><User size={12} className="text-purple-500" /> Mijoz ismi</label>
                                                    <input type="text" placeholder="Akbar Karimov..." value={custName} onChange={e => setCustName(e.target.value)}
                                                        className="w-full px-4 py-3 border-2 border-slate-200 rounded-2xl text-sm font-semibold outline-none focus:border-purple-500 transition placeholder:text-slate-300" />
                                                </div>
                                                <div>
                                                    <label className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1.5"><Phone size={12} className="text-purple-500" /> Telefon raqami *</label>
                                                    <PhoneInput value={custPhone} onChange={val => setCustPhone(val)}
                                                        className="w-full border-2 border-slate-200 rounded-2xl text-sm font-semibold focus-within:border-purple-500 transition" />
                                                </div>
                                                <div>
                                                    <label className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1.5"><MapPin size={12} className="text-purple-500" /> Yetkazish manzili *</label>
                                                    <input type="text" placeholder="Shahar, ko'cha, uy raqami..." value={custAddr} onChange={e => setCustAddr(e.target.value)}
                                                        className="w-full px-4 py-3 border-2 border-slate-200 rounded-2xl text-sm font-semibold outline-none focus:border-purple-500 transition placeholder:text-slate-300" />
                                                </div>
                                                <div className="bg-purple-50 rounded-2xl px-4 py-3 flex items-center justify-between">
                                                    <span className="text-xs font-bold text-purple-600">{newOrderCart.length} ta taom</span>
                                                    <span className="text-base font-black text-purple-700">{fmt(newOrderCart.reduce((s,c) => s+c.item.price*c.qty,0))} so&apos;m</span>
                                                </div>
                                            </div>
                                            <div className="px-6 pb-6 grid grid-cols-2 gap-3">
                                                <button onClick={() => setShowDlClientModal(false)}
                                                    className="py-3.5 rounded-2xl font-black text-sm border-2 border-slate-200 text-slate-500 hover:bg-slate-50 transition">Bekor</button>
                                                <button
                                                    disabled={!custPhone || !custAddr}
                                                    onClick={async () => {
                                                        if (!custPhone || !custAddr) return;
                                                        await printKitchenReceipt(newOrderCart, `Yetkazish${custName ? ' (' + custName + ')' : ''}`, store.kassirSession?.token || store.deviceSession?.token);
                                                        const total = Math.round(newOrderCart.reduce((s,c) => s+c.item.price*c.qty, 0));
                                                        await fetch("/api/eviko/pay", { method: "POST", headers: { "Content-Type": "application/json", ...(store.kassirSession?.token || store.deviceSession?.token ? { "Authorization": `Bearer ${store.kassirSession?.token || store.deviceSession?.token}` } : {}) }, body: JSON.stringify({ tableId: null, items: newOrderCart.filter((c: any) => c?.item).map((c: any) => ({ menuItemId: c.item.id, name: c.item.name, qty: c.qty, price: c.item.price })), paymentMethod: "pending", total, orderType: "delivery", customerName: custName, customerPhone: custPhone, deliveryAddress: custAddr }) });
                                                        await saveDlOrders(newOrderCart, custName, custPhone, custAddr, "pending");
                                                        setNewOrderCart([]); setCustName(""); setCustPhone(""); setCustAddr("");
                                                        setShowDlClientModal(false); setShowDlMenu(false);
                                                    }}
                                                    className="py-3.5 rounded-2xl font-black text-sm text-white disabled:opacity-40 transition active:scale-[0.97]"
                                                    style={{ background: "linear-gradient(135deg,#a855f7,#7c3aed)" }}>
                                                    <Check size={16} className="inline mr-1" />Tasdiqlash
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* ── ORDER DETAIL MODAL — split: left=menu, right=receipt ── */}
                {selOrder && (
                    <div className={`absolute inset-0 z-[60] flex flex-col ${th.panel(dark)}`}>
                        {/* Header */}
                        <div className={`flex items-center gap-3 px-4 py-3 text-white shrink-0 shadow ${selOrder.addr ? "bg-purple-500" : "bg-blue-500"}`}>
                            <button onClick={() => setSelOrder(null)} className="w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0">
                                <ChevronLeft size={18}/>
                            </button>
                            {selOrder.addr ? <Bike size={18}/> : <Package size={18}/>}
                            <div className="flex-1 min-w-0">
                                <p className="font-black text-base leading-none">{selOrder.addr ? "Yetkazib berish" : "Olib ketish"} — #{selOrder.num}</p>
                                <p className="text-xs text-white/70">{selOrder.name || "Mijoz"} • {selOrder.time}</p>
                            </div>
                        </div>

                        {/* Body: left=menu, right=receipt */}
                        <div className="flex-1 overflow-hidden flex">
                            {/* LEFT: MenuPanel to add items */}
                            <div className="flex-1 overflow-hidden border-r border-gray-100">
                                <MenuPanel
                                    onConfirm={async (newCart) => {
                                        const addedTotal = Math.round(newCart.reduce((s, c) => s + c.item.price * c.qty, 0));
                                        const mergeItems = (existing: CartItem[], added: CartItem[]) => {
                                            const result = existing.map(e => ({ ...e }));
                                            for (const a of added) {
                                                const idx = result.findIndex(r => r.item.id === a.item.id);
                                                if (idx >= 0) result[idx].qty += a.qty;
                                                else result.push(a);
                                            }
                                            return result;
                                        };
                                        const isTw = twOrders.some(o => o.id === selOrder.id);
                                        if (isTw) setTwOrders((prev: any[]) => prev.map((x: any) => x.id === selOrder.id
                                            ? { ...x, items: mergeItems(x.items, newCart), total: x.total + addedTotal }
                                            : x));
                                        else setDlOrders((prev: any[]) => prev.map((x: any) => x.id === selOrder.id
                                            ? { ...x, items: mergeItems(x.items, newCart), total: x.total + addedTotal }
                                            : x));
                                        setSelOrder((prev: any) => prev ? { ...prev, items: mergeItems(prev.items, newCart), total: prev.total + addedTotal } : prev);
                                    }}
                                    onPay={async () => {}}
                                    kassirPrinterIp={store.kassirSession?.printerIp || ""}
                                    autoPrintReceipt={store.kassirSession?.autoPrintReceipt !== false && store.deviceSession?.autoPrintReceipt !== false}
                                    instantAdd
                                />
                            </div>

                            {/* RIGHT: Receipt + action buttons */}
                            <div className={`w-[450px] shrink-0 flex flex-col border-l ${th.border(dark)} ${th.panel(dark)}`}>
                                {/* Items list */}
                                <div className="flex-1 overflow-y-auto">
                                    <div className="px-3 pt-3">
                                        <p className={`text-[9px] font-black uppercase tracking-widest text-center mb-2 ${th.sub(dark)}`}>· · · BUYURTMA TARKIBI · · ·</p>
                                        {selOrder.items.map((c: any, i: number) => c?.item && (
                                            <div key={i} className="flex items-center gap-2.5 py-2 border-b border-dashed border-gray-100 last:border-0">
                                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 overflow-hidden ${dark ? "bg-gray-800" : "bg-gray-100"}`}>
                                                    {c.item.image
                                                        ? <img src={c.item.image} alt={c.item.name} className="w-8 h-8 object-cover"/>
                                                        : <span className="text-sky-400 font-black text-xs">{c.item.name.charAt(0)}</span>}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-[13px] font-bold truncate ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{c.item.name}</p>
                                                    <div className="flex items-center gap-1.5 mt-1">
                                                        <button onClick={() => {
                                                            const doAction = () => {
                                                                const updateSel = (prev: any) => {
                                                                    const n = prev.items.map((x: any) => x.item.id === c.item.id ? { ...x, qty: Math.max(0, parseFloat((x.qty - (isWeightUnit(x.item.unit) ? 0.1 : 1)).toFixed(3))) } : x).filter((x: any) => x.qty > 0);
                                                                    return { ...prev, items: n, total: n.reduce((s:number, x:any) => s + x.item.price * x.qty, 0) };
                                                                };
                                                                setSelOrder(updateSel);
                                                                const isTw = twOrders.some(o => o.id === selOrder.id);
                                                                if (isTw) setTwOrders(p => p.map(x => x.id === selOrder.id ? updateSel(x) : x));
                                                                else setDlOrders(p => p.map(x => x.id === selOrder.id ? updateSel(x) : x));
                                                                
                                                                // Async DB save for persisting deleted/updated items in existing orders
                                                                const token = (store.kassirSession as any)?.token || (store.deviceSession as any)?.token;
                                                                const hdrs: Record<string, string> = { "Content-Type": "application/json" };
                                                                if (token) hdrs["Authorization"] = `Bearer ${token}`;
                                                                setSelOrder((updatedData: any) => {
                                                                    if (!isTw) {
                                                                        fetch("/api/eviko/yetkazish", { method: "PUT", headers: hdrs, body: JSON.stringify({ id: String(selOrder.id), items: updatedData.items }) }).catch(()=>null);
                                                                    }
                                                                    return updatedData;
                                                                });
                                                            };
                                                            requireCancelCode(doAction);
                                                        }} className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${dark ? "bg-red-500/10 text-red-400 hover:bg-red-500/20" : "bg-red-50 text-red-500 hover:bg-red-100"}`}>
                                                            <Minus size={12} strokeWidth={3} />
                                                        </button>
                                                        <span className={`text-[12px] font-black tabular-nums w-6 text-center ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{c.qty}</span>
                                                        <button onClick={() => {
                                                            const updateSel = (prev: any) => {
                                                                const n = prev.items.map((x: any) => x.item.id === c.item.id ? { ...x, qty: parseFloat((x.qty + (isWeightUnit(x.item.unit) ? 0.1 : 1)).toFixed(3)) } : x);
                                                                return { ...prev, items: n, total: n.reduce((s:number, x:any) => s + x.item.price * x.qty, 0) };
                                                            };
                                                            setSelOrder(updateSel);
                                                            const isTw = twOrders.some(o => o.id === selOrder.id);
                                                            if (isTw) setTwOrders(p => p.map(x => x.id === selOrder.id ? updateSel(x) : x));
                                                            else setDlOrders(p => p.map(x => x.id === selOrder.id ? updateSel(x) : x));
                                                            
                                                            // Async DB save
                                                            const token = (store.kassirSession as any)?.token || (store.deviceSession as any)?.token;
                                                            const hdrs: Record<string, string> = { "Content-Type": "application/json" };
                                                            if (token) hdrs["Authorization"] = `Bearer ${token}`;
                                                            setSelOrder((updatedData: any) => {
                                                                if (!isTw) {
                                                                    fetch("/api/eviko/yetkazish", { method: "PUT", headers: hdrs, body: JSON.stringify({ id: String(selOrder.id), items: updatedData.items }) }).catch(()=>null);
                                                                }
                                                                return updatedData;
                                                            });
                                                        }} className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${dark ? "bg-sky-500/10 text-sky-400 hover:bg-sky-500/20" : "bg-sky-50 text-sky-600 hover:bg-sky-100"}`}>
                                                            <Plus size={12} strokeWidth={3} />
                                                        </button>
                                                        <span className={`text-[11px] font-bold ml-1 ${dark ? "text-emerald-500" : "text-emerald-700"}`}>× {fmt(c.item.price)}</span>
                                                    </div>
                                                </div>
                                                <p className={`text-[13px] font-black shrink-0 tabular-nums ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{fmt(c.item.price * c.qty)}</p>
                                            </div>
                                        ))}
                                    </div>
                                    {/* Total */}
                                    <div className={`mx-3 mt-2 mb-3 rounded-xl px-3 py-2.5 flex justify-between items-baseline ${th.row(dark)}`}>
                                        <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">Jami</span>
                                        <span className={`text-base font-black tabular-nums ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{fmt(selOrder.total)} <span className="text-xs text-emerald-600/70 font-semibold">so&apos;m</span></span>
                                    </div>
                                </div>

                                {/* Action buttons */}
                                <div className={`shrink-0 border-t px-3 py-3 flex flex-col gap-2 ${th.border(dark)}`}>
                                    {!twOrders.some((o: any) => o.id === selOrder.id) && (
                                        <div className={`p-3 rounded-xl border ${dark ? "bg-gray-800 border-gray-700" : "bg-gray-50 border-gray-200"}`}>
                                            <label className={`block text-[11px] font-black uppercase tracking-wider mb-1.5 ${th.sub(dark)}`}>Kuryer tayinlash</label>
                                            <select 
                                                value={selOrder.courierId || ""}
                                                onChange={(e) => {
                                                    const cId = e.target.value;
                                                    const courier = couriers.find((c: any) => String(c.id) === cId);
                                                    const cName = courier ? courier.name : undefined;
                                                    
                                                    const updateSel = (prev: any) => ({ ...prev, courierId: cId || undefined, courierName: cName, status: cId ? "delivering" : "pending" });
                                                    setSelOrder(updateSel);
                                                    setDlOrders((p: any) => p.map((x: any) => x.id === selOrder.id ? updateSel(x) : x));

                                                    const token = (store.kassirSession as any)?.token || (store.deviceSession as any)?.token;
                                                    const hdrs: Record<string, string> = { "Content-Type": "application/json" };
                                                    if (token) hdrs["Authorization"] = `Bearer ${token}`;
                                                    fetch("/api/eviko/yetkazish", { 
                                                        method: "PATCH", 
                                                        headers: hdrs, 
                                                        body: JSON.stringify({ id: String(selOrder.id), courierId: cId || null, courierName: cName || null, status: cId ? "delivering" : "pending" })
                                                    }).catch(()=>null);
                                                }}
                                                className={`w-full text-sm font-bold p-2.5 rounded-xl border outline-none transition cursor-pointer appearance-none ${dark ? "bg-gray-900 border-gray-700 text-gray-200 focus:border-purple-500" : "bg-white border-gray-300 focus:border-purple-500"}`}
                                            >
                                                <option value="">-- Kuryer tanlanmagan --</option>
                                                {couriers.map((c: any) => (
                                                    <option key={c.id} value={c.id}>{c.name} {c.role === "Courier" ? "(Kuryer)" : ""}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                    <div className="grid grid-cols-2 gap-2">
                                        <button onClick={() => handlePrintClientReceiptHelper(selOrder.items, `Yandex (${selOrder.name || 'Mijoz'})`)} className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border transition ${dark ? "bg-emerald-900/30 border-emerald-800/50 hover:bg-emerald-800/50" : "bg-emerald-50 border-emerald-200 hover:bg-emerald-100"}`}>
                                            <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center shadow-sm"><Receipt size={15} className="text-white"/></div>
                                            <p className={`text-[10px] font-black ${dark ? "text-emerald-400" : "text-emerald-700"}`}>Chek</p>
                                        </button>
                                        <button className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border transition ${dark ? "bg-purple-900/30 border-purple-800/50 hover:bg-purple-800/50" : "bg-purple-50 border-purple-200 hover:bg-purple-100"}`}>
                                            <div className="w-8 h-8 rounded-xl bg-purple-500 flex items-center justify-center shadow-sm"><Users size={15} className="text-white"/></div>
                                            <p className={`text-[10px] font-black ${dark ? "text-purple-400" : "text-purple-700"}`}>Tip</p>
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            onClick={() => setSelOrder(null)}
                                            className="py-4 rounded-2xl font-black text-base text-white flex items-center justify-center gap-2 shadow active:scale-[0.98] transition"
                                            style={{ background: "linear-gradient(135deg,#f97316,#dc2626)" }}>
                                            <Check size={18}/> Tasdiqlash
                                        </button>
                                        {hasPaymentPerm && (
                                            <button
                                                onClick={() => setPayingOrder(true)}
                                                className="py-4 rounded-2xl font-black text-base text-white flex items-center justify-center gap-2 shadow-xl shadow-green-200 active:scale-[0.98] transition"
                                                style={{ background: "linear-gradient(135deg,#22c55e,#15803d)" }}>
                                                <CreditCard size={18}/> To&apos;lov
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Pay modal */}
                        {payingOrder && selOrder && (
                            <PayModal
                                total={selOrder.total}
                                loading={false}
                                onClose={() => setPayingOrder(false)}
                                canPayCash={canPayCash}
                                canPayCard={canPayCard}
                                canPayDebt={canPayDebt}
                                onPay={async (method, customerId, payments) => {
                                    const isTw = twOrders.some(o => o.id === selOrder.id);
                                    const token = store.kassirSession?.token || store.deviceSession?.token;
                                    const hdrs: Record<string, string> = { "Content-Type": "application/json" };
                                    if (token) hdrs["Authorization"] = `Bearer ${token}`;
                                    try {
                                        if (isTw) {
                                            // Takeaway pending order: create Transaction via takeaway API
                                            await saveTwOrders(selOrder.items, selOrder.name, selOrder.phone, method, customerId, payments);
                                        } else {
                                            // Delivery order: pay via pay API + update delivery status
                                            let paidOnline = false;
                                            if (isOnline) {
                                                try {
                                                    const payRes = await fetch("/api/eviko/pay", {
                                                        method: "POST", headers: hdrs,
                                                        body: JSON.stringify({
                                                            tableId: null,
                                                            items: selOrder.items.filter((c: any) => c?.item).map((c: any) => ({ menuItemId: c.item.id, name: c.item.name, qty: c.qty, price: c.item.price })),
                                                            paymentMethod: method,
                                                            payments,
                                                            customerId,
                                                            total: Math.round(selOrder.total),
                                                            orderType: "delivery",
                                                            customerName: selOrder.name,
                                                            customerPhone: selOrder.phone,
                                                            deliveryAddress: selOrder.addr,
                                                        }),
                                                    });
                                                    if (payRes.ok) {
                                                        paidOnline = true;
                                                        fetch("/api/eviko/yetkazish", {
                                                            method: "PATCH", headers: hdrs,
                                                            body: JSON.stringify({ id: String(selOrder.id), status: "delivered", isPaid: true }),
                                                        }).catch(() => {});
                                                    } else if (payRes.status !== 502 && payRes.status !== 503 && payRes.status !== 504) {
                                                        const e = await payRes.json().catch(() => ({}));
                                                        alert(e.error || "To'lov amalga oshmadi");
                                                        return;
                                                    }
                                                } catch (e) {
                                                    console.warn("[Delivery pay] Tarmoq xatosi, offline saqlanmoqda...", e);
                                                }
                                            }

                                            if (!paidOnline) {
                                                try {
                                                    await addOfflineOrder({
                                                        tableName: `Dostavka: ${selOrder.name || "Mijoz"} (${selOrder.addr || ""})`,
                                                        waiterName: store.kassirSession?.name || "Kassir",
                                                        items: selOrder.items.filter((c: any) => c?.item).map((c: any) => ({
                                                            id: c.item.id,
                                                            name: c.item.name,
                                                            qty: c.qty,
                                                            price: c.item.price,
                                                            printerIp: (c.item as any)?.printerIp,
                                                        })),
                                                        paymentMethod: method,
                                                        payments,
                                                        total: Math.round(selOrder.total),
                                                        customerId: customerId || null,
                                                    });
                                                    setPendingOfflineCount(prev => prev + 1);
                                                    setIsOnline(false);
                                                } catch (err) {
                                                    console.error("[Delivery offline save err]", err);
                                                }
                                            }
                                        }
                                    } catch (e) {
                                        console.warn("[payingOrder err]", e);
                                    }
                                    // Remove from local state immediately
                                    if (isTw) setTwOrders((prev: any[]) => prev.filter((x: any) => x.id !== selOrder.id));
                                    else setDlOrders((prev: any[]) => prev.filter((x: any) => x.id !== selOrder.id));
                                    setPayingOrder(false);
                                    setSelOrder(null);
                                }}
                            />
                        )}
                    </div>
                )}


                {/* RESERVATION TAB — removed */}

            </div>

            {/* ── STATUS BAR ──────────────────────────────────────────────── */}
            {/* --- ROLE REPORTS MODALS --- */}
            {showOtchotModal && (
                <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex py-10 justify-center overflow-y-auto">
                    <div className={`w-[800px] max-w-[95vw] h-max min-h-[50vh] rounded-2xl shadow-2xl p-6 border ${dark ? "bg-slate-900 text-slate-100 border-slate-700" : "bg-white text-slate-800 border-transparent"}`}>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-black">📊 Kassir: Kunlik Otchot</h2>
                            {/* Close & Print buttons */}
                            <div className="flex gap-2">
                                <button onClick={handlePrintOtchot} className="px-4 py-2 rounded-full font-bold text-sm bg-sky-500 text-white hover:bg-sky-600 flex items-center gap-2 transition-all shadow-lg active:scale-95">
                                    🖨️ Chek chiqarish
                                </button>
                                <button onClick={() => setShowOtchotModal(false)} className={`p-2 rounded-full transition-colors ${dark ? "bg-slate-800 hover:bg-slate-700 text-slate-400" : "bg-gray-100 hover:bg-gray-200"}`}>
                                    <X size={20} />
                                </button>
                            </div>
                        </div>
                        {reportLoading ? (
                            <div className="flex justify-center py-10"><RefreshCw className="animate-spin text-sky-500" size={30} /></div>
                        ) : (
                            <div className="space-y-6">
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/30">
                                        <div className="text-xs font-bold text-sky-600 dark:text-sky-400">JAMI TUSHUM</div>
                                        <div className="text-2xl font-black text-sky-700 dark:text-sky-300">{fmt(reportData.reduce((s:any, t:any) => s + (t.totalAmount||0), 0))}</div>
                                    </div>
                                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                                        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">NAQD</div>
                                        <div className="text-xl font-black text-emerald-700 dark:text-emerald-300">{fmt(reportData.filter((t:any) => t.paymentMethod==="Naqd pul").reduce((s:any, t:any) => s + (t.totalAmount||0), 0))}</div>
                                    </div>
                                    <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30">
                                        <div className="text-xs font-bold text-purple-600 dark:text-purple-400">PLASTIK</div>
                                        <div className="text-xl font-black text-purple-700 dark:text-purple-300">{fmt(reportData.filter((t:any) => t.paymentMethod==="Plastik karta").reduce((s:any, t:any) => s + (t.totalAmount||0), 0))}</div>
                                    </div>
                                </div>
                                <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                                    <table className="w-full text-left text-sm">
                                        <thead className={`sticky top-0 ${dark ? "bg-slate-800" : "bg-gray-50"}`}>
                                            <tr>
                                                <th className="py-2 px-3">Vaqti</th>
                                                <th className="py-2 px-3">Ofitsiant</th>
                                                <th className="py-2 px-3">Stol</th>
                                                <th className="py-2 px-3">Summa</th>
                                                <th className="py-2 px-3">Tolov turi</th>
                                                <th className="py-2 px-3 text-center">Harakatlar</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {reportData.map((t: any) => (
                                                <tr key={t.id} className={`border-b ${dark ? "border-slate-800" : "border-gray-100"}`}>
                                                    <td className="py-2 px-3">{new Date(t.createdAt).toLocaleTimeString("uz-UZ", {hour:'2-digit', minute:'2-digit'})}</td>
                                                    <td className="py-2 px-3">{t.waiter || "-"}</td>
                                                    <td className="py-2 px-3">{t.tableLabel || "Olib ketish"}</td>
                                                    <td className="py-2 px-3 font-bold">{fmt(t.totalAmount)}</td>
                                                    <td className="py-2 px-3">
                                                        <span className={`px-2 py-0.5 rounded text-xs ${t.paymentMethod === "Naqd pul" ? "bg-emerald-500/20 text-emerald-600" : "bg-purple-500/20 text-purple-600"}`}>{t.paymentMethod}</span>
                                                    </td>
                                                    <td className="py-2 px-3 text-center">
                                                        <button 
                                                            onClick={() => {
                                                                const printItems = t.items && t.items.length > 0 ? t.items.map((i: any) => ({
                                                                    item: { id: i.menuItemId || i.id, name: i.name, price: Number(i.price) },
                                                                    qty: Number(i.qty)
                                                                })) : [];
                                                                if (printItems.length === 0) {
                                                                    alert("Bu tranzaksiyada taomlar ro'yxati saqlanmagan");
                                                                    return;
                                                                }
                                                                handlePrintClientReceiptHelper(printItems, t.tableLabel || "Olib ketish", t.receiptNumber);
                                                            }}
                                                            title="Qayta chop etish"
                                                            className={`p-1.5 rounded-lg transition-colors ${dark ? "bg-slate-800 text-sky-400 hover:bg-slate-700" : "bg-sky-50 text-sky-600 hover:bg-sky-100"}`}>
                                                            <Receipt size={16} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                            {reportData.length === 0 && <tr><td colSpan={5} className={`text-center py-4 ${dark ? "text-slate-500" : "text-gray-400"}`}>Bugun hech qanday tranzaksiya yo'q</td></tr>}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {showZakazModal && (
                <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex py-10 justify-center overflow-y-auto">
                    <div className={`w-[800px] max-w-[95vw] h-max min-h-[50vh] rounded-2xl shadow-2xl p-6 border ${dark ? "bg-slate-900 text-slate-100 border-slate-700" : "bg-white text-slate-800 border-transparent"}`}>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-black flex items-center gap-2">🛍️ Mening Zakazlarim <span className="text-sm font-normal text-slate-500">({waiterName})</span></h2>
                            <button onClick={() => setShowZakazModal(false)} className={`p-2 rounded-full transition-colors ${dark ? "bg-slate-800 hover:bg-slate-700 text-slate-400" : "bg-gray-100 hover:bg-gray-200"}`}><X size={20} /></button>
                        </div>
                        {reportLoading ? (
                            <div className="flex justify-center py-10"><RefreshCw className="animate-spin text-sky-500" size={30} /></div>
                        ) : waiterStats ? (
                            <div className="space-y-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/30">
                                        <div className="text-xs font-bold text-orange-600 dark:text-orange-400">BUGUNGI SAVDO</div>
                                        <div className="text-3xl font-black text-orange-700 dark:text-orange-300">
                                            {fmt(waiterStats.today.total)} UZS
                                        </div>
                                        <div className="text-sm font-bold text-orange-600 dark:text-orange-400 mt-2">
                                            {waiterStats.today.count} ta zakaz
                                        </div>
                                    </div>
                                    <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/30">
                                        <div className="text-xs font-bold text-sky-600 dark:text-sky-400">XIZMAT HAQQI DOLYASI ({(store.kassirSession as any)?.serviceFeePct ?? 0}%)</div>
                                        <div className="text-3xl font-black text-sky-700 dark:text-sky-300">
                                            {fmt(waiterStats.today.total - (waiterStats.today.total / (1 + (((store.kassirSession as any)?.serviceFeePct ?? 0) / 100))))} UZS
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 mt-2">
                                            <div className="bg-sky-500/20 rounded p-1 text-center text-xs font-bold text-sky-700 dark:text-sky-300">
                                                Hafta: {fmt(waiterStats.week.total)}
                                            </div>
                                            <div className="bg-sky-500/20 rounded p-1 text-center text-xs font-bold text-sky-700 dark:text-sky-300">
                                                Oy: {fmt(waiterStats.month.total)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="max-h-[400px] overflow-y-auto custom-scrollbar bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                                    {waiterStats.recentOrders.length > 0 ? waiterStats.recentOrders.map((o: any) => (
                                        <div key={o.id} className="border-b border-slate-200 dark:border-slate-700 last:border-0">
                                            <div 
                                                className="px-4 py-3 flex justify-between items-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                                onClick={() => setExpandedOrder(expandedOrder === o.id ? null : o.id)}
                                            >
                                                <div className="flex flex-col">
                                                    <p className="text-[14px] font-bold text-slate-800 dark:text-slate-200">{o.method}</p>
                                                    <p className="text-[11px] font-medium text-slate-500">{o.time}</p>
                                                </div>
                                                <p className="text-[15px] font-black text-emerald-600 dark:text-emerald-400">{fmt(o.amount)} UZS</p>
                                            </div>
                                            {expandedOrder === o.id && o.items && o.items.length > 0 && (
                                                <div className="px-4 pb-3 pt-1 bg-slate-100/50 dark:bg-slate-900/30">
                                                    {o.items.map((i: any, idx: number) => (
                                                        <div key={idx} className="flex justify-between items-center py-1">
                                                            <p className="text-xs text-slate-600 dark:text-slate-400 truncate mr-2 flex-1">{i.name}</p>
                                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 shrink-0">{i.qty} x {fmt(i.price)}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )) : (
                                        <div className="text-center py-8 text-slate-500 dark:text-slate-400 font-medium">Hali buyurtmalar yo'q</div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            // Fallback: reportData (transactions) when my-stats is unavailable
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/30">
                                        <div className="text-xs font-bold text-orange-600 dark:text-orange-400">BUGUNGI SAVDO</div>
                                        <div className="text-3xl font-black text-orange-700 dark:text-orange-300">
                                            {fmt(reportData.filter((t:any) => t.waiter === waiterName).reduce((s:any, t:any) => s + (t.totalAmount||0), 0))} UZS
                                        </div>
                                        <div className="text-sm text-orange-500 mt-1">
                                            {reportData.filter((t:any) => t.waiter === waiterName).length} ta tranzaksiya
                                        </div>
                                    </div>
                                    <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/30">
                                        <div className="text-xs font-bold text-sky-600 dark:text-sky-400">XIZMAT HAQQI ({(store.kassirSession as any)?.serviceFeePct ?? 0}%)</div>
                                        <div className="text-3xl font-black text-sky-700 dark:text-sky-300">
                                            {fmt(reportData.filter((t:any) => t.waiter === waiterName).reduce((s:any, t:any) => {
                                                const feePct = ((store.kassirSession as any)?.serviceFeePct ?? 0) / 100;
                                                return s + (t.totalAmount - (t.totalAmount / (1 + feePct)));
                                            }, 0))} UZS
                                        </div>
                                    </div>
                                </div>
                                <div className="max-h-[400px] overflow-y-auto custom-scrollbar bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                                    {reportData.filter((t:any) => t.waiter === waiterName).length > 0 ? (
                                        reportData.filter((t:any) => t.waiter === waiterName).map((t: any) => (
                                            <div key={t.id} className={`px-4 py-3 border-b ${dark ? "border-slate-700" : "border-slate-100"} flex justify-between items-center last:border-0`}>
                                                <div className="flex flex-col">
                                                    <p className="text-[13px] font-bold text-slate-800 dark:text-slate-200">{t.tableLabel || "Olib ketish"}</p>
                                                    <p className="text-[11px] text-slate-500">{new Date(t.createdAt).toLocaleTimeString("uz-UZ", {hour:"2-digit", minute:"2-digit"})}</p>
                                                </div>
                                                <p className="text-[14px] font-black text-emerald-600 dark:text-emerald-400">{fmt(t.totalAmount)} UZS</p>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-8 text-slate-500 dark:text-slate-400 font-medium">
                                            {waiterName ? `"${waiterName}" nomli xodim uchun bugun ma'lumot yo'q` : "Bugun hali savdo qilmadingiz"}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <div className={`h-8 flex items-center justify-between px-4 shrink-0 shadow-lg ${th.header(dark)}`}>
                <div className={`flex items-center gap-3 text-[11px] font-medium ${dark ? "text-slate-400" : "text-slate-500"}`}>
                    {/* Static: Internet + Server */}
                    <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-500"></span>
                        Internet
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-500"></span>
                        Server
                    </span>
                    {/* Divider */}
                    {printerStatus.length > 0 && <span className={`w-px h-3 ${dark ? "bg-white/20" : "bg-slate-300"}`}></span>}
                    {/* Dynamic: printers */}
                    {printerStatus.map(p => (
                        <span key={p.id} className="flex items-center gap-1" title={p.online ? "Ulangan" : "Ulanmagan"}>
                            <span className={`w-2 h-2 rounded-full ${p.online
                                ? "bg-emerald-400 shadow-sm shadow-emerald-500"
                                : "bg-red-400 shadow-sm shadow-red-500"}`}
                            ></span>
                            <span className={p.online ? (dark ? "text-slate-400" : "text-slate-500") : "text-red-400"}>{p.name}</span>
                        </span>
                    ))}
                    {printerStatus.length === 0 && (
                        <span className="italic text-[10px] opacity-70">Printerlar yuklanmoqda…</span>
                    )}
                </div>
                <div className={`flex items-center gap-3 text-[11px] font-mono ${dark ? "text-slate-400" : "text-slate-500"}`}>
                    <span>v1.0.0</span>
                    <span>{fmtDate()}</span>
                    <LiveClock className={`font-black text-sm ${dark ? "text-white" : "text-slate-800"}`} />
                </div>
            </div>

            {/* Printer Sozlamalari Modal */}
            {showLanDiscover && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => { setShowLanDiscover(false); setLanDiscoveredList([]); }}>
                    <div className={`w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border ${dark ? "bg-slate-900 border-slate-700" : "bg-white border-slate-200"}`} onClick={e => e.stopPropagation()}>

                        {/* Header */}
                        <div className={`p-5 border-b flex items-center justify-between ${dark ? "border-slate-800" : "border-slate-100"}`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${dark ? "bg-slate-800" : "bg-slate-100"}`}>
                                    <Printer size={18} className={dark ? "text-slate-300" : "text-slate-600"} />
                                </div>
                                <div>
                                    <h2 className={`font-black text-base ${dark ? "text-slate-100" : "text-slate-800"}`}>Printer Sozlamalari</h2>
                                    <p className={`text-[11px] ${dark ? "text-slate-500" : "text-slate-400"}`}>LAN · USB · COM printerlar</p>
                                </div>
                            </div>
                            <button onClick={() => { setShowLanDiscover(false); setLanDiscoveredList([]); }}
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-lg leading-none ${dark ? "bg-slate-800 text-slate-400 hover:text-white" : "bg-slate-100 text-slate-500 hover:text-slate-800"}`}>&times;</button>
                        </div>

                        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">

                            {/* Qidirish qatori */}
                            <div className="flex items-center justify-between">
                                <p className={`text-sm font-bold ${dark ? "text-slate-300" : "text-slate-700"}`}>Topilgan printerlar</p>
                                <button onClick={handleLanDiscover} disabled={loadingLanDiscover}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${dark ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                                    {loadingLanDiscover
                                        ? <><span className="w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin inline-block" /> Qidirilmoqda…</>
                                        : <><RefreshCw size={12} /> Qidirish</>}
                                </button>
                            </div>

                            {/* Debug */}
                            {lanDebugInfo && !loadingLanDiscover && (
                                <p className={`text-[10px] font-mono px-2 py-1 rounded-lg ${dark ? "bg-slate-800 text-slate-500" : "bg-slate-100 text-slate-400"}`}>{lanDebugInfo}</p>
                            )}

                            {/* Topilgan qurilmalar */}
                            {lanDiscoveredList.length > 0 && (
                                <div className={`rounded-2xl border divide-y ${dark ? "border-slate-800 divide-slate-800" : "border-slate-100 divide-slate-100"}`}>
                                    {lanDiscoveredList.map((p, i) => {
                                        const isUsb = p.method === "usb" || p.method === "com";
                                        const connLabel = p.method === "tcp_scan" ? "LAN" : p.method?.toUpperCase() || "USB";
                                        const connColor = p.method === "tcp_scan"
                                            ? "text-emerald-500 bg-emerald-500/10"
                                            : p.method === "com"
                                            ? "text-sky-400 bg-sky-500/10"
                                            : "text-amber-400 bg-amber-500/10";
                                        return (
                                            <div key={i} className={`flex items-center gap-3 px-3 py-2.5 ${dark ? "hover:bg-slate-800/50" : "hover:bg-slate-50"}`}>
                                                <Printer size={15} className={dark ? "text-slate-400 flex-shrink-0" : "text-slate-400 flex-shrink-0"} />
                                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${connColor}`}>{connLabel}</span>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-sm font-semibold truncate ${dark ? "text-slate-200" : "text-slate-800"}`}>{p.name || p.ip}</p>
                                                    {p.name && <p className={`text-[11px] font-mono ${dark ? "text-slate-500" : "text-slate-400"}`}>{p.ip}{p.port && !isUsb ? `:${p.port}` : ""}</p>}
                                                </div>
                                                <button onClick={() => handleLanSavePrinter(p.ip, p.port, p.name)} disabled={!!lanSaving}
                                                    className="flex-shrink-0 px-3 py-1.5 rounded-xl bg-sky-500 text-white text-xs font-bold hover:bg-sky-600 transition-colors disabled:opacity-50">
                                                    {lanSaving === p.ip ? <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin inline-block" /> : "Qo'shish"}
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Saqlangan printerlar */}
                            <div>
                                <p className={`text-sm font-bold mb-2 ${dark ? "text-slate-300" : "text-slate-700"}`}>Saqlangan printerlar</p>
                                {availablePrinters.length === 0 ? (
                                    <div className={`rounded-2xl border p-6 text-center ${dark ? "border-slate-800" : "border-slate-100"}`}>
                                        <Printer size={28} className="mx-auto mb-2 opacity-20" />
                                        <p className={`text-sm ${dark ? "text-slate-600" : "text-slate-400"}`}>Hali printer qo'shilmagan</p>
                                    </div>
                                ) : (
                                    <div className={`rounded-2xl border divide-y ${dark ? "border-slate-800 divide-slate-800" : "border-slate-100 divide-slate-100"}`}>
                                        {availablePrinters.map(p => {
                                            const isUsb = p.ipAddress.startsWith("usb://");
                                            const addr = isUsb ? p.ipAddress.replace("usb://", "") : p.ipAddress;
                                            const connLabel = isUsb ? "USB" : "LAN";
                                            const connColor = isUsb ? "text-amber-400 bg-amber-500/10" : "text-emerald-500 bg-emerald-500/10";
                                            const pingSt = pingStatus[p.id];
                                            return (
                                                <div key={p.id} className={`flex items-center gap-3 px-3 py-2.5 ${dark ? "hover:bg-slate-800/50" : "hover:bg-slate-50"}`}>
                                                    <Printer size={15} className={dark ? "text-slate-400 flex-shrink-0" : "text-slate-400 flex-shrink-0"} />
                                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${connColor}`}>{connLabel}</span>
                                                    <div className="flex-1 min-w-0">
                                                        <p className={`text-sm font-semibold truncate ${dark ? "text-slate-200" : "text-slate-800"}`}>{p.name}</p>
                                                        <p className={`text-[11px] font-mono ${dark ? "text-slate-500" : "text-slate-400"}`}>{addr}</p>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 flex-shrink-0">
                                                        {pingSt === "checking" && <span className="w-3 h-3 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />}
                                                        {pingSt === "ok"       && <span className="w-2 h-2 rounded-full bg-emerald-400" title="Online" />}
                                                        {pingSt === "fail"     && <span className="w-2 h-2 rounded-full bg-red-400" title="Offline" />}
                                                        <button onClick={async () => {
                                                            setPingStatus(s => ({ ...s, [p.id]: "checking" }));
                                                            try {
                                                                const token = store.kassirSession?.token || store.deviceSession?.token;
                                                                const hdrs: Record<string,string> = { "Content-Type": "application/json" };
                                                                if (token) hdrs["Authorization"] = `Bearer ${token}`;
                                                                const r = await fetch("/api/eviko/print", { method: "POST", headers: hdrs,
                                                                    body: JSON.stringify({ printerIp: p.ipAddress, port: 9100, tableName: "Test", items: [{ name: "Test chek", qty: 1, price: 0 }], total: 0, time: new Date().toLocaleString("uz-UZ") }) });
                                                                setPingStatus(s => ({ ...s, [p.id]: r.ok ? "ok" : "fail" }));
                                                            } catch { setPingStatus(s => ({ ...s, [p.id]: "fail" })); }
                                                            setTimeout(() => setPingStatus(s => { const c={...s}; delete c[p.id]; return c; }), 4000);
                                                        }} className={`text-[11px] font-bold px-2 py-1 rounded-lg transition-colors ${dark ? "bg-slate-800 text-slate-400 hover:text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>Test</button>
                                                        <button onClick={async () => {
                                                            await fetch("/api/eviko/printers", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id }) });
                                                            loadAvailablePrinters();
                                                        }} className="text-slate-400 hover:text-red-500 transition-colors text-lg leading-none font-bold">&times;</button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Qo'lda IP */}
                            <div className={`border-t pt-4 ${dark ? "border-slate-800" : "border-slate-100"}`}>
                                <p className={`text-[10px] font-bold uppercase tracking-wider mb-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>Qo'lda IP kiritish</p>
                                <div className="flex gap-2">
                                    <input value={lanManualIp} onChange={e => setLanManualIp(e.target.value)}
                                        placeholder="192.168.1.100"
                                        className={`flex-1 h-10 px-3 rounded-xl border font-mono text-sm outline-none ${dark ? "bg-slate-800 border-slate-700 text-slate-200 placeholder-slate-600" : "bg-slate-50 border-slate-200 text-slate-800"}`}
                                        onKeyDown={e => { if (e.key === "Enter" && lanManualIp.trim()) handleLanSavePrinter(lanManualIp.trim(), 9100); }} />
                                    <button onClick={() => { if (lanManualIp.trim()) handleLanSavePrinter(lanManualIp.trim(), 9100); }}
                                        disabled={!lanManualIp.trim() || !!lanSaving}
                                        className="px-4 h-10 rounded-xl bg-sky-500 text-white text-sm font-bold hover:bg-sky-600 transition-colors disabled:opacity-40">
                                        Qo'sh
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>

            {/* ── SMENA OCHISH MODALI ──────────────────────────────────────────── */}
            {showOpenShift && (
                <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className={`w-[420px] max-w-[95vw] rounded-2xl shadow-2xl border overflow-hidden ${dark ? "bg-slate-900 border-slate-700 text-slate-100" : "bg-white border-slate-200 text-slate-800"}`}>
                        {/* Header */}
                        <div className="bg-gradient-to-r from-emerald-500 to-green-600 px-6 py-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl">🟢</div>
                                <div>
                                    <p className="text-white font-black text-[16px] leading-none">Smenani Ochish</p>
                                    <p className="text-emerald-100 text-[11px] mt-0.5">Kassir smena boshlanmoqda</p>
                                </div>
                            </div>
                            <button onClick={() => setShowOpenShift(false)} className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition">
                                <span className="text-lg leading-none">&times;</span>
                            </button>
                        </div>
                        {/* Body */}
                        <div className="px-6 py-5 space-y-4">
                            <div>
                                <label className={`block text-[11px] font-bold uppercase tracking-widest mb-2 ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                    💵 Kassadagi boshlang'ich naqd pul (so'm)
                                </label>
                                <input
                                    type="number"
                                    value={shiftInitialCash}
                                    onChange={e => setShiftInitialCash(e.target.value)}
                                    placeholder="0"
                                    autoFocus
                                    className={`w-full h-12 px-4 rounded-xl border text-[18px] font-black outline-none transition focus:ring-2 focus:ring-emerald-500/40 ${dark ? "bg-slate-800 border-slate-600 text-white placeholder-slate-600" : "bg-slate-50 border-slate-200 text-slate-800"}`}
                                    onKeyDown={e => { if (e.key === "Enter") handleOpenShift(); }}
                                />
                            </div>
                            <div className={`px-3 py-2.5 rounded-xl text-[12px] font-medium ${dark ? "bg-slate-800 text-slate-400" : "bg-slate-50 text-slate-500"}`}>
                                ℹ️ Smena ochilgandan so'ng barcha sotuvlar shu smenaga bog'lanadi. Z-Otchyot chiqarishda bu summa hisobga olinadi.
                            </div>
                        </div>
                        {/* Footer */}
                        <div className={`px-6 py-4 border-t flex gap-3 ${dark ? "border-slate-700" : "border-slate-100"}`}>
                            <button onClick={() => setShowOpenShift(false)} className={`flex-1 h-11 rounded-xl text-sm font-bold transition-colors ${dark ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                                Bekor qilish
                            </button>
                            <button onClick={handleOpenShift} disabled={shiftLoading}
                                className="flex-1 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-black transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                                {shiftLoading ? <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg> : "🟢"}
                                SMENANI BOSHLASH
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── SMENANI YOPISH (Z-OTCHYOT) MODALI ───────────────────────────── */}
            {showCloseShift && (
                <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className={`w-[480px] max-w-[95vw] rounded-2xl shadow-2xl border overflow-hidden ${dark ? "bg-slate-900 border-slate-700 text-slate-100" : "bg-white border-slate-200 text-slate-800"}`}>
                        {/* Header */}
                        <div className="bg-gradient-to-r from-red-500 to-rose-600 px-6 py-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl">📋</div>
                                <div>
                                    <p className="text-white font-black text-[16px] leading-none">Smenani Yopish</p>
                                    <p className="text-rose-100 text-[11px] mt-0.5">Z-Otchyot · {currentShift?.staffName || "Kassir"}</p>
                                </div>
                            </div>
                            <button onClick={() => setShowCloseShift(false)} className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition">
                                <span className="text-lg leading-none">&times;</span>
                            </button>
                        </div>
                        {/* Body */}
                        <div className="px-6 py-5 space-y-4">
                            {/* Shift info */}
                            {currentShift && (
                                <div className={`px-4 py-3 rounded-xl border ${dark ? "bg-slate-800 border-slate-700" : "bg-slate-50 border-slate-200"}`}>
                                    <div className="flex items-center justify-between mb-1">
                                        <span className={`text-[11px] font-bold uppercase tracking-widest ${dark ? "text-slate-500" : "text-slate-400"}`}>Smena boshlangan</span>
                                        <span className={`text-sm font-bold ${dark ? "text-slate-200" : "text-slate-700"}`}>
                                            {new Date(currentShift.startTime).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className={`text-[11px] font-bold uppercase tracking-widest ${dark ? "text-slate-500" : "text-slate-400"}`}>Boshlang'ich naqd</span>
                                        <span className={`text-sm font-bold ${dark ? "text-emerald-400" : "text-emerald-600"}`}>{fmt(currentShift.initialCash)}</span>
                                    </div>
                                </div>
                            )}
                            <div>
                                <label className={`block text-[11px] font-bold uppercase tracking-widest mb-2 ${dark ? "text-slate-400" : "text-slate-500"}`}>
                                    💵 Kassadagi haqiqiy naqd pul (so'm)
                                </label>
                                <input
                                    type="number"
                                    value={shiftActualCash}
                                    onChange={e => setShiftActualCash(e.target.value)}
                                    placeholder="0"
                                    autoFocus
                                    className={`w-full h-12 px-4 rounded-xl border text-[18px] font-black outline-none transition focus:ring-2 focus:ring-red-500/40 ${dark ? "bg-slate-800 border-slate-600 text-white placeholder-slate-600" : "bg-slate-50 border-slate-200 text-slate-800"}`}
                                    onKeyDown={e => { if (e.key === "Enter") handleCloseShift(); }}
                                />
                            </div>
                            <div className={`px-3 py-2.5 rounded-xl text-[12px] font-medium border ${dark ? "bg-amber-950/30 border-amber-900/40 text-amber-300" : "bg-amber-50 border-amber-100 text-amber-700"}`}>
                                ⚠️ Smenani yopgandan so'ng barcha savdolar hisoblanadi va Z-Otchyot ko'rsatiladi. Bu amalni qaytarib bo'lmaydi.
                            </div>
                        </div>
                        {/* Footer */}
                        <div className={`px-6 py-4 border-t flex gap-3 ${dark ? "border-slate-700" : "border-slate-100"}`}>
                            <button onClick={() => setShowCloseShift(false)} className={`flex-1 h-11 rounded-xl text-sm font-bold transition-colors ${dark ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                                Bekor qilish
                            </button>
                            <button onClick={handleCloseShift} disabled={shiftLoading}
                                className="flex-1 h-11 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-black transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                                {shiftLoading ? <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg> : "🔒"}
                                SMENANI YOPISH
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Receipts & Refund Modal */}
            <ReceiptsRefundModal
                isOpen={showRefundModal}
                onClose={() => setShowRefundModal(false)}
                dark={dark}
                kassirName={waiterName}
                token={store.kassirSession?.token || store.deviceSession?.token}
                hasVoidPerm={hasRefundPerm}
                requireCancelCode={requireCancelCode}
                onSuccess={() => {
                    store.fetchSmartTables();
                }}
            />

    </PosCtx.Provider>
    );
}
