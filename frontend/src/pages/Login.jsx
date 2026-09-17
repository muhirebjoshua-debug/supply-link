import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { formatApiErrorDetail } from "../lib/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { toast } from "sonner";

export default function Login() {
    const { login } = useAuth();
    const nav = useNavigate();
    const loc = useLocation();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const u = await login(email, password);
            toast.success("Welcome back");
            const dest =
                u.role === "admin"
                    ? "/admin"
                    : u.role === "supplier"
                      ? "/supplier"
                      : loc.state?.from || "/buyer";
            nav(dest);
        } catch (e) {
            setError(formatApiErrorDetail(e.response?.data?.detail) || e.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-[#FAFAF7] min-h-screen">
            <Navbar />
            <div className="container-app py-16 grid md:grid-cols-2 gap-12 max-w-5xl">
                <div className="hidden md:block">
                    <div className="overline mb-3">Welcome back</div>
                    <h1 className="font-display text-4xl lg:text-5xl font-black tracking-tighter leading-[0.95]">
                        Your wholesale desk, ready when you are.
                    </h1>
                    <p className="text-[#5C6661] mt-4 leading-relaxed">
                        Track orders, confirm MoMo payments, message suppliers — all in one place.
                    </p>
                    <div className="mt-8 text-sm text-[#5C6661] space-y-1">
                        <div><b>Demo admin:</b> admin@supplylink.rw / Admin@123</div>
                        <div><b>Demo supplier:</b> akagera@supplylink.rw / Supplier@123</div>
                        <div><b>Demo buyer:</b> buyer@supplylink.rw / Buyer@123</div>
                    </div>
                </div>
                <div className="bg-white border border-[#E5E7E3] rounded-xl p-8">
                    <h2 className="font-display text-2xl font-black">Sign in</h2>
                    <p className="text-sm text-[#5C6661] mt-1">
                        New here?{" "}
                        <Link to="/register" className="text-[#C8553D] font-medium">
                            Create an account
                        </Link>
                    </p>
                    <form onSubmit={submit} className="mt-6 space-y-4">
                        <div>
                            <label className="text-sm font-medium mb-1 block">Email</label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                data-testid="login-email"
                                className="w-full border border-[#CFD3CE] rounded-lg px-4 py-2.5 bg-[#F3F4F1] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2A4740]"
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium mb-1 block">Password</label>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                data-testid="login-password"
                                className="w-full border border-[#CFD3CE] rounded-lg px-4 py-2.5 bg-[#F3F4F1] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2A4740]"
                            />
                        </div>
                        {error && (
                            <div data-testid="login-error" className="text-sm text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/20 rounded-md p-2">
                                {error}
                            </div>
                        )}
                        <button
                            type="submit"
                            disabled={loading}
                            data-testid="login-submit"
                            className="btn-primary w-full py-3 disabled:opacity-50"
                        >
                            {loading ? "Signing in…" : "Sign in"}
                        </button>
                        <div className="text-sm text-center">
                            <Link to="/forgot-password" className="text-[#5C6661] hover:text-[#C8553D]" data-testid="login-forgot">
                                Forgot password?
                            </Link>
                        </div>
                    </form>
                </div>
            </div>
            <Footer />
        </div>
    );
}
