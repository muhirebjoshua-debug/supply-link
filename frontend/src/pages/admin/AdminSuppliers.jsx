import React, { useEffect, useState } from "react";
import { api } from "../../lib/api";

export default function AdminSuppliers() {
    const [rows, setRows] = useState([]);
    useEffect(() => {
        api.get("/users/suppliers").then(({ data }) => setRows(data.data || []));
    }, []);
    return (
        <div>
            <div className="overline">Network</div>
            <h1 className="font-display text-3xl font-black tracking-tighter mb-6">Suppliers</h1>
            <div className="admin-card overflow-auto">
                <table className="w-full text-sm">
                    <thead className="text-[#5C6661] text-xs uppercase">
                        <tr className="border-b border-[#E5E7E3]">
                            <th className="text-left p-3">Business</th>
                            <th className="text-left p-3">Contact</th>
                            <th className="text-left p-3">Email</th>
                            <th className="text-left p-3">Phone</th>
                            <th className="text-left p-3">Joined</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r) => (
                            <tr key={r.id} className="border-b border-[#F3F4F1]">
                                <td className="p-3 font-medium">{r.business_name || "—"}</td>
                                <td className="p-3">{r.name}</td>
                                <td className="p-3">{r.email}</td>
                                <td className="p-3">{r.phone || "—"}</td>
                                <td className="p-3 text-xs text-[#5C6661]">{new Date(r.created_at).toLocaleDateString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {rows.length === 0 && <div className="p-6 text-center text-[#5C6661] text-sm">No suppliers.</div>}
            </div>
        </div>
    );
}
