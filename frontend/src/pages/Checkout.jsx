import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useCart } from "../contexts/CartContext";
import { useCurrency } from "../contexts/CurrencyContext";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { toast } from "sonner";
import { CheckCircle2, Phone, ShieldCheck } from "lucide-react";

export default function Checkout() {
    const { items, total, clear } = useCart();
    const { format } = useCurrency();
    const { user } = useAuth();
    const nav = useNavigate();

    const [step, setStep] = useState(1); // 1 = details, 2 = pay, 3 = done
    const [form, setForm] = useState({
        delivery_address: "",
        delivery_phone: user?.phone || "",
        delivery_slot: "",
        payment_method: "mtn_momo",
        payment_phone: user?.phone || "",
        notes: "",
    });
    const [order, setOrder] = useState(null);
    const [payment, setPayment] = useState(null);
    const [otp, setOtp] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const setField = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const placeOrder = async (e) => {
        e.preventDefault();
        if (items.length === 0) return toast.error("Cart is empty");
        setSubmitting(true);
        try {
            const payload = {
                items: items.map((it) => ({ product_id: it.id, quantity: it.quantity })),
                ...form,
            };
            const { data } = await api.post("/orders", payload);
            setOrder(data.data);
            const { data: pd } = await api.get(`/payments/order/${data.data.id}`);
            setPayment(pd.data);
            setStep(2);
        } catch (err) {
            toast.error(err.response?.data?.detail || "Could not place order");
        } finally {
            setSubmitting(false);
        }
    };

    const confirmPay = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const { data } = await api.post(`/payments/${payment.id}/confirm`, { otp });
            setPayment(data.data);
            if (data.data.status === "success") {
                clear();
                setStep(3);
                toast.success("Payment confirmed!");
            } else {
                toast.error("Payment failed. Try again with correct OTP.");
            }
        } catch (err) {
            toast.error(err.response?.data?.detail || "Error");
        } finally {
            setSubmitting(false);
        }
    };

    const retry = async () => {
        const { data } = await api.post(`/payments/${payment.id}/retry`);
        setPayment(data.data);
        setOtp("");
    };

    return (
        <div className="bg-[#FAFAF7] min-h-screen">
            <Navbar />
            <div className="container-app py-10 max-w-4xl">
                <h1 className="font-display text-4xl font-black tracking-tighter mb-2">Checkout</h1>
                <div className="flex items-center gap-3 text-sm text-[#5C6661] mb-8">
                    <span className={step >= 1 ? "text-[#C8553D] font-bold" : ""}>1. Details</span>
                    <span>/</span>
                    <span className={step >= 2 ? "text-[#C8553D] font-bold" : ""}>2. Payment</span>
                    <span>/</span>
                    <span className={step >= 3 ? "text-[#C8553D] font-bold" : ""}>3. Confirmation</span>
                </div>

                {step === 1 && (
                    <form onSubmit={placeOrder} className="grid md:grid-cols-[1fr_340px] gap-8">
                        <div className="bg-white border border-[#E5E7E3] rounded-xl p-6 space-y-4">
                            <h2 className="font-display text-xl font-black">Delivery details</h2>
                            <input required placeholder="Delivery address" value={form.delivery_address} onChange={setField("delivery_address")} data-testid="co-address" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                            <div className="grid grid-cols-2 gap-3">
                                <input required placeholder="Delivery phone" value={form.delivery_phone} onChange={setField("delivery_phone")} data-testid="co-phone" className="border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                                <input type="datetime-local" value={form.delivery_slot} onChange={setField("delivery_slot")} data-testid="co-slot" className="border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                            </div>
                            <textarea placeholder="Delivery notes (optional)" value={form.notes} onChange={setField("notes")} rows={2} className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />

                            <h2 className="font-display text-xl font-black pt-4 border-t border-[#E5E7E3]">Payment method</h2>
                            <div className="grid grid-cols-2 gap-3">
                                <button type="button" onClick={() => setForm({ ...form, payment_method: "mtn_momo" })} data-testid="co-pay-momo" className={`border rounded-lg p-4 text-left ${form.payment_method === "mtn_momo" ? "border-[#F59E0B] bg-[#F59E0B]/10" : "border-[#CFD3CE]"}`}>
                                    <div className="font-display font-bold">MTN MoMo</div>
                                    <div className="text-xs text-[#5C6661]">Pay via MTN Mobile Money</div>
                                </button>
                                <button type="button" onClick={() => setForm({ ...form, payment_method: "airtel_money" })} data-testid="co-pay-airtel" className={`border rounded-lg p-4 text-left ${form.payment_method === "airtel_money" ? "border-[#EF4444] bg-[#EF4444]/10" : "border-[#CFD3CE]"}`}>
                                    <div className="font-display font-bold">Airtel Money</div>
                                    <div className="text-xs text-[#5C6661]">Pay via Airtel Money</div>
                                </button>
                            </div>
                            <input required placeholder="Payment phone (+2507…)" value={form.payment_phone} onChange={setField("payment_phone")} data-testid="co-paymentphone" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                            <button type="submit" disabled={submitting} data-testid="co-place-order" className="btn-primary w-full py-3">
                                {submitting ? "Placing order…" : "Place order"}
                            </button>
                        </div>
                        <aside className="bg-white border border-[#E5E7E3] rounded-xl p-6 h-max">
                            <div className="font-display text-lg font-black mb-3">Your order</div>
                            <div className="space-y-2 text-sm">
                                {items.map((it) => (
                                    <div key={it.id} className="flex justify-between">
                                        <span className="truncate pr-2">{it.name} × {it.quantity}</span>
                                        <span>{format(it.price_rwf * it.quantity)}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="border-t border-[#E5E7E3] mt-4 pt-4 flex justify-between font-display text-xl font-black">
                                <span>Total</span><span>{format(total)}</span>
                            </div>
                            <div className="mt-4 text-xs text-[#5C6661] flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4" /> Secured by SupplyLink Escrow
                            </div>
                        </aside>
                    </form>
                )}

                {step === 2 && payment && (
                    <form onSubmit={confirmPay} className="bg-white border border-[#E5E7E3] rounded-xl p-8 max-w-xl">
                        <div className="flex items-center gap-3 mb-4">
                            <Phone className="w-6 h-6 text-[#C8553D]" />
                            <h2 className="font-display text-2xl font-black">Confirm payment</h2>
                        </div>
                        <p className="text-[#5C6661] text-sm">
                            A {form.payment_method === "mtn_momo" ? "MTN MoMo" : "Airtel Money"} payment request for{" "}
                            <b>{format(order.total_rwf)}</b> was sent to <b>{form.payment_phone}</b>.
                        </p>
                        <p className="text-xs text-[#5C6661] mt-1">
                            Transaction ID: <b>{payment.transaction_id}</b> · Status:{" "}
                            <span className={payment.status === "success" ? "text-[#22C55E]" : payment.status === "failed" ? "text-[#EF4444]" : "text-[#F59E0B]"}>
                                {payment.status}
                            </span>
                        </p>
                        <div className="mt-6">
                            <label className="text-sm font-medium mb-1 block">Enter the OTP from your phone</label>
                            <input
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                placeholder="Demo: 123456"
                                data-testid="co-otp"
                                className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-3 text-lg tracking-widest text-center"
                            />
                        </div>
                        <div className="flex gap-3 mt-5">
                            <button type="submit" disabled={submitting || payment.status === "success"} data-testid="co-confirm-otp" className="btn-primary flex-1 py-3">
                                {submitting ? "Verifying…" : "Confirm payment"}
                            </button>
                            {payment.status === "failed" && (
                                <button type="button" onClick={retry} className="btn-ghost" data-testid="co-retry">
                                    Retry
                                </button>
                            )}
                        </div>
                    </form>
                )}

                {step === 3 && order && (
                    <div className="bg-white border border-[#E5E7E3] rounded-xl p-10 text-center">
                        <CheckCircle2 className="w-16 h-16 mx-auto text-[#22C55E]" />
                        <h2 className="font-display text-3xl font-black mt-4">Order confirmed!</h2>
                        <p className="text-[#5C6661] mt-2 max-w-md mx-auto">
                            We received your payment. Your order <b>#{order.id.slice(0, 8)}</b> is being prepared. Track it in your dashboard.
                        </p>
                        <div className="mt-6 flex gap-3 justify-center">
                            <button onClick={() => nav("/buyer")} className="btn-primary" data-testid="co-view-orders">Go to dashboard</button>
                            <button onClick={() => nav("/products")} className="btn-ghost">Continue shopping</button>
                        </div>
                    </div>
                )}
            </div>
            <Footer />
        </div>
    );
}
