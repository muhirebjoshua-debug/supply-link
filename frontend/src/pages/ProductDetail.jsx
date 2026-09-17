import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useCurrency } from "../contexts/CurrencyContext";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";
import { Star, ShoppingCart, MapPin, Package, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";

export default function ProductDetail() {
    const { id } = useParams();
    const { format } = useCurrency();
    const { add } = useCart();
    const { user } = useAuth();
    const nav = useNavigate();
    const [p, setP] = useState(null);
    const [qty, setQty] = useState(1);
    const [reviews, setReviews] = useState([]);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState("");
    const [messageText, setMessageText] = useState("");

    useEffect(() => {
        (async () => {
            const { data } = await api.get(`/products/${id}`);
            setP(data.data);
        })();
        api.get(`/reviews/product/${id}`).then(({ data }) => setReviews(data.data || []));
    }, [id]);

    const submitReview = async (e) => {
        e.preventDefault();
        try {
            await api.post("/reviews", { product_id: id, rating, comment });
            const { data } = await api.get(`/reviews/product/${id}`);
            setReviews(data.data || []);
            setComment("");
            toast.success("Review submitted");
        } catch (e) {
            toast.error(e.response?.data?.detail || "Could not submit");
        }
    };

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!user) return nav("/login");
        try {
            await api.post("/messages", {
                recipient_id: p.supplier_id,
                content: messageText,
                product_id: p.id,
            });
            setMessageText("");
            toast.success("Message sent");
        } catch (e) {
            toast.error(e.response?.data?.detail || "Failed");
        }
    };

    if (!p) return null;

    return (
        <div className="bg-[#FAFAF7] min-h-screen">
            <Navbar />
            <div className="container-app py-10">
                <Link to="/products" className="text-sm text-[#5C6661] hover:text-[#C8553D]">
                    ← Back to products
                </Link>
                <div className="grid md:grid-cols-2 gap-12 mt-4">
                    <div>
                        <div className="aspect-square bg-white border border-[#E5E7E3] rounded-xl overflow-hidden">
                            {p.images?.[0] && (
                                <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                            )}
                        </div>
                    </div>
                    <div>
                        <div className="overline mb-2">{p.category_name}</div>
                        <h1 className="font-display text-3xl md:text-4xl font-black tracking-tight">{p.name}</h1>
                        <div className="mt-2 text-[#5C6661] flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{p.location}</span>
                            <span className="flex items-center gap-1"><Package className="w-4 h-4" />{p.stock} in stock</span>
                            {p.avg_rating > 0 && (
                                <span className="flex items-center gap-1">
                                    <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
                                    {p.avg_rating} ({p.review_count})
                                </span>
                            )}
                        </div>
                        <p className="mt-4 text-[#5C6661] leading-relaxed" data-testid="product-description">
                            {p.description}
                        </p>
                        <div className="mt-6 flex items-end gap-3">
                            <div className="font-display text-4xl font-black text-[#2A4740]">
                                {format(p.selling_price_rwf)}
                            </div>
                            <div className="text-sm text-[#5C6661] pb-1">per unit</div>
                        </div>
                        <div className="mt-2 text-sm text-[#5C6661]">
                            Supplier: <span className="font-medium text-[#121212]">{p.supplier_name}</span>
                        </div>

                        <div className="mt-6 flex items-center gap-3">
                            <div className="flex items-center border border-[#CFD3CE] rounded-lg">
                                <button onClick={() => setQty(Math.max(1, qty - 1))} data-testid="qty-minus" className="px-3 py-2">−</button>
                                <input type="number" value={qty} onChange={(e) => setQty(Math.max(1, +e.target.value || 1))} data-testid="qty-input" className="w-14 text-center bg-transparent" />
                                <button onClick={() => setQty(qty + 1)} data-testid="qty-plus" className="px-3 py-2">+</button>
                            </div>
                            <button
                                onClick={() => { add(p, qty); toast.success("Added to cart"); }}
                                disabled={p.stock <= 0}
                                className="btn-primary"
                                data-testid="pd-add-to-cart"
                            >
                                <ShoppingCart className="w-4 h-4" /> Add to cart
                            </button>
                            <button
                                onClick={() => { add(p, qty); nav("/checkout"); }}
                                disabled={p.stock <= 0}
                                className="btn-secondary"
                                data-testid="pd-buy-now"
                            >
                                Buy now
                            </button>
                        </div>

                        {user && user.role === "buyer" && (
                            <form onSubmit={sendMessage} className="mt-8 bg-white border border-[#E5E7E3] rounded-xl p-4">
                                <div className="flex items-center gap-2 font-medium text-sm mb-2">
                                    <MessageCircle className="w-4 h-4" /> Message the supplier
                                </div>
                                <div className="flex gap-2">
                                    <input
                                        value={messageText}
                                        onChange={(e) => setMessageText(e.target.value)}
                                        placeholder="Ask about bulk discount, delivery…"
                                        data-testid="pd-message-input"
                                        className="flex-1 border border-[#CFD3CE] rounded-lg px-3 py-2 text-sm"
                                        required
                                    />
                                    <button type="submit" className="btn-primary text-sm" data-testid="pd-message-send">
                                        <Send className="w-4 h-4" />
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>

                <section className="mt-16 grid md:grid-cols-2 gap-8">
                    <div>
                        <h2 className="font-display text-2xl font-black mb-4">Reviews</h2>
                        {reviews.length === 0 && <div className="text-sm text-[#5C6661]">No reviews yet.</div>}
                        <div className="space-y-3">
                            {reviews.map((r) => (
                                <div key={r.id} className="bg-white border border-[#E5E7E3] rounded-lg p-4">
                                    <div className="flex items-center gap-2">
                                        <div className="flex">
                                            {Array.from({ length: 5 }).map((_, i) => (
                                                <Star key={i} className={`w-4 h-4 ${i < r.rating ? "fill-[#F59E0B] text-[#F59E0B]" : "text-[#CFD3CE]"}`} />
                                            ))}
                                        </div>
                                        <span className="font-medium text-sm">{r.buyer_name}</span>
                                    </div>
                                    <p className="text-sm mt-1 text-[#5C6661]">{r.comment}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                    {user?.role === "buyer" && (
                        <form onSubmit={submitReview} className="bg-white border border-[#E5E7E3] rounded-xl p-5">
                            <h3 className="font-display text-lg font-bold mb-3">Leave a review</h3>
                            <div className="flex gap-1 mb-3">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <button type="button" key={i} onClick={() => setRating(i + 1)} data-testid={`rating-${i + 1}`}>
                                        <Star className={`w-6 h-6 ${i < rating ? "fill-[#F59E0B] text-[#F59E0B]" : "text-[#CFD3CE]"}`} />
                                    </button>
                                ))}
                            </div>
                            <textarea
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder="Your experience…"
                                className="w-full border border-[#CFD3CE] rounded-lg px-3 py-2 text-sm"
                                rows={3}
                                data-testid="review-comment"
                            />
                            <button className="btn-primary mt-3" type="submit" data-testid="review-submit">Submit review</button>
                            <p className="text-xs text-[#5C6661] mt-2">You can only review products you have purchased.</p>
                        </form>
                    )}
                </section>
            </div>
            <Footer />
        </div>
    );
}
