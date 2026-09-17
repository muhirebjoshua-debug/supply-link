import React, { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useCurrency } from "../../contexts/CurrencyContext";
import StatusPill from "../../components/StatusPill";

export default function AdminPayments() {
    const { format } = useCurrency();
    const [pays, setPays] = useState([]);

    useEffect(() => {
        api.get("/payments").then(({ data }) => setPays(data.data || []));
    }, []);

    return (
        <div>
            <div className="overline">Finance</div>
            <h1 className="font-display text-3xl font-black tracking-tighter mb-6">Payments</h1>
            <div className="admin-card overflow-auto">
                <table className="w-full text-sm">
                    <thead className="text-[#5C6661] text-xs uppercase">
                        <tr className="border-b border-[#E5E7E3]">
                            <th className="text-left p-3">Txn</th>
                            <th className="text-left p-3">Order</th>
                            <th className="text-left p-3">Method</th>
                            <th className="text-left p-3">Phone</th>
                            <th className="text-right p-3">Amount</th>
                            <th className="p-3">Status</th>
                            <th className="p-3 text-right">When</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pays.map((p) => (
                            <tr key={p.id} className="border-b border-[#F3F4F1]">
                                <td className="p-3 font-mono text-xs">{p.transaction_id}</td>
                                <td className="p-3 font-mono text-xs">#{p.order_id.slice(0, 8)}</td>
                                <td className="p-3">{p.method === "mtn_momo" ? "MTN MoMo" : "Airtel Money"}</td>
                                <td className="p-3">{p.phone}</td>
                                <td className="p-3 text-right font-bold">{format(p.amount_rwf)}</td>
                                <td className="p-3"><StatusPill status={p.status} /></td>
                                <td className="p-3 text-right text-xs text-[#5C6661]">{new Date(p.created_at).toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {pays.length === 0 && <div className="p-6 text-center text-[#5C6661] text-sm">No payments yet.</div>}
            </div>
        </div>
    );
}
