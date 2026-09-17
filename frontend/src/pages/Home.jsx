import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Marquee from "react-fast-marquee";
import {
    ArrowRight,
    Sparkles,
    Sprout,
    Hammer,
    Utensils,
    Cpu,
    House,
    Shirt,
    Coffee,
    Wrench,
} from "lucide-react";
import { api } from "../lib/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ProductCard from "../components/ProductCard";
import HeroVideo from "../components/HeroVideo";
import { useI18n } from "../contexts/I18nContext";

const CAT_ICON = {
    Agriculture: Sprout,
    "Building Materials": Hammer,
    "Food & Beverage": Utensils,
    Electronics: Cpu,
    Household: House,
    Textiles: Shirt,
    "Coffee & Tea": Coffee,
    "Industrial Equipment": Wrench,
};

export default function Home() {
    const { t } = useI18n();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        (async () => {
            const [pr, cr] = await Promise.all([
                api.get("/products"),
                api.get("/categories"),
            ]);
            setProducts((pr.data.data || []).slice(0, 8));
            setCategories(cr.data.data || []);
        })();
    }, []);

    return (
        <div className="bg-[#FAFAF7]">
            <Navbar />

            {/* HERO (isolated, visual-only component) */}
            <HeroVideo />

            {/* Trust strip */}
            <section className="border-y border-[#E5E7E3] bg-white py-5">
                <Marquee speed={40} gradient gradientColor={[255, 255, 255]}>
                    <div className="flex items-center gap-12 px-12 text-[#5C6661] font-display font-bold text-lg">
                        <span>Cimerwa</span><span>•</span>
                        <span>Inyange Industries</span><span>•</span>
                        <span>Bralirwa</span><span>•</span>
                        <span>AZAM</span><span>•</span>
                        <span>BK Group</span><span>•</span>
                        <span>Equity Bank</span><span>•</span>
                        <span>MTN Rwanda</span><span>•</span>
                        <span>Airtel Rwanda</span><span>•</span>
                        <span>Kigali Heights</span><span>•</span>
                    </div>
                </Marquee>
            </section>

            {/* CATEGORIES */}
            <section className="container-app py-20">
                <div className="flex items-end justify-between mb-8">
                    <div>
                        <div className="overline mb-2">{t("categories")}</div>
                        <h2 className="font-display text-3xl md:text-4xl font-black tracking-tight">
                            Shop by category
                        </h2>
                    </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    {categories.map((c) => {
                        const Ico = CAT_ICON[c.name] || Sparkles;
                        return (
                            <Link
                                key={c.id}
                                to={`/products?category_id=${c.id}`}
                                className="group bg-white border border-[#E5E7E3] rounded-xl p-5 hover:border-[#C8553D] hover:-translate-y-0.5 transition-all"
                                data-testid={`category-${c.name}`}
                            >
                                <Ico className="w-6 h-6 text-[#C8553D] mb-3" strokeWidth={1.5} />
                                <div className="font-display font-bold">{c.name}</div>
                                <div className="text-xs text-[#5C6661] line-clamp-2 mt-1">
                                    {c.description}
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </section>

            {/* FEATURED */}
            <section className="container-app py-10">
                <div className="flex items-end justify-between mb-8">
                    <div>
                        <div className="overline mb-2">{t("featured")}</div>
                        <h2 className="font-display text-3xl md:text-4xl font-black tracking-tight">
                            Fresh at wholesale
                        </h2>
                    </div>
                    <Link to="/products" className="btn-ghost text-sm" data-testid="view-all-products">
                        View all <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {products.map((p) => (
                        <ProductCard key={p.id} p={p} />
                    ))}
                </div>
            </section>

            {/* HOW IT WORKS */}
            <section className="container-app py-24">
                <div className="overline mb-2">{t("how")}</div>
                <h2 className="font-display text-3xl md:text-4xl font-black tracking-tight mb-10">
                    A smarter supply chain, in three steps
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        { n: "01", t: "Browse & Compare", d: "Discover wholesale products from verified local suppliers. Filter by price, stock and location." },
                        { n: "02", t: "Pay with MoMo or Airtel", d: "Checkout in minutes. Your payment is held securely until your order is confirmed." },
                        { n: "03", t: "Track & Receive", d: "We assign the delivery, keep you posted at every step and hand over directly to your shop." },
                    ].map((s) => (
                        <div key={s.n} className="bg-white border border-[#E5E7E3] rounded-xl p-8">
                            <div className="font-display text-5xl font-black text-[#C8553D]">{s.n}</div>
                            <div className="font-display text-xl font-bold mt-4">{s.t}</div>
                            <p className="text-[#5C6661] mt-2 leading-relaxed text-sm">{s.d}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* CTA */}
            <section className="container-app pb-24">
                <div className="bg-[#2A4740] rounded-2xl p-10 md:p-16 text-white relative overflow-hidden">
                    <div className="absolute -right-10 -bottom-10 w-64 h-64 rounded-full bg-[#C8553D]/20 blur-3xl" />
                    <div className="relative max-w-2xl">
                        <div className="overline text-white/60 mb-3">For suppliers</div>
                        <h3 className="font-display text-3xl md:text-4xl font-black leading-tight">
                            Reach thousands of buyers across Rwanda.
                        </h3>
                        <p className="text-white/80 mt-3 max-w-lg">
                            We handle storefront, payments and delivery. You focus on supply.
                        </p>
                        <Link to="/register?role=supplier" className="btn-primary mt-6" data-testid="cta-become-supplier">
                            Become a supplier <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>
            </section>

            <Footer />
        </div>
    );
}
