import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, Truck, Wallet } from "lucide-react";
import { useI18n } from "../contexts/I18nContext";

/**
 * HeroVideo — Isolated, self-contained hero section for the marketplace landing.
 *
 * Visual only. Does NOT talk to backend, auth, payments, or orders.
 * Strategy:
 *  - Desktop (>= 768px): autoplay, muted, looping MP4 with multiple sources
 *    and a high-quality poster so something is visible instantly.
 *  - Mobile (< 768px): uses a static image instead of the video for bandwidth.
 *  - If the video fails to load at any point, we fall back to the poster image
 *    so the hero never looks broken.
 */

const VIDEO_SOURCES = [
    // Primary: hands exchanging money — direct match for "people exchanging money for goods"
    "https://videos.pexels.com/video-files/6693623/6693623-uhd_2560_1440_25fps.mp4",
    // Fallback 1: HD version of the same shot
    "https://videos.pexels.com/video-files/6693623/6693623-hd_1920_1080_25fps.mp4",
    // Fallback 2: African market vendor holding cash (Nigerian / Bariga market)
    "https://videos.pexels.com/video-files/27165162/12087881_640_360_25fps.mp4",
    // Fallback 3: market woman counting cash outdoors (Lagos)
    "https://videos.pexels.com/video-files/37080143/15708446_640_360_60fps.mp4",
];

const DESKTOP_POSTER =
    "https://images.pexels.com/videos/27165162/abuja-market-african-market-bariga-market-business-woman-27165162.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=1080&w=1920";

// Mobile fallback: African market transaction with visible produce
const MOBILE_FALLBACK =
    "https://images.pexels.com/videos/37080143/counting-money-lagos-market-marina-market-market-woman-37080143.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=1280&w=960";

function useIsMobile(breakpoint = 768) {
    const [isMobile, setIsMobile] = useState(() =>
        typeof window !== "undefined" ? window.innerWidth < breakpoint : false
    );
    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < breakpoint);
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, [breakpoint]);
    return isMobile;
}

export default function HeroVideo() {
    const { t } = useI18n();
    const isMobile = useIsMobile();
    const videoRef = useRef(null);
    const [videoFailed, setVideoFailed] = useState(false);

    useEffect(() => {
        if (isMobile) return;
        const v = videoRef.current;
        if (!v) return;
        // Some mobile browsers still need a kick even for muted autoplay.
        const play = () => v.play().catch(() => {});
        play();
    }, [isMobile]);

    return (
        <section
            data-testid="hero-video-section"
            className="relative overflow-hidden hero-noise"
            aria-label="SupplyLink hero"
        >
            {/* Media layer */}
            {isMobile || videoFailed ? (
                <img
                    data-testid="hero-mobile-fallback"
                    src={isMobile ? MOBILE_FALLBACK : DESKTOP_POSTER}
                    alt="African market business transaction"
                    loading="eager"
                    className="absolute inset-0 w-full h-full object-cover"
                />
            ) : (
                <video
                    ref={videoRef}
                    data-testid="hero-video"
                    className="absolute inset-0 w-full h-full object-cover"
                    poster={DESKTOP_POSTER}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onError={() => setVideoFailed(true)}
                    aria-hidden
                >
                    {VIDEO_SOURCES.map((src) => (
                        <source key={src} src={src} type="video/mp4" />
                    ))}
                </video>
            )}

            {/* Overlay gradients: warm left-leaning, deep on right for text contrast */}
            <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-br from-black/75 via-black/55 to-[#2A4740]/70"
            />
            <div
                aria-hidden
                className="absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-black/60 to-transparent hidden md:block"
            />

            {/* Content */}
            <div className="relative container-app py-24 md:py-36 text-white">
                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, ease: [0.2, 0.65, 0.3, 0.9] }}
                    className="max-w-3xl"
                >
                    <div className="overline text-white/75 mb-6" data-testid="hero-tag">
                        {t("hero_tag")}
                    </div>

                    <h1
                        data-testid="hero-title"
                        className="font-display text-4xl sm:text-5xl lg:text-7xl font-black leading-[0.95] tracking-tighter"
                    >
                        Smart Supply. Better Prices. Faster Delivery.
                    </h1>

                    <p
                        data-testid="hero-subtitle"
                        className="mt-6 text-lg md:text-xl text-white/85 max-w-xl leading-relaxed"
                    >
                        Connect with trusted suppliers and grow your business.
                    </p>

                    <div className="mt-10 flex flex-wrap gap-3">
                        <Link
                            to="/products"
                            className="btn-primary text-base px-7 py-3.5"
                            data-testid="hero-cta-start"
                        >
                            Start Ordering <ArrowRight className="w-4 h-4" />
                        </Link>
                        <Link
                            to="/register?role=supplier"
                            className="btn-ghost !border-white/40 !text-white hover:!bg-white/10 text-base px-7 py-3.5"
                            data-testid="hero-cta-supplier"
                        >
                            Become a Supplier
                        </Link>
                    </div>

                    <div className="mt-12 flex flex-wrap items-center gap-6 text-sm text-white/70">
                        <span className="flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4" strokeWidth={1.5} /> Verified suppliers
                        </span>
                        <span className="flex items-center gap-2">
                            <Wallet className="w-4 h-4" strokeWidth={1.5} /> MoMo &amp; Airtel
                        </span>
                        <span className="flex items-center gap-2">
                            <Truck className="w-4 h-4" strokeWidth={1.5} /> Tracked delivery
                        </span>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
