"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, UserCheck, MonitorPlay, ShoppingCart } from "lucide-react";
import Eviko3DLogo from "@/components/ui/Eviko3DLogo";

export default function PortalPage() {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-6 selection:bg-blue-200">
            
            <div className="w-full max-w-4xl">
                {/* Header */}
                <div className="text-center mb-12">
                    <div className="mb-4 flex justify-center">
                        <Eviko3DLogo size="md" href="/" />
                    </div>
                    <Link href="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors mb-4 font-semibold text-sm">
                        <ArrowLeft size={16} /> Bosh sahifaga qaytish
                    </Link>
                    <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">Tizimga kirish</h1>
                    <p className="text-slate-500 font-medium">O'zingizga kerakli portalni tanlang</p>
                </div>

                {/* Portals Grid */}
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                    
                    {/* Admin Panel */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-3xl p-7 border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col items-start relative overflow-hidden group hover:border-blue-200 transition-colors"
                    >
                        <div className="absolute top-0 right-0 w-28 h-28 bg-blue-50 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
                        <div className="w-13 h-13 p-3 bg-blue-600 text-white rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-blue-500/30">
                            <BriefcaseBusiness size={24} />
                        </div>
                        <h2 className="text-xl font-black text-slate-900 mb-2">Admin Panel</h2>
                        <p className="text-slate-500 font-medium text-xs mb-6 leading-relaxed">
                            Restoran va savdo rahbarlari uchun: moliya, ombor, hisobotlar, xodimlar va boshqaruv.
                        </p>
                        
                        <div className="mt-auto w-full">
                            <Link href="/login?mode=admin" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2">
                                Tizimga kirish <ArrowRight size={14} />
                            </Link>
                        </div>
                    </motion.div>

                    {/* POS Kassa */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.05 }}
                        className="bg-white rounded-3xl p-7 border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col items-start relative overflow-hidden group hover:border-emerald-200 transition-colors"
                    >
                        <div className="absolute top-0 right-0 w-28 h-28 bg-emerald-50 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
                        <div className="w-13 h-13 p-3 bg-emerald-600 text-white rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-emerald-500/30">
                            <ShoppingCart size={24} />
                        </div>
                        <h2 className="text-xl font-black text-slate-900 mb-2">POS Kassa</h2>
                        <p className="text-slate-500 font-medium text-xs mb-6 leading-relaxed">
                            Kassirlar uchun tezkor savdo terminali, chek chiqarish, stol buyurtmalari va smena yopish.
                        </p>
                        
                        <div className="mt-auto w-full">
                            <Link href="/eviko-pos" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2">
                                Kassani ochish <ArrowRight size={14} />
                            </Link>
                        </div>
                    </motion.div>

                    {/* Agent Portal */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="bg-white rounded-3xl p-7 border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col items-start relative overflow-hidden group hover:border-violet-200 transition-colors"
                    >
                        <div className="absolute top-0 right-0 w-28 h-28 bg-violet-50 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
                        <div className="w-13 h-13 p-3 bg-violet-600 text-white rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-violet-500/30">
                            <UserCheck size={24} />
                        </div>
                        <h2 className="text-xl font-black text-slate-900 mb-2">Agent Portal</h2>
                        <p className="text-slate-500 font-medium text-xs mb-6 leading-relaxed">
                            Sotuv agentlari va hamkorlar uchun: mijozlar bazasi, komissiyalar va faollashtirish.
                        </p>
                        
                        <div className="mt-auto w-full">
                            <Link href="/agent-portal" className="w-full bg-violet-600 hover:bg-violet-700 text-white py-3 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2">
                                Portalga kirish <ArrowRight size={14} />
                            </Link>
                        </div>
                    </motion.div>

                    {/* KDS (Kitchen Display System) */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 }}
                        className="bg-white rounded-3xl p-7 border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col items-start relative overflow-hidden group hover:border-amber-200 transition-colors"
                    >
                        <div className="absolute top-0 right-0 w-28 h-28 bg-amber-50 rounded-bl-full -z-10 group-hover:scale-110 transition-transform"></div>
                        <div className="w-13 h-13 p-3 bg-amber-600 text-white rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-amber-500/30">
                            <MonitorPlay size={24} />
                        </div>
                        <h2 className="text-xl font-black text-slate-900 mb-2">Oshxona (KDS)</h2>
                        <p className="text-slate-500 font-medium text-xs mb-6 leading-relaxed">
                            Oshpazlar uchun interaktiv buyurtmalar ekrani, tayyorlanish vaqti va statuslar.
                        </p>
                        
                        <div className="mt-auto w-full">
                            <Link href="/kds-login" className="w-full bg-amber-600 hover:bg-amber-700 text-white py-3 rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-2">
                                KDS ga kirish <ArrowRight size={14} />
                            </Link>
                        </div>
                    </motion.div>

                </div>
            </div>

            {/* Footer */}
            <div className="mt-16 text-center flex flex-col items-center">
                <Eviko3DLogo size="md" href="/" />
                <p className="text-xs font-semibold text-slate-400 mt-2">© {new Date().getFullYear()} EVIKO IT Solutions. Barcha huquqlar himoyalangan.</p>
            </div>
        </div>
    );
}
