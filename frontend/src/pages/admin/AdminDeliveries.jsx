import React, { useEffect, useState } from "react";
import { api } from "../../lib/api";
import StatusPill from "../../components/StatusPill";
import { toast } from "sonner";

const STATUSES = ["pending", "assigned", "in_transit", "delivered"];

export default function AdminDeliveries() {
    const [deliveries, setDeliveries] = useState([]);
    const [assigning, setAssigning] = useState(null);
    const [form, setForm] = useState({ driver_name: "", driver_phone: "", scheduled_at: "" });

    const load = () => api.get("/deliveries").then(({ data }) => setDeliveries(data.data || []));
    useEffect(() => { load(); }, []);

    const assign = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/deliveries/${assigning}/assign`, form);
            toast.success("Driver assigned");
            setAssigning(null);
            setForm({ driver_name: "", driver_phone: "", scheduled_at: "" });
            load();
        } catch (err) {
            toast.error(err.response?.data?.detail || "Failed");
        }
    };

    const setStatus = async (id, status) => {
        await api.put(`/deliveries/${id}/status`, { status });
        toast.success("Updated");
        load();
    };

    return (
        <div>
            <div className="overline">Logistics</div>
            <h1 className="font-display text-3xl font-black tracking-tighter mb-6">Deliveries</h1>
            <div className="admin-card overflow-auto">
                <table className="w-full text-sm">
                    <thead className="text-[#5C6661] text-xs uppercase">
                        <tr className="border-b border-[#E5E7E3]">
                            <th className="text-left p-3">Order</th>
                            <th className="text-left p-3">Driver</th>
                            <th className="text-left p-3">Scheduled</th>
                            <th className="p-3">Status</th>
                            <th className="p-3"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {deliveries.map((d) => (
                            <tr key={d.id} className="border-b border-[#F3F4F1]" data-testid={`delivery-${d.id}`}>
                                <td className="p-3 font-mono text-xs">#{d.order_id.slice(0, 8)}</td>
                                <td className="p-3">{d.driver_name || <span className="text-[#5C6661]">—</span>}</td>
                                <td className="p-3">{d.scheduled_at ? new Date(d.scheduled_at).toLocaleString() : "—"}</td>
                                <td className="p-3"><StatusPill status={d.status} /></td>
                                <td className="p-3 flex gap-2 justify-end">
                                    <button onClick={() => setAssigning(d.id)} data-testid={`assign-${d.id}`} className="btn-ghost !py-1 !px-2 text-xs">Assign</button>
                                    <select value={d.status} onChange={(e) => setStatus(d.id, e.target.value)} data-testid={`delstatus-${d.id}`} className="border border-[#CFD3CE] bg-[#F3F4F1] rounded px-2 py-1 text-xs">
                                        {STATUSES.map((s) => <option key={s}>{s}</option>)}
                                    </select>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {deliveries.length === 0 && <div className="p-6 text-center text-[#5C6661] text-sm">No deliveries.</div>}
            </div>

            {assigning && (
                <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
                    <form onSubmit={assign} className="bg-white rounded-xl p-6 w-full max-w-md space-y-3">
                        <h2 className="font-display text-2xl font-black">Assign driver</h2>
                        <input required placeholder="Driver name" value={form.driver_name} onChange={(e) => setForm({ ...form, driver_name: e.target.value })} data-testid="assign-name" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                        <input required placeholder="Driver phone" value={form.driver_phone} onChange={(e) => setForm({ ...form, driver_phone: e.target.value })} data-testid="assign-phone" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                        <input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} data-testid="assign-when" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                        <div className="flex gap-2">
                            <button type="submit" className="btn-primary" data-testid="assign-save">Assign</button>
                            <button type="button" onClick={() => setAssigning(null)} className="btn-ghost">Cancel</button>
                        </div>
                        <p className="text-xs text-[#5C6661]">Double-booking the same driver/slot is blocked automatically.</p>
                    </form>
                </div>
            )}
        </div>
    );
}
