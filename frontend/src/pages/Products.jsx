import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ProductCard from "../components/ProductCard";
import { Search, SlidersHorizontal } from "lucide-react";

export default function Products() {
    const [sp, setSp] = useSearchParams();
    const [items, setItems] = useState([]);
    const [cats, setCats] = useState([]);
    const [q, setQ] = useState(sp.get("q") || "");
    const [cat, setCat] = useState(sp.get("category_id") || "");
    const [minP, setMinP] = useState(sp.get("min_price") || "");
    const [maxP, setMaxP] = useState(sp.get("max_price") || "");
    const [inStock, setInStock] = useState(sp.get("in_stock") === "1");
    const [location, setLocation] = useState(sp.get("location") || "");
    const [loading, setLoading] = useState(false);

    const fetchProducts = async () => {
        setLoading(true);
        const params = {};
        if (q) params.q = q;
        if (cat) params.category_id = cat;
        if (minP) params.min_price = minP;
        if (maxP) params.max_price = maxP;
        if (inStock) params.in_stock = true;
        if (location) params.location = location;
        try {
            const { data } = await api.get("/products", { params });
            setItems(data.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        api.get("/categories").then(({ data }) => setCats(data.data || []));
    }, []);

    useEffect(() => {
        fetchProducts();
        const n = {};
        if (q) n.q = q;
        if (cat) n.category_id = cat;
        if (minP) n.min_price = minP;
        if (maxP) n.max_price = maxP;
        if (inStock) n.in_stock = "1";
        if (location) n.location = location;
        setSp(n, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q, cat, minP, maxP, inStock, location]);

    return (
        <div className="bg-[#FAFAF7] min-h-screen">
            <Navbar />
            <section className="container-app py-10">
                <div className="overline mb-2">Marketplace</div>
                <h1 className="font-display text-4xl md:text-5xl font-black tracking-tighter">
                    Browse products
                </h1>
                <div className="grid lg:grid-cols-[260px_1fr] gap-8 mt-8">
                    <aside className="space-y-5 bg-white border border-[#E5E7E3] rounded-xl p-5 h-max">
                        <div className="flex items-center gap-2 font-display font-bold">
                            <SlidersHorizontal className="w-4 h-4" /> Filters
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-[#5C6661] uppercase tracking-wider mb-1 block">Search</label>
                            <div className="relative">
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C6661]" />
                                <input
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Keyword…"
                                    data-testid="filter-search"
                                    className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg pl-9 pr-3 py-2 text-sm"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-[#5C6661] uppercase tracking-wider mb-1 block">Category</label>
                            <select
                                value={cat}
                                onChange={(e) => setCat(e.target.value)}
                                data-testid="filter-category"
                                className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-3 py-2 text-sm"
                            >
                                <option value="">All categories</option>
                                {cats.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-[#5C6661] uppercase tracking-wider mb-1 block">Price RWF</label>
                            <div className="flex gap-2">
                                <input value={minP} onChange={(e) => setMinP(e.target.value)} placeholder="Min" data-testid="filter-minprice" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-3 py-2 text-sm" />
                                <input value={maxP} onChange={(e) => setMaxP(e.target.value)} placeholder="Max" data-testid="filter-maxprice" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-3 py-2 text-sm" />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-[#5C6661] uppercase tracking-wider mb-1 block">Location</label>
                            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Kigali, Musanze…" data-testid="filter-location" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-3 py-2 text-sm" />
                        </div>
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} data-testid="filter-instock" />
                            In stock only
                        </label>
                        <button onClick={() => { setQ(""); setCat(""); setMinP(""); setMaxP(""); setInStock(false); setLocation(""); }} className="btn-ghost w-full text-sm" data-testid="filter-clear">
                            Clear filters
                        </button>
                    </aside>
                    <div>
                        <div className="text-sm text-[#5C6661] mb-4" data-testid="products-count">
                            {loading ? "Loading…" : `${items.length} products`}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                            {items.map((p) => (
                                <ProductCard key={p.id} p={p} />
                            ))}
                        </div>
                        {!loading && items.length === 0 && (
                            <div className="text-center py-20 text-[#5C6661]">
                                No products match your filters.
                            </div>
                        )}
                    </div>
                </div>
            </section>
            <Footer />
        </div>
    );
}
