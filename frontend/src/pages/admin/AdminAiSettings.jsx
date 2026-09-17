import React, { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { toast } from "sonner";
import { Switch } from "../../components/ui/switch";

export default function AdminAiSettings() {
    const [s, setS] = useState(null);

    useEffect(() => {
        api.get("/ai/settings").then(({ data }) => setS(data.data));
    }, []);

    const save = async (next) => {
        const { data } = await api.put("/ai/settings", next);
        setS(data.data);
        toast.success("Saved");
    };

    if (!s) return null;

    const rows = [
        { key: "recommendations_enabled", title: "Product recommendations", desc: "Personalized suggestions for buyers based on purchase history." },
        { key: "auto_description_enabled", title: "Auto description generator", desc: "Generate product descriptions from a name (Gemini 3 Flash)." },
        { key: "chat_assistant_enabled", title: "Buyer chat assistant", desc: "Floating AI assistant in the buyer dashboard." },
    ];

    return (
        <div>
            <div className="overline">Intelligence</div>
            <h1 className="font-display text-3xl font-black tracking-tighter mb-6">AI Settings</h1>
            <div className="admin-card space-y-4 max-w-2xl">
                {rows.map((r) => (
                    <div key={r.key} className="flex items-start justify-between py-3 border-b border-[#F3F4F1] last:border-0">
                        <div>
                            <div className="font-display font-bold">{r.title}</div>
                            <div className="text-sm text-[#5C6661] mt-0.5 max-w-md">{r.desc}</div>
                        </div>
                        <Switch
                            checked={!!s[r.key]}
                            onCheckedChange={(v) => save({ ...s, [r.key]: v })}
                            data-testid={`ai-toggle-${r.key}`}
                        />
                    </div>
                ))}
                <div className="text-xs text-[#5C6661] pt-2">Powered by Gemini 3 Flash.</div>
            </div>
        </div>
    );
}
