import React from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    UserCircle2,
    Package,
    ShoppingCart,
    Truck,
    CreditCard,
    BarChart3,
    Sparkles,
    Settings,
    ArrowLeft,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const ITEMS = [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/admin/suppliers", label: "Suppliers", icon: Users },
    { to: "/admin/buyers", label: "Buyers", icon: UserCircle2 },
    { to: "/admin/products", label: "Products", icon: Package },
    { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
    { to: "/admin/deliveries", label: "Deliveries", icon: Truck },
    { to: "/admin/payments", label: "Payments", icon: CreditCard },
    { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/admin/ai-settings", label: "AI Settings", icon: Sparkles },
    { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout() {
    const { user, logout } = useAuth();
    return (
        <div className="min-h-screen bg-[#F3F4F1]">
            <aside className="fixed left-0 top-0 bottom-0 w-64 bg-[#2A4740] text-white p-5 flex flex-col">
                <Link to="/" className="flex items-center gap-2 mb-8" data-testid="admin-logo">
                    <span className="w-8 h-8 rounded-md bg-[#C8553D] flex items-center justify-center font-black">
                        S
                    </span>
                    <span className="font-display font-black text-xl">SupplyLink</span>
                </Link>
                <div className="overline text-white/50 mb-2">Admin</div>
                <nav className="flex-1 space-y-1">
                    {ITEMS.map((it) => (
                        <NavLink
                            key={it.to}
                            to={it.to}
                            end={it.end}
                            data-testid={`admin-nav-${it.label.toLowerCase().replace(/ /g, "-")}`}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                                    isActive
                                        ? "bg-[#1D322C] text-white"
                                        : "text-white/70 hover:text-white hover:bg-white/5"
                                }`
                            }
                        >
                            <it.icon className="w-4 h-4" /> {it.label}
                        </NavLink>
                    ))}
                </nav>
                <div className="pt-4 border-t border-white/10 text-sm">
                    <div className="text-white/70">{user?.name}</div>
                    <div className="text-xs text-white/50 mb-3">{user?.email}</div>
                    <Link to="/" className="btn-ghost w-full !text-white !bg-white/10 !border-white/10">
                        <ArrowLeft className="w-4 h-4" /> Back to site
                    </Link>
                </div>
            </aside>
            <main className="ml-64 p-6 md:p-8">
                <Outlet />
            </main>
        </div>
    );
}
