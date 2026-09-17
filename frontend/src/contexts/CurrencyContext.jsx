import React, { createContext, useContext, useEffect, useState } from "react";

// Static FX rates. All prices are stored in RWF; display only.
const RATES = { RWF: 1, USD: 1 / 1350, EUR: 1 / 1450 };
const SYMBOLS = { RWF: "RWF", USD: "$", EUR: "€" };

const CurrencyCtx = createContext(null);
export const useCurrency = () => useContext(CurrencyCtx);

export default function CurrencyProvider({ children }) {
    const [currency, setCurrency] = useState(
        () => localStorage.getItem("sl_currency") || "RWF"
    );
    useEffect(() => {
        localStorage.setItem("sl_currency", currency);
    }, [currency]);

    const format = (rwf) => {
        const v = Number(rwf || 0) * RATES[currency];
        const rounded =
            currency === "RWF"
                ? Math.round(v).toLocaleString("en-US")
                : v.toLocaleString("en-US", { maximumFractionDigits: 2 });
        return currency === "RWF"
            ? `${rounded} ${SYMBOLS.RWF}`
            : `${SYMBOLS[currency]}${rounded}`;
    };

    return (
        <CurrencyCtx.Provider value={{ currency, setCurrency, format, currencies: Object.keys(RATES) }}>
            {children}
        </CurrencyCtx.Provider>
    );
}
