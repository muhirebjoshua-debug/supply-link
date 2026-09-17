import React, { useEffect, useState, useRef } from "react";
import { api, API_BASE } from "../../lib/api";
import { useCurrency } from "../../contexts/CurrencyContext";
import { Pencil, Trash2, Plus, Sparkles, X, Upload } from "lucide-react";
import { toast } from "sonner";

const EMPTY = {
    name: "", description: "", category_id: "", supplier_id: "",
    images: [""], stock: 0, base_price_rwf: 0, selling_price_rwf: 0, location: "Kigali",
};

export default function AdminProducts() {
    const { format } = useCurrency();
    const [products, setProducts] = useState([]);
    const [cats, setCats] = useState([]);
    const [sups, setSups] = useState([]);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(EMPTY);
    const [generating, setGenerating] = useState(false);

    const load = async () => {
        const { data } = await api.get("/products");
        setProducts(data.data || []);
    };

    useEffect(() => {
        load();
        api.get("/categories").then(({ data }) => setCats(data.data || []));
        api.get("/users/suppliers").then(({ data }) => setSups(data.data || []));
    }, []);

    const open = (p) => {
        if (p) {
            setEditing(p.id);
            setForm({ ...p, images: p.images?.length ? p.images : [""] });
        } else {
            setEditing("new");
            setForm({ ...EMPTY, category_id: cats[0]?.id || "", supplier_id: sups[0]?.id || "" });
        }
    };

    const save = async (e) => {
        e.preventDefault();
        const body = {
            name: form.name,
            description: form.description,
            category_id: form.category_id,
            supplier_id: form.supplier_id,
            images: form.images.filter(Boolean),
            stock: +form.stock,
            base_price_rwf: +form.base_price_rwf,
            selling_price_rwf: +form.selling_price_rwf,
            location: form.location,
        };
        try {
            if (editing === "new") await api.post("/products", body);
            else await api.put(`/products/${editing}`, body);
            toast.success("Saved");
            setEditing(null);
            load();
        } catch (err) {
            toast.error(err.response?.data?.detail || "Failed");
        }
    };

    const del = async (id) => {
        if (!window.confirm("Delete this product?")) return;
        await api.delete(`/products/${id}`);
        toast.success("Deleted");
        load();
    };

    const generateDesc = async () => {
        if (!form.name) return toast.error("Enter product name first");
        setGenerating(true);
        try {
            const catName = cats.find((c) => c.id === form.category_id)?.name || "";
            const { data } = await api.post("/ai/describe", { product_name: form.name, category: catName });
            setForm({ ...form, description: data.data.description });
            toast.success("Generated");
        } catch (e) {
            toast.error(e.response?.data?.detail || "AI error");
        } finally {
            setGenerating(false);
        }
    };

    const commission = Math.max(0, (+form.selling_price_rwf || 0) - (+form.base_price_rwf || 0));

    const fileInputRef = useRef();
    const [uploading, setUploading] = useState(false);
    const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

    const onUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const fd = new FormData();
        fd.append("file", file);
        setUploading(true);
        try {
            const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
            const full = `${BACKEND_URL}${data.data.url}`;
            setForm((f) => ({ ...f, images: [full] }));
            toast.success("Image uploaded");
        } catch (err) {
            toast.error(err.response?.data?.detail || "Upload failed");
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <div className="overline">Inventory</div>
                    <h1 className="font-display text-3xl font-black tracking-tighter">Products</h1>
                </div>
                <button onClick={() => open(null)} className="btn-primary" data-testid="admin-add-product">
                    <Plus className="w-4 h-4" /> Add product
                </button>
            </div>

            <div className="admin-card overflow-auto">
                <table className="w-full text-sm">
                    <thead className="text-[#5C6661] text-xs uppercase tracking-wider">
                        <tr className="border-b border-[#E5E7E3]">
                            <th className="text-left p-3">Product</th>
                            <th className="text-left p-3">Category</th>
                            <th className="text-left p-3">Supplier</th>
                            <th className="text-right p-3">Base</th>
                            <th className="text-right p-3">Selling</th>
                            <th className="text-right p-3">Commission</th>
                            <th className="text-right p-3">Stock</th>
                            <th className="p-3"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.map((p) => (
                            <tr key={p.id} className="border-b border-[#F3F4F1]" data-testid={`admin-prod-${p.id}`}>
                                <td className="p-3 flex items-center gap-3">
                                    <img src={p.images?.[0]} alt="" className="w-10 h-10 rounded object-cover bg-[#F3F4F1]" />
                                    <div className="font-medium">{p.name}</div>
                                </td>
                                <td className="p-3 text-[#5C6661]">{p.category_name}</td>
                                <td className="p-3 text-[#5C6661]">{p.supplier_name}</td>
                                <td className="p-3 text-right">{format(p.base_price_rwf)}</td>
                                <td className="p-3 text-right font-bold">{format(p.selling_price_rwf)}</td>
                                <td className="p-3 text-right text-[#22C55E]">{format(p.commission_rwf)}</td>
                                <td className="p-3 text-right">{p.stock}</td>
                                <td className="p-3 text-right">
                                    <div className="flex gap-2 justify-end">
                                        <button onClick={() => open(p)} data-testid={`edit-${p.id}`} className="btn-ghost !py-1 !px-2"><Pencil className="w-4 h-4" /></button>
                                        <button onClick={() => del(p.id)} data-testid={`del-${p.id}`} className="btn-ghost !py-1 !px-2 hover:!bg-[#EF4444]/10 hover:!text-[#EF4444]"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {editing !== null && (
                <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-auto p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="font-display text-2xl font-black">{editing === "new" ? "New product" : "Edit product"}</h2>
                            <button onClick={() => setEditing(null)}><X className="w-5 h-5" /></button>
                        </div>
                        <form onSubmit={save} className="space-y-3">
                            <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="prod-name" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                            <div className="relative">
                                <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} data-testid="prod-desc" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                                <button type="button" onClick={generateDesc} disabled={generating} data-testid="prod-ai-gen" className="absolute bottom-2 right-2 btn-secondary !py-1 !px-2 text-xs">
                                    <Sparkles className="w-3 h-3" /> {generating ? "…" : "AI"}
                                </button>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} data-testid="prod-cat" className="border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5">
                                    <option value="">Category…</option>
                                    {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                                <select required value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })} data-testid="prod-sup" className="border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5">
                                    <option value="">Supplier…</option>
                                    {sups.map((s) => <option key={s.id} value={s.id}>{s.business_name || s.name}</option>)}
                                </select>
                            </div>
                            <input placeholder="Image URL" value={form.images[0] || ""} onChange={(e) => setForm({ ...form, images: [e.target.value] })} data-testid="prod-image" className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                            <div className="flex items-center gap-3">
                                <input ref={fileInputRef} type="file" accept="image/*" onChange={onUpload} data-testid="prod-image-file" className="hidden" />
                                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} data-testid="prod-upload-btn" className="btn-ghost text-sm">
                                    <Upload className="w-4 h-4" /> {uploading ? "Uploading…" : "Upload image"}
                                </button>
                                {form.images[0] && (
                                    <img src={form.images[0]} alt="" className="h-14 w-14 rounded-lg object-cover border border-[#E5E7E3]" />
                                )}
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <input type="number" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} data-testid="prod-stock" className="border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                                <input type="number" placeholder="Base price RWF" value={form.base_price_rwf} onChange={(e) => setForm({ ...form, base_price_rwf: e.target.value })} data-testid="prod-base" className="border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                                <input type="number" placeholder="Selling price RWF" value={form.selling_price_rwf} onChange={(e) => setForm({ ...form, selling_price_rwf: e.target.value })} data-testid="prod-selling" className="border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                            </div>
                            <div className="text-xs text-[#22C55E] font-medium">Commission margin: {format(commission)}</div>
                            <input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full border border-[#CFD3CE] bg-[#F3F4F1] rounded-lg px-4 py-2.5" />
                            <div className="flex gap-3 pt-2">
                                <button type="submit" data-testid="prod-save" className="btn-primary">Save</button>
                                <button type="button" onClick={() => setEditing(null)} className="btn-ghost">Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
