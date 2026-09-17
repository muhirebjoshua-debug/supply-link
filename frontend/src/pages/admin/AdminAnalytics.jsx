import React, { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useCurrency } from "../../contexts/CurrencyContext";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function AdminAnalytics() {
    const { format } = useCurrency();
    const [a, setA] = useState(null);
    useEffect(() => { api.get("/admin/analytics").then(({ data }) => setA(data.data)); }, []);
    if (!a) return null;

    return (
        <div>
            <div className="overline">Insights</div>
            <h1 className="font-display text-3xl font-black tracking-tighter mb-6">Analytics</h1>
            <div className="grid md:grid-cols-2 gap-4">
                <div className="admin-card">
                    <div className="overline mb-1">Revenue</div>
                    <div className="font-display text-3xl font-black">{format(a.revenue_rwf)}</div>
                </div>
                <div className="admin-card">
                    <div className="overline mb-1">Commission</div>
                    <div className="font-display text-3xl font-black text-[#C8553D]">{format(a.commission_rwf)}</div>
                </div>
            </div>
            <div className="admin-card mt-4">
                <div className="font-display text-lg font-bold mb-3">Orders by day</div>
                <div className="h-72">
                    <ResponsiveContainer>
                        <BarChart data={a.timeseries}>
                            <CartesianGrid stroke="#E5E7E3" strokeDasharray="3 3" />
                            <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Bar dataKey="orders" fill="#C8553D" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
