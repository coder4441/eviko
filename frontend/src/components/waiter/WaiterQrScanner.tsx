"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, X, RefreshCw, AlertCircle } from "lucide-react";

interface WaiterQrScannerProps {
    onScan: (scannedText: string) => void;
    onClose: () => void;
}

export default function WaiterQrScanner({ onScan, onClose }: WaiterQrScannerProps) {
    const [scannerError, setScannerError] = useState<string | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const scannerRef = useRef<any>(null);

    useEffect(() => {
        let isMounted = true;
        let html5QrCode: any = null;

        const startScanner = async () => {
            try {
                // Dinamik yuklash (Next.js SSR xatosini oldini olish)
                const { Html5Qrcode } = await import("html5-qrcode");
                if (!isMounted) return;

                html5QrCode = new Html5Qrcode("waiter-qr-reader");
                scannerRef.current = html5QrCode;

                const qrBoxSize = Math.min(window.innerWidth * 0.7, 280);

                await html5QrCode.start(
                    { facingMode: "environment" },
                    {
                        fps: 15,
                        qrbox: { width: qrBoxSize, height: qrBoxSize },
                        aspectRatio: 1.0,
                    },
                    (decodedText: string) => {
                        if (!isMounted) return;
                        try {
                            if (navigator.vibrate) navigator.vibrate(100);
                        } catch {}
                        html5QrCode.stop().then(() => {
                            onScan(decodedText.trim());
                        }).catch(() => {
                            onScan(decodedText.trim());
                        });
                    },
                    () => {
                        // Scan cycle error — ignore normal frame parsing misses
                    }
                );

                if (isMounted) setIsScanning(true);
            } catch (err: any) {
                console.error("[WaiterQrScanner] Camera start error:", err);
                if (isMounted) {
                    setScannerError(
                        err?.name === "NotAllowedError" || String(err).includes("Permission")
                            ? "Kameradan foydalanishga ruxsat berilmadi. Iltimos, brauzer sozlamalaridan kameraga ruxsat bering."
                            : "Kamerani ishga tushirib bo'lmadi (" + (err?.message || "Noma'lum xato") + ")."
                    );
                }
            }
        };

        startScanner();

        return () => {
            isMounted = false;
            if (scannerRef.current) {
                try {
                    scannerRef.current.stop().catch(() => {});
                } catch {}
            }
        };
    }, [onScan]);

    return (
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex flex-col items-center justify-between p-4 animate-in fade-in duration-200">
            {/* Header */}
            <div className="w-full max-w-sm flex items-center justify-between pt-2">
                <div className="flex items-center gap-2 text-white">
                    <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/40 flex items-center justify-center text-blue-400">
                        <Camera size={18} />
                    </div>
                    <div>
                        <h3 className="font-black text-sm text-white">Monoblokni skanerlash</h3>
                        <p className="text-[10px] text-blue-300 font-medium">Wi-Fi QR kodga qarating</p>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-white transition-all"
                >
                    <X size={18} />
                </button>
            </div>

            {/* Scanner Viewport */}
            <div className="relative w-full max-w-xs aspect-square flex items-center justify-center my-auto">
                <div
                    id="waiter-qr-reader"
                    className="w-full h-full rounded-3xl overflow-hidden shadow-2xl border-2 border-blue-500/50 bg-black"
                />

                {!isScanning && !scannerError && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/90 rounded-3xl z-10 text-white">
                        <RefreshCw size={28} className="animate-spin text-blue-400" />
                        <p className="text-xs font-semibold text-slate-300">Kamera ochilmoqda...</p>
                    </div>
                )}

                {scannerError && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-6 rounded-3xl z-10 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center">
                            <AlertCircle size={24} />
                        </div>
                        <p className="text-xs text-red-200 font-medium leading-relaxed">{scannerError}</p>
                        <button
                            onClick={onClose}
                            className="mt-2 px-4 py-2 bg-white/10 rounded-xl text-xs font-bold text-white hover:bg-white/20"
                        >
                            IP ni qo'lda kiritish
                        </button>
                    </div>
                )}

                {/* Reticle Overlay */}
                {isScanning && !scannerError && (
                    <div className="absolute inset-0 pointer-events-none rounded-3xl border-4 border-blue-400/40 animate-pulse flex items-center justify-center">
                        <div className="w-48 h-48 border-2 border-blue-400 rounded-2xl shadow-[0_0_30px_rgba(59,130,246,0.3)]" />
                    </div>
                )}
            </div>

            {/* Bottom helper */}
            <div className="w-full max-w-xs text-center pb-4 text-slate-400 text-xs">
                <p>Monoblok ekranidagi <strong>Wi-Fi Hub</strong> oynasidagi QR kodni skanerlang</p>
            </div>
        </div>
    );
}

