"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import clsx from "clsx";

interface Eviko3DLogoProps {
    size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
    showText?: boolean;
    subtitle?: string;
    variant?: "default" | "dark" | "light";
    interactive?: boolean;
    href?: string;
    className?: string;
}

const SIZE_MAP: Record<string, { w: number; h: number; text: string; sub: string; gap: string }> = {
    xs:  { w: 24, h: 28, text: "text-sm",   sub: "text-[8px]",  gap: "gap-1.5" },
    sm:  { w: 32, h: 38, text: "text-base",  sub: "text-[9px]",  gap: "gap-2"   },
    md:  { w: 42, h: 50, text: "text-lg",    sub: "text-xs",     gap: "gap-2.5" },
    lg:  { w: 58, h: 68, text: "text-2xl",   sub: "text-xs",     gap: "gap-3"   },
    xl:  { w: 80, h: 96, text: "text-3xl",   sub: "text-sm",     gap: "gap-3.5" },
    "2xl": { w: 104, h: 124, text: "text-4xl", sub: "text-sm",   gap: "gap-4"   },
};

export default function Eviko3DLogo({
    size = "md",
    showText = false,
    subtitle,
    variant = "default",
    interactive = true,
    href = "/eviko",
    className = ""
}: Eviko3DLogoProps) {
    const s = SIZE_MAP[size] || SIZE_MAP.md;
    const wrapRef = useRef<HTMLDivElement>(null);
    const [isHovered, setIsHovered] = useState(false);
    const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!interactive || !wrapRef.current) return;
        const rect = wrapRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        setTilt({
            rx: -(y / (rect.height / 2)) * 16,
            ry:  (x / (rect.width  / 2)) * 16,
        });
    };

    const handleMouseEnter = () => { if (interactive) setIsHovered(true); };
    const handleMouseLeave = () => { setIsHovered(false); setTilt({ rx: 0, ry: 0 }); };
    const isDark = variant === "dark";

    const hoverTransform = isHovered
        ? `perspective(700px) rotateX(${tilt.rx.toFixed(1)}deg) rotateY(${tilt.ry.toFixed(1)}deg) translateZ(10px) scale(1.04)`
        : undefined;

    const content = (
        <div
            className={clsx("inline-flex items-center select-none group cursor-pointer", s.gap, className)}
            style={{ perspective: "900px" }}
        >
            {/*
              * IMPORTANT: mix-blend-mode="screen" removes dark navy background from the
              * logo image. Dark pixels become transparent, bright cyan/white capsules stay.
              * The parent must be transparent (no bg) for this to work properly.
            */}
            <div
                ref={wrapRef}
                onMouseEnter={handleMouseEnter}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                className={clsx(
                    "relative flex items-center justify-center shrink-0",
                    !isHovered && "animate-eviko-3d"
                )}
                style={{
                    width: `${s.w}px`,
                    height: `${s.h}px`,
                    maxWidth: "100%",
                    maxHeight: "100%",
                    transform: hoverTransform,
                    transition: isHovered
                        ? "transform 0.06s ease-out"
                        : "transform 0.7s cubic-bezier(0.25,0.46,0.45,0.94)",
                    transformStyle: "preserve-3d",
                    willChange: "transform",
                    // isolate stacking context so mix-blend-mode works on the img
                    isolation: "isolate",
                }}
            >
                {/* Logo image — mix-blend-mode:screen removes dark bg, keeps bright capsules */}
                <img
                    src="/eviko-3d-logo.png"
                    alt="EVIKO"
                    className="relative z-10 w-full h-full object-contain"
                    style={{
                        transform: "translateZ(14px)",
                        // screen blend: dark → transparent, cyan/white → vivid
                        mixBlendMode: "screen",
                        // Vivid cyan-electric neon glow
                        filter: [
                            "drop-shadow(0 0 6px rgba(0,220,255,1.0))",
                            "drop-shadow(0 0 14px rgba(0,180,255,0.8))",
                            "drop-shadow(0 4px 20px rgba(0,120,255,0.55))",
                            // Hue-rotate to push towards cyan-blue
                            "hue-rotate(10deg)",
                            "saturate(1.4)",
                            "brightness(1.15)",
                        ].join(" "),
                        transition: "filter 0.25s ease",
                    }}
                    draggable={false}
                />
                {/* Subtle pulse glow — tight, under the logo */}
                <div
                    className="absolute pointer-events-none animate-eviko-glow"
                    style={{
                        bottom: "-8px",
                        left: "10%",
                        right: "10%",
                        height: "12px",
                        background: "radial-gradient(ellipse at center, rgba(0,200,255,0.7) 0%, transparent 70%)",
                        filter: "blur(6px)",
                    }}
                />
                {/* Glare shine sweep */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
                    <div
                        className="h-full animate-eviko-shine pointer-events-none"
                        style={{
                            width: "55%",
                            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent)",
                            transform: "skewX(-20deg)",
                        }}
                    />
                </div>
            </div>

            {/* Optional wordmark — off by default */}
            {showText && (
                <div className="flex items-baseline leading-none">
                    <span
                        className={clsx("font-black tracking-tight", s.text, isDark ? "text-white" : "text-slate-900")}
                        style={{ letterSpacing: "-0.04em" }}
                    >
                        EVI
                        <span className={clsx(
                            "text-transparent bg-clip-text",
                            isDark
                                ? "bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-400"
                                : "bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-500"
                        )}>
                            KO
                        </span>
                    </span>
                    {subtitle && (
                        <span
                            className={clsx(
                                "font-black tracking-wider uppercase ml-1.5 px-1.5 py-0.5 rounded-md",
                                s.sub,
                                isDark
                                    ? "bg-white/10 text-cyan-300 border border-white/10"
                                    : "bg-blue-50 text-blue-700 border border-blue-200/60"
                            )}
                            style={{ letterSpacing: "0.05em" }}
                        >
                            {subtitle}
                        </span>
                    )}
                </div>
            )}
        </div>
    );

    if (href) {
        return (
            <Link href={href} className="inline-flex items-center no-underline">
                {content}
            </Link>
        );
    }
    return content;
}