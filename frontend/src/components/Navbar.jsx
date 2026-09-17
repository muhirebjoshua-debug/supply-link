import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useCurrency } from "../contexts/CurrencyContext";
import { useCart } from "../contexts/CartContext";
import { useI18n } from "../contexts/I18nContext";
import {
    ShoppingCart,
    ChevronDown,
    Menu,
    X,
    LogOut,
    LayoutDashboard,
    Search,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "./ui/dropdown-menu";

export default function Navbar() {
    const { user, logout } = useAuth();
    const { currency, setCurrency, currencies } = useCurrency();
    const { lang, setLang, languages, t } = useI18n();
    const { count } = useCart();
    const [open, setOpen] = useState(false);
    const nav = useNavigate();

    const dashPath =
        user && user.role === "admin"
            ? "/admin"
            : user && user.role === "supplier"
              ? "/supplier"
              : "/buyer";

    return (
        <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/75 border-b border-[#E5E7E3]">
            <div className="container-app flex items-center justify-between h-16">
                <Link to="/" className="flex items-center gap-2" data-testid="brand-logo">
                    <span
                        aria-hidden
                        className="w-8 h-8 rounded-md bg-[#C8553D] flex items-center justify-center text-white font-black"
                    >
                        S
                    </span>
                    <span className="font-display font-black text-xl tracking-tight">
                        SupplyLink
                    </span>
                </Link>

                <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
                    <Link to="/products" className="hover:text-[#C8553D]" data-testid="nav-products">
                        {t("nav_products")}
                    </Link>
                    <Link to="/products" className="hover:text-[#C8553D] flex items-center gap-1">
                        <Search className="w-4 h-4" /> {t("search_placeholder")}
                    </Link>
                </nav>

                <div className="hidden md:flex items-center gap-2">
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            className="btn-ghost text-sm px-3 py-1.5"
                            data-testid="currency-switcher"
                        >
                            {currency} <ChevronDown className="w-4 h-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {currencies.map((c) => (
                                <DropdownMenuItem
                                    key={c}
                                    onClick={() => setCurrency(c)}
                                    data-testid={`currency-${c}`}
                                >
                                    {c}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <DropdownMenu>
                        <DropdownMenuTrigger
                            className="btn-ghost text-sm px-3 py-1.5"
                            data-testid="lang-switcher"
                        >
                            {lang} <ChevronDown className="w-4 h-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {languages.map((l) => (
                                <DropdownMenuItem
                                    key={l}
                                    onClick={() => setLang(l)}
                                    data-testid={`lang-${l}`}
                                >
                                    {l === "EN" ? "English" : l === "RW" ? "Kinyarwanda" : "Français"}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <Link
                        to="/cart"
                        className="btn-ghost relative"
                        data-testid="nav-cart"
                    >
                        <ShoppingCart className="w-4 h-4" />
                        <span className="hidden sm:inline">{t("nav_cart")}</span>
                        {count > 0 && (
                            <span
                                data-testid="cart-count"
                                className="absolute -top-2 -right-2 bg-[#C8553D] text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center"
                            >
                                {count}
                            </span>
                        )}
                    </Link>

                    {user ? (
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                className="btn-secondary px-3 py-1.5 text-sm"
                                data-testid="user-menu"
                            >
                                {user.name?.split(" ")[0]} <ChevronDown className="w-4 h-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => nav(dashPath)} data-testid="nav-dashboard">
                                    <LayoutDashboard className="w-4 h-4 mr-2" /> {t("nav_dashboard")}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={async () => { await logout(); nav("/"); }} data-testid="nav-logout">
                                    <LogOut className="w-4 h-4 mr-2" /> {t("nav_logout")}
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    ) : (
                        <>
                            <Link to="/login" className="btn-ghost text-sm" data-testid="nav-login">
                                {t("nav_login")}
                            </Link>
                            <Link to="/register" className="btn-primary text-sm" data-testid="nav-register">
                                {t("nav_register")}
                            </Link>
                        </>
                    )}
                </div>

                <button
                    className="md:hidden btn-ghost"
                    onClick={() => setOpen(!open)}
                    data-testid="mobile-menu-toggle"
                    aria-label="Menu"
                >
                    {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
            </div>

            {open && (
                <div className="md:hidden border-t border-[#E5E7E3] p-4 space-y-2 bg-white">
                    <Link to="/products" className="block py-2" onClick={() => setOpen(false)}>
                        {t("nav_products")}
                    </Link>
                    <Link to="/cart" className="block py-2" onClick={() => setOpen(false)}>
                        {t("nav_cart")} ({count})
                    </Link>
                    {user ? (
                        <>
                            <Link to={dashPath} className="block py-2" onClick={() => setOpen(false)}>
                                {t("nav_dashboard")}
                            </Link>
                            <button
                                onClick={async () => { await logout(); setOpen(false); nav("/"); }}
                                className="block py-2 text-left w-full"
                            >
                                {t("nav_logout")}
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="block py-2" onClick={() => setOpen(false)}>
                                {t("nav_login")}
                            </Link>
                            <Link to="/register" className="block py-2" onClick={() => setOpen(false)}>
                                {t("nav_register")}
                            </Link>
                        </>
                    )}
                    <div className="flex gap-2 pt-2">
                        {currencies.map((c) => (
                            <button
                                key={c}
                                onClick={() => setCurrency(c)}
                                className={`btn-ghost text-xs ${currency === c ? "bg-[#F3F4F1]" : ""}`}
                            >
                                {c}
                            </button>
                        ))}
                        {languages.map((l) => (
                            <button
                                key={l}
                                onClick={() => setLang(l)}
                                className={`btn-ghost text-xs ${lang === l ? "bg-[#F3F4F1]" : ""}`}
                            >
                                {l}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </header>
    );
}
