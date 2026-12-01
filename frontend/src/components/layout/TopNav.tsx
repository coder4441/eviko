"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
    LayoutDashboard, Package, BarChart3, UserCheck, Warehouse,
    DollarSign, Building2, ChevronDown, CalendarCheck, Settings,
    CreditCard, Star, MessageSquare
} from "lucide-react";
import { useLang } from "@/lib/LangContext";
import clsx from "clsx";
import { useFrontendStore } from "@/lib/frontend/store";
import UserProfile from "./UserProfile";

type SubItem = { href: string; label: string; isI18n?: boolean };
interface NavItem {
    href: string;
    icon: React.ComponentType<any>;
    key: string;
    subItems?: SubItem[];
    iconColor: string;
    iconBg: string;
    activeClass: string;
}

const BLOCKED_NAV_ITEMS: NavItem[] = [
    {
        href: "/billing",
        icon: CreditCard,
        key: "nav.billing",
        iconColor: "text-blue-600",
        iconBg: "bg-blue-100",
        activeClass: "text-blue-700 bg-blue-50 border-blue-200"
    },
];

const NAV_ITEMS: NavItem[] = [
    {
        href: "/eviko",
        icon: LayoutDashboard,
        key: "nav.dashboard",
        iconColor: "text-blue-600",
        iconBg: "bg-blue-100/90",
        activeClass: "text-blue-700 bg-blue-50/80 border-blue-200"
    },
    {
        href: "/eviko/reports",
        icon: BarChart3,
        key: "nav.reports",
        iconColor: "text-purple-600",
        iconBg: "bg-purple-100/90",
        activeClass: "text-purple-700 bg-purple-50/80 border-purple-200"
    },
    {
        href: "/eviko/nomenklatura",
        icon: Package,
        key: "nav.nomenclature",
        iconColor: "text-orange-600",
        iconBg: "bg-orange-100/90",
        activeClass: "text-orange-700 bg-orange-50/80 border-orange-200",
        subItems: [
            { href: "/eviko/nomenklatura/taomlar", label: "nav.nom_dishes", isI18n: true },
            { href: "/eviko/nomenklatura/kategoriya", label: "nav.nom_dish_cats", isI18n: true },
            { href: "/eviko/nomenklatura/polfabrikat", label: "nav.nom_semi", isI18n: true },
            { href: "/eviko/nomenklatura/kategoriya-polfabrikat", label: "nav.nom_semi_cats", isI18n: true },
            { href: "/eviko/nomenklatura/xomashyo", label: "nav.nom_raw", isI18n: true },
            { href: "/eviko/nomenklatura/kategoriya-xomashyo", label: "nav.nom_raw_cats", isI18n: true },
        ]
    },
    {
        href: "/eviko/ombor",
        icon: Warehouse,
        key: "nav.ombor",
        iconColor: "text-amber-600",
        iconBg: "bg-amber-100/90",
        activeClass: "text-amber-700 bg-amber-50/80 border-amber-200",
        subItems: [
            { href: "/eviko/ombor/qoldiqlar", label: "nav.ombor_qoldiqlar", isI18n: true },
            { href: "/eviko/ombor/kirim", label: "nav.ombor_kirim", isI18n: true },
            { href: "/eviko/ombor/kochirish", label: "nav.ombor_kochirish", isI18n: true },
            { href: "/eviko/ombor/inventarizatsiya", label: "nav.ombor_inventarizatsiya", isI18n: true },
            { href: "/eviko/ombor/sjisaniya", label: "nav.ombor_sjisaniya", isI18n: true },
            { href: "/eviko/ombor/ishlab-chiqarish", label: "nav.ombor_ishlab_chiqarish", isI18n: true },
        ]
    },
    {
        href: "/eviko/users",
        icon: UserCheck,
        key: "nav.users",
        iconColor: "text-sky-600",
        iconBg: "bg-sky-100/90",
        activeClass: "text-sky-700 bg-sky-50/80 border-sky-200",
        subItems: [
            { href: "/eviko/users/kassir", label: "nav.users_kassir", isI18n: true },
            { href: "/eviko/users/ofitsiant", label: "nav.users_ofitsiant", isI18n: true },
            { href: "/eviko/users/kuryer", label: "nav.users_kuryer", isI18n: true },
            { href: "/eviko/users/manablog", label: "nav.users_manablog", isI18n: true },
            { href: "/eviko/users/povar", label: "nav.users_povar", isI18n: true },
            { href: "/eviko/users/menejer", label: "nav.users_menejer", isI18n: true },
            { href: "/eviko/users/omborchi", label: "nav.users_omborchi", isI18n: true },
            { href: "/eviko/users/tv-ekran", label: "TV Ekran", isI18n: false },
        ]
    },
    {
        href: "/eviko/moliya",
        icon: DollarSign,
        key: "nav.finance",
        iconColor: "text-emerald-600",
        iconBg: "bg-emerald-100/90",
        activeClass: "text-emerald-700 bg-emerald-50/80 border-emerald-200",
        subItems: [
            { href: "/eviko/moliya", label: "nav.fin_cash", isI18n: true },
        ]
    },
    {
        href: "/eviko/feedback",
        icon: Star,
        key: "nav.feedback",
        iconColor: "text-amber-500",
        iconBg: "bg-amber-100/90",
        activeClass: "text-amber-700 bg-amber-50/80 border-amber-200",
    },
    {
        href: "/eviko/kontragent",
        icon: Building2,
        key: "nav.contractors",
        iconColor: "text-teal-600",
        iconBg: "bg-teal-100/90",
        activeClass: "text-teal-700 bg-teal-50/80 border-teal-200",
        subItems: [
            { href: "/eviko/kontragent/yetkazib-beruvchilar", label: "nav.kont_suppliers", isI18n: true },
            { href: "/eviko/kontragent/klientlar", label: "nav.kont_clients", isI18n: true }
        ]
    },
    {
        href: "/settings",
        icon: Settings,
        key: "nav.settings",
        iconColor: "text-indigo-600",
        iconBg: "bg-indigo-100/90",
        activeClass: "text-indigo-700 bg-indigo-50/80 border-indigo-200",
        subItems: [
            { href: "/settings", label: "Tizim sozlamalari", isI18n: false },
            { href: "/eviko/settings/printers", label: "Printerlar", isI18n: false },
            { href: "/billing", label: "Obuna & Tariflar", isI18n: false },
            { href: "/eviko/support", label: "Texnik yordam", isI18n: false },
        ]
    },
];

