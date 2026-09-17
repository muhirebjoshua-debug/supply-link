import React from "react";

const MAP = {
    pending: { t: "Pending", c: "bg-[#F59E0B]/15 text-[#B45309] border-[#F59E0B]/30" },
    confirmed: { t: "Confirmed", c: "bg-[#2A4740]/10 text-[#2A4740] border-[#2A4740]/20" },
    in_delivery: { t: "In delivery", c: "bg-[#C8553D]/15 text-[#C8553D] border-[#C8553D]/30" },
    delivered: { t: "Delivered", c: "bg-[#22C55E]/15 text-[#15803D] border-[#22C55E]/30" },
    cancelled: { t: "Cancelled", c: "bg-[#EF4444]/15 text-[#B91C1C] border-[#EF4444]/30" },
    assigned: { t: "Assigned", c: "bg-[#2A4740]/10 text-[#2A4740] border-[#2A4740]/20" },
    in_transit: { t: "In transit", c: "bg-[#C8553D]/15 text-[#C8553D] border-[#C8553D]/30" },
    success: { t: "Success", c: "bg-[#22C55E]/15 text-[#15803D] border-[#22C55E]/30" },
    failed: { t: "Failed", c: "bg-[#EF4444]/15 text-[#B91C1C] border-[#EF4444]/30" },
};

export default function StatusPill({ status }) {
    const cfg = MAP[status] || { t: status, c: "bg-[#F3F4F1] text-[#5C6661] border-[#CFD3CE]" };
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.c}`}>
            {cfg.t}
        </span>
    );
}
