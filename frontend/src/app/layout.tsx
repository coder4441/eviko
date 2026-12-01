import type { Metadata } from "next";
import "./globals.css";
import { LangProvider } from "@/lib/LangContext";
import { ThemeProvider } from "@/lib/LangContext";
import QueryProvider from "./QueryProvider";
import GlobalAudio from "@/components/GlobalAudio";
import AIChatWidget from "@/components/AIChatWidget";


export const metadata: Metadata = {
    title: "EVIKO – Restoran va Kafe uchun POS & ERP Tizimi",
    description: "EVIKO — O'zbekistondagi restoran, kafe va mehmonxonalar uchun eng qulay POS va ERP tizimi. Buyurtma boshqaruvi, ombor, moliya va xodimlar hisobi bir joyda.",
    keywords: [
        "POS tizimi", "ERP tizimi", "restoran dasturi", "kafe boshqaruvi",
        "savdo tizimi", "EVIKO", "O'zbekiston POS", "ombor boshqaruvi",
        "moliya hisobi", "buyurtma tizimi", "restaurant software", "uzbekistan pos",
    ],
    authors: [{ name: "EVIKO", url: "https://eviko.uz" }],
    creator: "EVIKO",
    publisher: "EVIKO",
    manifest: "/manifest.json", // standart manifest; /mobile/waiter route'i o'zinikiga override qiladi
    metadataBase: new URL("https://eviko.uz"),
    alternates: {
        canonical: "https://eviko.uz",
    },
    openGraph: {
        title: "EVIKO – Restoran va Kafe uchun POS & ERP Tizimi",
        description: "O'zbekistondagi restoran, kafe va mehmonxonalar uchun eng qulay POS va ERP tizimi. Buyurtma boshqaruvi, ombor, moliya va xodimlar hisobi bir joyda.",
        url: "https://eviko.uz",
        siteName: "EVIKO",
        locale: "uz_UZ",
        images: [
            {
                url: "/eviko-3d-logo.png",
                width: 1024,
                height: 1024,
                alt: "EVIKO 3D – POS & ERP Tizimi",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "EVIKO – Restoran va Kafe uchun POS & ERP Tizimi",
        description: "O'zbekistondagi restoran, kafe va mehmonxonalar uchun eng qulay POS va ERP tizimi.",
        images: ["/eviko-3d-logo.png"],
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
        },
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="uz" data-theme="dark" suppressHydrationWarning>
            <head>
                <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
                <meta name="theme-color" content="#050b16" />
                <meta name="mobile-web-app-capable" content="yes" />
                <meta name="apple-mobile-web-app-capable" content="yes" />
                <meta name="apple-mobile-web-app-status-bar-style" content="default" />
                <meta name="apple-mobile-web-app-title" content="EVIKO" />
                {/* Google Fonts: Inter & Manrope */}
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
                <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "SoftwareApplication",
                            "name": "EVIKO",
                            "description": "O'zbekistondagi restoran, kafe va mehmonxonalar uchun POS va ERP tizimi",
                            "url": "https://eviko.uz",
                            "applicationCategory": "BusinessApplication",
                            "operatingSystem": "Web",
                            "inLanguage": "uz",
                            "offers": {
                                "@type": "Offer",
                                "priceCurrency": "UZS",
                                "availability": "https://schema.org/InStock"
                            },
                            "provider": {
                                "@type": "Organization",
                                "name": "EVIKO",
                                "url": "https://eviko.uz"
                            }
                        })
                    }}
                />
                <script
                    dangerouslySetInnerHTML={{
                        __html: `if ('serviceWorker' in navigator) { window.addEventListener('load', function() { try { navigator.serviceWorker.register('/sw.js').then(function(r) { r.update(); }); } catch(e) {} }); }`
                    }}
                />
            </head>
            <body className="min-h-screen antialiased" suppressHydrationWarning>
                <QueryProvider>
                    <ThemeProvider>
                        <LangProvider>
                            <GlobalAudio />
                            {children}
                            <AIChatWidget />
                        </LangProvider>
                    </ThemeProvider>
                </QueryProvider>
            </body>
        </html>
    );
}