export default function TopNav() {
    const pathname = usePathname();
    const { t } = useLang();
    const { user, subscriptionExpired } = useFrontendStore();

    const settings = user?.tenant?.settings || {};
    const useWarehouse = settings.useWarehouse ?? true;
    const useCRM = settings.useCRM ?? false;
    const useAnalytics = settings.useAnalytics ?? true;

    const rawNavItems = subscriptionExpired ? BLOCKED_NAV_ITEMS : NAV_ITEMS;
    const navItems = useMemo(() => {
        return rawNavItems.map(item => {
            if (item.key === "nav.ombor" && !useWarehouse) return null;
            if (item.key === "nav.reports" && !useAnalytics) return null;
            if (item.key === "nav.contractors" && !useCRM) return null;
            return item;
        }).filter(Boolean) as NavItem[];
    }, [rawNavItems, useWarehouse, useAnalytics, useCRM]);

    // Ochilgan dropdown — position:fixed bilan render qilinadi
    const [open, setOpen] = useState<{ key: string; items: SubItem[]; left: number; top: number } | null>(null);
    const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const openMenu = (key: string, items: SubItem[], el: HTMLElement) => {
        if (closeTimer.current) clearTimeout(closeTimer.current);
        const r = el.getBoundingClientRect();
        setOpen({ key, items, left: r.left, top: r.bottom });
    };
    const scheduleClose = () => {
        if (closeTimer.current) clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(() => setOpen(null), 160);
    };
    const cancelClose = () => {
        if (closeTimer.current) clearTimeout(closeTimer.current);
    };

    return (
        <nav className="hidden md:flex items-center gap-1 px-3 h-12 bg-surface-card border-b border-surface-border flex-shrink-0 relative z-30" style={{ borderTopWidth: 0 }}>
            <div
                className="flex items-center gap-1 flex-1 overflow-x-auto custom-scrollbar py-1"
                onScroll={() => setOpen(null)}
            >
                {navItems.map((item) => {
                    const { href, icon: Icon, key, subItems, iconColor, iconBg, activeClass } = item;
                    const isActive = pathname === href || pathname.startsWith(href + "/");

                    if (subItems) {
                        const parentHref = subItems[0]?.href || href;
                        return (
                            <Link
                                key={key}
                                href={parentHref}
                                onMouseEnter={(e) => openMenu(key, subItems, e.currentTarget)}
                                onMouseLeave={scheduleClose}
                                className={clsx(
                                    "group flex items-center gap-2 px-3 py-1.5 rounded-xl text-[13px] whitespace-nowrap transition-all flex-shrink-0 font-bold border",
                                    isActive
                                        ? `${activeClass} shadow-xs`
                                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-transparent"
                                )}
                            >
                                <div className={clsx(
                                    "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 shadow-2xs",
                                    iconBg,
                                    iconColor
                                )}>
                                    <Icon size={14} className="shrink-0" />
                                </div>
                                <span>{t(key)}</span>
                                <ChevronDown size={12} className={clsx("opacity-40 transition-transform ml-0.5", open?.key === key && "rotate-180")} />
                            </Link>
                        );
                    }

                    return (
                        <Link
                            key={key}
                            href={href}
                            onMouseEnter={() => setOpen(null)}
                            className={clsx(
                                "group flex items-center gap-2 px-3 py-1.5 rounded-xl text-[13px] whitespace-nowrap transition-all flex-shrink-0 font-bold border",
                                isActive
                                    ? `${activeClass} shadow-xs`
                                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-transparent"
                            )}
                        >
                            <div className={clsx(
                                "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 shadow-2xs",
                                iconBg,
                                iconColor
                            )}>
                                <Icon size={14} className="shrink-0" />
                            </div>
                            <span>{t(key)}</span>
                        </Link>
                    );
                })}
            </div>

            {/* Foydalanuvchi profili — o'ng tomonda */}
            <div className="flex-shrink-0 pl-2 border-l border-surface-border">
                <UserProfile placement="topbar" />
            </div>

            {/* Dropdown paneli — position:fixed */}
            {open && (
                <div
                    style={{ position: "fixed", left: open.left, top: open.top, zIndex: 1000 }}
                    onMouseEnter={cancelClose}
                    onMouseLeave={scheduleClose}
                    className="pt-1.5"
                >
                    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xl py-2 min-w-[210px] animate-fade-in backdrop-blur-md">
                        {open.items.map((sub) => {
                            const isSubActive = pathname === sub.href;
                            return (
                                <Link
                                    key={sub.href}
                                    href={sub.href}
                                    onClick={() => setOpen(null)}
                                    className={clsx(
                                        "flex items-center gap-2.5 px-4 py-2 text-[13px] whitespace-nowrap transition-all font-semibold",
                                        isSubActive
                                            ? "text-blue-700 bg-blue-50/80 font-bold"
                                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                                    )}
                                >
                                    <span className={clsx("w-1.5 h-1.5 rounded-full", isSubActive ? "bg-blue-600" : "bg-slate-300")} />
                                    <span>{sub.isI18n ? t(sub.label) : sub.label}</span>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            )}
        </nav>
    );
}
