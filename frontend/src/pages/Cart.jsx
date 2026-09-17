import React from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useCart } from "../contexts/CartContext";
import { useCurrency } from "../contexts/CurrencyContext";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";

export default function Cart() {
    const { items, update, remove, total, count } = useCart();
    const { format } = useCurrency();
    const nav = useNavigate();

    return (
        <div className="bg-[#FAFAF7] min-h-screen">
            <Navbar />
            <div className="container-app py-12">
                <h1 className="font-display text-4xl font-black tracking-tighter mb-2">Your cart</h1>
                <p className="text-[#5C6661] mb-8">{count} item{count !== 1 && "s"}</p>
                {items.length === 0 ? (
                    <div className="bg-white border border-[#E5E7E3] rounded-xl p-12 text-center">
                        <ShoppingBag className="w-10 h-10 mx-auto text-[#CFD3CE] mb-3" />
                        <div className="font-display text-xl font-bold">Cart is empty</div>
                        <p className="text-[#5C6661] text-sm mt-1 mb-6">Start browsing wholesale products.</p>
                        <Link to="/products" className="btn-primary">Browse products</Link>
                    </div>
                ) : (
                    <div className="grid lg:grid-cols-[1fr_360px] gap-8">
                        <div className="space-y-3">
                            {items.map((it) => (
                                <div key={it.id} data-testid={`cart-item-${it.id}`} className="bg-white border border-[#E5E7E3] rounded-xl p-4 flex gap-4 items-center">
                                    <img src={it.image} alt={it.name} className="w-20 h-20 rounded-lg object-cover bg-[#F3F4F1]" />
                                    <div className="flex-1">
                                        <div className="font-display font-bold">{it.name}</div>
                                        <div className="text-sm text-[#5C6661]">{format(it.price_rwf)} each</div>
                                    </div>
                                    <div className="flex items-center border border-[#CFD3CE] rounded-lg">
                                        <button onClick={() => update(it.id, it.quantity - 1)} className="px-2 py-1"><Minus className="w-4 h-4" /></button>
                                        <span className="px-3 text-sm" data-testid={`cart-qty-${it.id}`}>{it.quantity}</span>
                                        <button onClick={() => update(it.id, it.quantity + 1)} className="px-2 py-1"><Plus className="w-4 h-4" /></button>
                                    </div>
                                    <div className="w-28 text-right font-display font-bold">
                                        {format(it.price_rwf * it.quantity)}
                                    </div>
                                    <button onClick={() => remove(it.id)} data-testid={`cart-remove-${it.id}`} className="text-[#5C6661] hover:text-[#EF4444]">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                        <aside className="bg-white border border-[#E5E7E3] rounded-xl p-6 h-max">
                            <div className="font-display text-xl font-black mb-4">Order summary</div>
                            <div className="flex justify-between text-sm mb-2">
                                <span>Subtotal</span><span data-testid="cart-subtotal">{format(total)}</span>
                            </div>
                            <div className="flex justify-between text-sm mb-4">
                                <span>Delivery</span><span className="text-[#5C6661]">Calculated at checkout</span>
                            </div>
                            <div className="flex justify-between font-display text-xl font-black border-t border-[#E5E7E3] pt-4">
                                <span>Total</span><span>{format(total)}</span>
                            </div>
                            <button onClick={() => nav("/checkout")} className="btn-primary w-full mt-4" data-testid="cart-checkout">
                                Proceed to checkout
                            </button>
                        </aside>
                    </div>
                )}
            </div>
            <Footer />
        </div>
    );
}
