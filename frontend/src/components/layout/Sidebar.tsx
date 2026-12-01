"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import {
    LayoutDashboard, Package, BarChart3,
    UserCheck, Warehouse,
    ChevronLeft, ChevronRight, Printer,
    DollarSign, CalendarCheck, Clock, Headset, CreditCard, Building2, X, Menu,
    Home, PieChart, Users, ShoppingBag, QrCode, Settings, UtensilsCrossed, Tv, Smartphone, Bike, Star
} from "lucide-react";
import { useLang } from "@/lib/LangContext";
import clsx from "clsx";
import { useFrontendStore } from "@/lib/frontend/store";
import { ChevronDown } from "lucide-react";
import UserProfile from "./UserProfile";
import Eviko3DLogo from "@/components/ui/Eviko3DLogo";

interface NavItem {
    href: string;
    icon: React.ComponentType<any>;
    key: string;
    subItems?: { href: string; label: string; isI18n?: boolean }[];
    iconColor?: string;
    iconBg?: string;
}

const BLOCKED_NAV_ITEMS: NavItem[] = [
    { href: "/billing", icon: CreditCard, key: "nav.billing", iconColor: "text-blue-600", iconBg: "bg-blue-100" },
];

const NAV_ITEMS: NavItem[] = [
    { href: "/eviko", icon: LayoutDashboard, key: "nav.dashboard", iconColor: "text-blue-600", iconBg: "bg-blue-100/90" },
    { href: "/eviko/reports", icon: BarChart3, key: "nav.reports", iconColor: "text-purple-600", iconBg: "bg-purple-100/90" },
    {
        href: "/eviko/nomenklatura", icon: Package, key: "nav.nomenclature", iconColor: "text-orange-600", iconBg: "bg-orange-100/90",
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
        href: "/eviko/ombor", icon: Warehouse, key: "nav.ombor", iconColor: "text-amber-600", iconBg: "bg-amber-100/90",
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
        href: "/eviko/users", icon: UserCheck, key: "nav.users", iconColor: "text-sky-600", iconBg: "bg-sky-100/90",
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
        href: "/eviko/moliya", icon: DollarSign, key: "nav.finance", iconColor: "text-emerald-600", iconBg: "bg-emerald-100/90",
        subItems: [
            { href: "/eviko/moliya", label: "nav.fin_cash", isI18n: true },
        ]
    },
    {
        href: "/eviko/feedback", icon: Star, key: "nav.feedback", iconColor: "text-amber-500", iconBg: "bg-amber-100/90"
    },
    {
        href: "/eviko/kontragent", icon: Building2, key: "nav.contractors", iconColor: "text-teal-600", iconBg: "bg-teal-100/90",
        subItems: [
            { href: "/eviko/kontragent/yetkazib-beruvchilar", label: "nav.kont_suppliers", isI18n: true },
            { href: "/eviko/kontragent/klientlar", label: "nav.kont_clients", isI18n: true }
        ]
    },
    {
        href: "/settings", icon: Settings, key: "nav.settings", iconColor: "text-indigo-600", iconBg: "bg-indigo-100/90",
        subItems: [
            { href: "/settings", label: "Tizim sozlamalari", isI18n: false },
            { href: "/eviko/settings/printers", label: "Printerlar", isI18n: false },
            { href: "/billing", label: "Obuna & Tariflar", isI18n: false },
            { href: "/eviko/support", label: "Texnik yordam", isI18n: false },
        ]
    },
];

// Bottom navigation items for mobile (most used 4)
const MOBILE_BOTTOM_NAV = [
    { href: "/eviko", icon: Home, label: "Bosh sahifa" },
    { href: "/eviko/reports", icon: PieChart, label: "Hisobotlar" },
    { href: "/eviko/users", icon: Users, label: "Xodimlar" },
    { href: "/eviko/ombor/qoldiqlar", icon: ShoppingBag, label: "Ombor" },
];

interface SidebarProps {
    mobileOpen?: boolean;
    onMobileClose?: () => void;
    onMobileOpen?: () => void;
}

