import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, formatApiErrorDetail } from "../lib/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { toast } from "sonner";

export default function ResetPassword() {
    const [sp] = useSearchParams();
    const nav = useNavigate();
    const [token, setToken] = useState(sp.get("token") || "");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        if (password !== confirm) {
            toast.error("Passwords do not match");
            return;
        }
        setLoading(true);
        try {
            await api.post("/auth/reset-password", { token, password });
            toast.success("Password reset. Please sign in.");
            nav("/login");
        } catch (err) {
            toast.error(formatApiErrorDetail(err.response?.data?.detail) || err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-[#FAFAF7] min-h-screen">
            <Navbar />
            <div className="container-app py-16 max-w-lg">
                <div className="bg-white border border-[#E5E7E3] rounded-xl p-8">
                    <h1 className="font-display text-3xl font-black">Reset password</h1>
                    <p className="text-sm text-[#5C6661] mt-1">
                        Paste your reset token and choose a new password.
                    </p>
                    <form onSubmit={submit} className="mt-6 space-y-4">
                        <input
                            required
                            placeholder="Reset token"
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                            data-testid="reset-token"
                            className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5 font-mono text-xs"
                        />
                        <input
                            required
                            type="password"
                            minLength={6}
                            placeholder="New password (min 6)"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            data-testid="reset-password"
                            className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5"
                        />
                        <input
                            required
                            type="password"
                            minLength={6}
                            placeholder="Confirm new password"
                            value={confirm}
                            onChange={(e) => setConfirm(e.target.value)}
                            data-testid="reset-confirm"
                            className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5"
                        />
                        <button
                            disabled={loading}
                            type="submit"
                            data-testid="reset-submit"
                            className="btn-primary w-full py-3 disabled:opacity-50"
                        >
                            {loading ? "Resetting…" : "Reset password"}
                        </button>
                        <div className="text-sm text-[#5C6661] text-center">
                            <Link to="/login" className="text-[#C8553D] font-medium">Back to login</Link>
                        </div>
                    </form>
                </div>
            </div>
            <Footer />
        </div>
    );
}
