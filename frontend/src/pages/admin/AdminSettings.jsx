import React from "react";
import { useAuth } from "../../contexts/AuthContext";

export default function AdminSettings() {
    const { user } = useAuth();
    return (
        <div>
            <div className="overline">Account</div>
            <h1 className="font-display text-3xl font-black tracking-tighter mb-6">Settings</h1>
            <div className="admin-card max-w-xl">
                <div className="space-y-3 text-sm">
                    <div className="flex justify-between"><span className="text-[#5C6661]">Name</span><span>{user?.name}</span></div>
                    <div className="flex justify-between"><span className="text-[#5C6661]">Email</span><span>{user?.email}</span></div>
                    <div className="flex justify-between"><span className="text-[#5C6661]">Role</span><span className="capitalize">{user?.role}</span></div>
                </div>
                <div className="text-xs text-[#5C6661] mt-4">
                    Platform: SupplyLink Rwanda · RWF base currency · Flutterwave (mock) · Gemini 3 Flash
                </div>
            </div>
        </div>
    );
}
