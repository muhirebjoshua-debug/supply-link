import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api, formatApiErrorDetail } from "../lib/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { toast } from "sonner";

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post("/auth/forgot-password", { email });
            setSent(true);
            toast.success("Check your inbox for a reset link.");
        } catch (e) {
            toast.error(formatApiErrorDetail(e.response?.data?.detail) || e.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-[#FAFAF7] min-h-screen">
            <Navbar />
            <div className="container-app py-16 max-w-lg">
                <div className="bg-white border border-[#E5E7E3] rounded-xl p-8">
                    <h1 className="font-display text-3xl font-black">Forgot password</h1>
                    <p className="text-sm text-[#5C6661] mt-1">
                        Enter your email and we'll send you a reset link.
                    </p>
                    {sent ? (
                        <div className="mt-6 bg-[#22C55E]/10 border border-[#22C55E]/30 text-[#15803D] rounded-lg p-4 text-sm" data-testid="forgot-success">
                            If that email exists in our system, a reset link has been generated.
                            Check your inbox (or the backend logs in development).
                            <div className="mt-3">
                                <Link to="/login" className="btn-ghost text-sm">Back to login</Link>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={submit} className="mt-6 space-y-4">
                            <div>
                                <label className="text-sm font-medium mb-1 block">Email</label>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    data-testid="forgot-email"
                                    className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2A4740]"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                data-testid="forgot-submit"
                                className="btn-primary w-full py-3 disabled:opacity-50"
                            >
                                {loading ? "Sending…" : "Send reset link"}
                            </button>
                            <div className="text-sm text-[#5C6661] text-center">
                                Remembered it?{" "}
                                <Link to="/login" className="text-[#C8553D] font-medium">Sign in</Link>
                            </div>
                        </form>
                    )}
                </div>
            </div>
            <Footer />
        </div>
    );
}
