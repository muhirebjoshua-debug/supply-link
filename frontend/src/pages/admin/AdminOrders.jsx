import React, { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useCurrency } from "../../contexts/CurrencyContext";
import StatusPill from "../../components/StatusPill";
import { toast } from "sonner";

const STATUSES = ["pending", "confirmed", "in_delivery", "delivered", "cancelled"];

export default function AdminOrders() {
    const { format } = useCurrency();
    const [orders, setOrders] = useState([]);

    const load = () => api.get("/orders").then(({ data }) => setOrders(data.data || []));
    useEffect(() => { load(); }, []);

    const setStatus = async (id, status) => {
        try {
            await api.put(`/orders/${id}/status`, { status });
            toast.success("Updated");
            load();
        } catch (e) {
            toast.error(e.response?.data?.detail || "Failed");
        }
    };

    return (
        <div>
            <div className="overline">Operations</div>
            <h1 className="font-display text-3xl font-black tracking-tighter mb-6">Orders</h1>
            <div className="admin-card overflow-auto">
                <table className="w-full text-sm">
                    <thead className="text-[#5C6661] text-xs uppercase">
                        <tr className="border-b border-[#E5E7E3]">
                            <th className="text-left p-3">Order</th>
                            <th className="text-left p-3">Buyer</th>
                            <th className="text-left p-3">Items</th>
                            <th className="text-right p-3">Total</th>
                            <th className="text-right p-3">Commission</th>
                            <th className="p-3 text-left">Payment</th>
                            <th className="p-3 text-left">Status</th>
                            <th className="p-3"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {orders.map((o) => (
                            <tr key={o.id} className="border-b border-[#F3F4F1]" data-testid={`admin-order-${o.id}`}>
                                <td className="p-3 font-mono text-xs">#{o.id.slice(0, 8)}</td>
                                <td className="p-3">{o.buyer_name}</td>
                                <td className="p-3">{o.items.length}</td>
                                <td className="p-3 text-right font-bold">{format(o.total_rwf)}</td>
                                <td className="p-3 text-right text-[#22C55E]">{format(o.commission_rwf)}</td>
                                <td className="p-3"><StatusPill status={o.payment_status} /></td>
                                <td className="p-3"><StatusPill status={o.status} /></td>
                                <td className="p-3">
                                    <select value={o.status} onChange={(e) => setStatus(o.id, e.target.value)} data-testid={`order-status-${o.id}`} className="border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-2 py-1 text-xs">
                                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {orders.length === 0 && <div className="p-6 text-center text-[#5C6661] text-sm">No orders yet.</div>}
            </div>
        </div>
    );
}
