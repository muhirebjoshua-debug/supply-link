import React from "react";
import { Link } from "react-router-dom";
import { useCurrency } from "../contexts/CurrencyContext";
import { useCart } from "../contexts/CartContext";
import { Star, Package } from "lucide-react";
import { toast } from "sonner";

export default function ProductCard({ p }) {
    const { format } = useCurrency();
    const { add } = useCart();

    const onAdd = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (p.stock <= 0) {
            toast.error("Out of stock");
            return;
        }
        add(p, 1);
        toast.success(`${p.name} added to cart`);
    };

    return (
        <Link
            to={`/products/${p.id}`}
            className="group block bg-white border border-[#E5E7E3] rounded-xl overflow-hidden hover:-translate-y-1 hover:border-[#CFD3CE] transition-all"
            data-testid={`product-card-${p.id}`}
        >
            <div className="aspect-[4/3] bg-[#F3F4F1] overflow-hidden">
                {p.images?.[0] ? (
                    <img
                        src={p.images[0]}
                        alt={p.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#CFD3CE]">
                        <Package className="w-12 h-12" />
                    </div>
                )}
            </div>
            <div className="p-4">
                <div className="overline mb-1">{p.category_name}</div>
                <div className="font-display font-bold text-lg leading-tight line-clamp-2">
                    {p.name}
                </div>
                <div className="mt-1 text-sm text-[#5C6661]">{p.supplier_name}</div>
                <div className="mt-3 flex items-center justify-between">
                    <div>
                        <div className="font-display font-black text-xl text-[#2A4740]">
                            {format(p.selling_price_rwf)}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#5C6661]">
                            {p.avg_rating > 0 && (
                                <span className="flex items-center gap-1">
                                    <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                                    {p.avg_rating} ({p.review_count})
                                </span>
                            )}
                            <span>{p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}</span>
                        </div>
                    </div>
                    <button
                        onClick={onAdd}
                        disabled={p.stock <= 0}
                        className="btn-primary text-xs px-3 py-2 disabled:opacity-40"
                        data-testid={`add-to-cart-${p.id}`}
                    >
                        Add
                    </button>
                </div>
            </div>
        </Link>
    );
}
