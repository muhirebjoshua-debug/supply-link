import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { formatApiErrorDetail } from "../lib/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { toast } from "sonner";

export default function Register() {
    const { register } = useAuth();
    const nav = useNavigate();
    const [params] = useSearchParams();
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        role: params.get("role") === "supplier" ? "supplier" : "buyer",
        phone: "",
        business_name: "",
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            const u = await register(form);
            toast.success("Welcome to SupplyLink");
            nav(u.role === "supplier" ? "/supplier" : "/buyer");
        } catch (e) {
            setError(formatApiErrorDetail(e.response?.data?.detail) || e.message);
        } finally {
            setLoading(false);
        }
    };

    const setField = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    return (
        <div className="bg-[#FAFAF7] min-h-screen">
            <Navbar />
            <div className="container-app py-16 max-w-2xl">
                <div className="bg-white border border-[#E5E7E3] rounded-xl p-8">
                    <h2 className="font-display text-3xl font-black">Create account</h2>
                    <p className="text-sm text-[#5C6661] mt-1">
                        Already have one?{" "}
                        <Link to="/login" className="text-[#C8553D] font-medium">Sign in</Link>
                    </p>
                    <form onSubmit={submit} className="mt-6 space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setForm({ ...form, role: "buyer" })}
                                data-testid="role-buyer"
                                className={`border rounded-lg p-4 text-left transition-all ${
                                    form.role === "buyer"
                                        ? "border-[#C8553D] bg-[#C8553D]/5"
                                        : "border-[#CFD3CE] hover:border-[#5C6661]"
                                }`}
                            >
                                <div className="font-display font-bold">Buyer</div>
                                <div className="text-xs text-[#5C6661]">I run a shop or business and need supplies.</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => setForm({ ...form, role: "supplier" })}
                                data-testid="role-supplier"
                                className={`border rounded-lg p-4 text-left transition-all ${
                                    form.role === "supplier"
                                        ? "border-[#C8553D] bg-[#C8553D]/5"
                                        : "border-[#CFD3CE] hover:border-[#5C6661]"
                                }`}
                            >
                                <div className="font-display font-bold">Supplier</div>
                                <div className="text-xs text-[#5C6661]">I produce or distribute products wholesale.</div>
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <input required placeholder="Full name" value={form.name} onChange={setField("name")} data-testid="reg-name" className="border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                            <input required placeholder="Phone" value={form.phone} onChange={setField("phone")} data-testid="reg-phone" className="border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                        </div>
                        <input required placeholder="Business name (optional)" value={form.business_name} onChange={setField("business_name")} data-testid="reg-business" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                        <input required type="email" placeholder="Email" value={form.email} onChange={setField("email")} data-testid="reg-email" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                        <input required type="password" placeholder="Password (min 6)" minLength={6} value={form.password} onChange={setField("password")} data-testid="reg-password" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                        {error && (
                            <div data-testid="reg-error" className="text-sm text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/20 rounded-md p-2">
                                {error}
                            </div>
                        )}
                        <button disabled={loading} type="submit" data-testid="reg-submit" className="btn-primary w-full py-3 disabled:opacity-50">
                            {loading ? "Creating account…" : "Create account"}
                        </button>
                    </form>
                </div>
            </div>
            <Footer />
        </div>
    );
}
