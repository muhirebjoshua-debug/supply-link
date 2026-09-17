import React, { createContext, useContext, useEffect, useState } from "react";

const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);

export default function CartProvider({ children }) {
    const [items, setItems] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("sl_cart") || "[]");
        } catch {
            return [];
        }
    });

    useEffect(() => {
        localStorage.setItem("sl_cart", JSON.stringify(items));
    }, [items]);

    const add = (product, qty = 1) => {
        setItems((prev) => {
            const idx = prev.findIndex((p) => p.id === product.id);
            if (idx >= 0) {
                const n = [...prev];
                n[idx] = { ...n[idx], quantity: n[idx].quantity + qty };
                return n;
            }
            return [
                ...prev,
                {
                    id: product.id,
                    name: product.name,
                    price_rwf: product.selling_price_rwf,
                    image: product.images?.[0],
                    quantity: qty,
                    stock: product.stock,
                },
            ];
        });
    };
    const update = (id, qty) =>
        setItems((p) =>
            p.map((it) => (it.id === id ? { ...it, quantity: Math.max(1, qty) } : it))
        );
    const remove = (id) => setItems((p) => p.filter((it) => it.id !== id));
    const clear = () => setItems([]);
    const total = items.reduce((s, it) => s + it.price_rwf * it.quantity, 0);
    const count = items.reduce((s, it) => s + it.quantity, 0);

    return (
        <CartCtx.Provider value={{ items, add, update, remove, clear, total, count }}>
            {children}
        </CartCtx.Provider>
    );
}