export default function Sidebar({ mobileOpen = false, onMobileClose, onMobileOpen }: SidebarProps) {
    const pathname = usePathname();
    const { t } = useLang();
    const { user, subscriptionExpired } = useFrontendStore();
    const [collapsed, setCollapsed] = useState(false);
    const [openMenus, setOpenMenus] = useState<string[]>([]);

    const settings = user?.tenant?.settings || {};
    const useWarehouse = settings.useWarehouse ?? true;
    const useCRM = settings.useCRM ?? true;
    const useAnalytics = settings.useAnalytics ?? true;

    // Close mobile drawer on route change
    useEffect(() => {
        onMobileClose?.();
    }, [pathname, onMobileClose]);

    const toggleMenu = (key: string) => {
        setOpenMenus(prev =>
            prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
        );
    };

    const rawNavItems = subscriptionExpired ? BLOCKED_NAV_ITEMS : NAV_ITEMS;

    const navItems = useMemo(() => {
        return rawNavItems.map(item => {
            if (item.key === "nav.ombor" && !useWarehouse) return null;
            if (item.key === "nav.reports" && !useAnalytics) return null;
            if (item.key === "nav.contractors" && !useCRM) return null;
            return item;
        }).filter(Boolean) as NavItem[];
    }, [rawNavItems, useWarehouse, useAnalytics, useCRM]);

    const mobileNavItems = useMemo(() => {
        return MOBILE_BOTTOM_NAV.filter(item => {
            if (item.href === "/eviko/reports" && !useAnalytics) return false;
            if (item.href.startsWith("/eviko/ombor") && !useWarehouse) return false;
            return true;
        });
    }, [useWarehouse, useAnalytics]);

    const sidebarContent = (
        <>
            {/* Sidebar Header (Logo + Collapse button) */}
            <div className="flex items-center justify-between px-3.5 py-3.5 border-b border-surface-border gap-2">
                {!collapsed ? (
                    <Eviko3DLogo size="md" />
                ) : (
                    <Eviko3DLogo size="xs" />
                )}

                <div className="flex items-center gap-1">
                    {/* Mobile close button */}
                    {mobileOpen && (
                        <button
                            onClick={onMobileClose}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-surface-elevated transition-all md:hidden"
                        >
                            <X size={18} />
                        </button>
                    )}
                    {/* Desktop collapse button */}
                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className={clsx(
                            "p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-surface-elevated transition-all hidden md:flex",
                            collapsed && "mx-auto"
                        )}
                        title={collapsed ? "Kengaytirish" : "Yig'ish"}
                    >
                        {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
                    </button>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                    const { href, icon: Icon, key, subItems } = item;
                    const isActive = pathname === href || pathname.startsWith(href + "/");
                    const isExpanded = openMenus.includes(key);

                    return (
                        <div key={key}>
                            {subItems ? (
                                <button
                                    onClick={() => {
                                        if (collapsed) setCollapsed(false);
                                        toggleMenu(key);
                                    }}
                                    className={clsx(
                                        "w-full flex items-center justify-between p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-surface-elevated transition-colors",
                                        (isActive || isExpanded) && "text-slate-800 bg-surface-elevated"
                                    )}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={clsx(
                                            "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-2xs",
                                            item.iconBg,
                                            item.iconColor
                                        )}>
                                            <Icon size={15} className="shrink-0" />
                                        </div>
                                        {!collapsed && <span className="text-sm font-semibold truncate">{t(key)}</span>}
                                    </div>
                                    {!collapsed && (
                                        <ChevronDown size={14} className={clsx("transition-transform", isExpanded && "rotate-180")} />
                                    )}
                                </button>
                            ) : (
                                <Link
                                    href={href}
                                    title={collapsed ? t(key) : ""}
                                    className={clsx(
                                        "nav-item flex items-center gap-3 p-2 rounded-xl transition-colors text-slate-400 hover:text-slate-800 hover:bg-surface-elevated",
                                        isActive && "active text-brand-400 bg-brand-500/10"
                                    )}
                                >
                                    <div className={clsx(
                                        "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-2xs",
                                        item.iconBg,
                                        item.iconColor
                                    )}>
                                        <Icon size={15} className="shrink-0" />
                                    </div>
                                    {!collapsed && (
                                        <span className="text-sm font-semibold truncate">{t(key)}</span>
                                    )}
                                </Link>
                            )}

                            {/* Sub items list */}
                            {subItems && isExpanded && !collapsed && (
                                <div className="mt-1 ml-4 space-y-1 pl-4 border-l border-surface-border">
                                    {subItems.map((subItem) => {
                                        const isSubActive = pathname === subItem.href;
                                        return (
                                            <Link
                                                key={subItem.href}
                                                href={subItem.href}
                                                className={clsx(
                                                    "block p-2 rounded-lg text-sm transition-colors",
                                                    isSubActive
                                                        ? "text-brand-400 font-medium bg-brand-500/10"
                                                        : "text-slate-400 hover:text-slate-200 hover:bg-surface-elevated"
                                                )}
                                            >
                                                {(subItem as any).isI18n ? t(subItem.label) : subItem.label}
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}
            </nav>

            <UserProfile collapsed={collapsed} />
        </>
    );

    return (
        <>
            {/* Desktop: chap menyu olib tashlandi — endi bo'limlar tepa navbarda (TopNav).
                Faqat mobil drawer va pastki navigatsiya qoladi. */}

            {/* Mobile Drawer Overlay */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-50 md:hidden"
                    aria-modal="true"
                >
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                        onClick={onMobileClose}
                    />
                    {/* Drawer panel */}
                    <aside className="relative flex flex-col h-full w-72 max-w-[85vw] bg-surface-card border-r border-surface-border shadow-2xl animate-slide-in-left">
                        {sidebarContent}
                    </aside>
                </div>
            )}

            {/* Mobile Bottom Navigation */}
            <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-surface-card border-t border-surface-border flex items-center safe-area-pb">
                {mobileNavItems.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={clsx(
                                "flex-1 flex flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors",
                                isActive ? "text-blue-600" : "text-slate-400"
                            )}
                        >
                            <item.icon size={20} />
                            <span className="text-[10px] leading-none">{item.label}</span>
                        </Link>
                    );
                })}
                {/* Hamburger to open full menu */}
                <button
                    onClick={onMobileOpen}
                    className="flex-1 flex flex-col items-center gap-1 py-2.5 text-xs font-medium text-slate-400"
                    id="mobile-menu-trigger"
                >
                    <Menu size={20} />
                    <span className="text-[10px] leading-none">Menyu</span>
                </button>

            </nav>
        </>
    );
}
