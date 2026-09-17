import React, { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useCurrency } from "../../contexts/CurrencyContext";
import { Package, ShoppingCart, CreditCard, Users, TrendingUp, Truck } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function AdminDashboard() {
    const { format } = useCurrency();
    const [a, setA] = useState(null);

    useEffect(() => {
        api.get("/admin/analytics").then(({ data }) => setA(data.data));
    }, []);

    if (!a) return <div className="text-[#5C6661]">Loading analytics…</div>;

    const kpis = [
        { icon: ShoppingCart, label: "Total orders", value: a.total_orders },
        { icon: TrendingUp, label: "Revenue (RWF)", value: format(a.revenue_rwf) },
        { icon: CreditCard, label: "Commission earned", value: format(a.commission_rwf) },
        { icon: Truck, label: "Delivered", value: a.delivered_orders },
        { icon: Package, label: "Products listed", value: a.total_products },
        { icon: Users, label: "Suppliers / Buyers", value: `${a.total_suppliers} / ${a.total_buyers}` },
    ];

    return (
        <div>
            <div className="overline">Control room</div>
            <h1 className="font-display text-3xl md:text-4xl font-black tracking-tighter mb-8">
                Dashboard
            </h1>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
                {kpis.map((k) => (
                    <div key={k.label} className="admin-card">
                        <k.icon className="w-5 h-5 text-[#C8553D]" strokeWidth={1.5} />
                        <div className="overline mt-3">{k.label}</div>
                        <div className="font-display text-xl font-black mt-1">{k.value}</div>
                    </div>
                ))}
            </div>
            <div className="admin-card">
                <div className="font-display text-lg font-bold mb-3">Orders & Revenue (last 14 days)</div>
                <div className="h-72">
                    <ResponsiveContainer>
                        <LineChart data={a.timeseries}>
                            <CartesianGrid stroke="#E5E7E3" strokeDasharray="3 3" />
                            <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Line type="monotone" dataKey="orders" stroke="#C8553D" strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="revenue" stroke="#2A4740" strokeWidth={2} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
