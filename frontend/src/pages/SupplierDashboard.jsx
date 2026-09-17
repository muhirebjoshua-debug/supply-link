import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { api } from "../lib/api";
import { useCurrency } from "../contexts/CurrencyContext";
import { useAuth } from "../contexts/AuthContext";
import StatusPill from "../components/StatusPill";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Send } from "lucide-react";
import useMessageSocket from "../hooks/useMessageSocket";

export default function SupplierDashboard() {
    const { format } = useCurrency();
    const { user } = useAuth();
    const [products, setProducts] = useState([]);
    const [orders, setOrders] = useState([]);
    const [threads, setThreads] = useState([]);
    const [activeThread, setActiveThread] = useState(null);
    const [msgs, setMsgs] = useState([]);
    const [text, setText] = useState("");

    useEffect(() => {
        if (!user) return;
        api.get(`/products?supplier_id=${user.id}`).then(({ data }) => setProducts(data.data || []));
        api.get("/orders/mine").then(({ data }) => setOrders(data.data || []));
        api.get("/messages/inbox").then(({ data }) => setThreads(data.data || []));
    }, [user]);

    useMessageSocket((m) => {
        if (activeThread && (m.sender_id === activeThread || m.recipient_id === activeThread)) {
            setMsgs((prev) => (prev.find((x) => x.id === m.id) ? prev : [...prev, m]));
        }
        api.get("/messages/inbox").then(({ data }) => setThreads(data.data || []));
    });

    const openThread = async (otherId) => {
        setActiveThread(otherId);
        const { data } = await api.get(`/messages/thread/${otherId}`);
        setMsgs(data.data || []);
    };

    const send = async (e) => {
        e.preventDefault();
        if (!activeThread || !text) return;
        await api.post("/messages", { recipient_id: activeThread, content: text });
        setText("");
        openThread(activeThread);
    };

    return (
        <div className="bg-[#FAFAF7] min-h-screen">
            <Navbar />
            <div className="container-app py-10">
                <h1 className="font-display text-4xl font-black tracking-tighter mb-2">Supplier workspace</h1>
                <p className="text-[#5C6661] mb-8">Your products are managed by SupplyLink admins. Reach out for changes.</p>

                <div className="grid sm:grid-cols-3 gap-4 mb-8">
                    <div className="admin-card">
                        <div className="overline">Listed products</div>
                        <div className="font-display text-3xl font-black mt-1">{products.length}</div>
                    </div>
                    <div className="admin-card">
                        <div className="overline">Incoming orders</div>
                        <div className="font-display text-3xl font-black mt-1">{orders.length}</div>
                    </div>
                    <div className="admin-card">
                        <div className="overline">Avg price</div>
                        <div className="font-display text-3xl font-black mt-1">
                            {format(products.reduce((s, p) => s + p.selling_price_rwf, 0) / (products.length || 1))}
                        </div>
                    </div>
                </div>

                <Tabs defaultValue="products">
                    <TabsList>
                        <TabsTrigger value="products" data-testid="sup-tab-products">My products</TabsTrigger>
                        <TabsTrigger value="orders" data-testid="sup-tab-orders">Orders</TabsTrigger>
                        <TabsTrigger value="messages" data-testid="sup-tab-messages">Messages</TabsTrigger>
                    </TabsList>

                    <TabsContent value="products">
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                            {products.map((p) => (
                                <div key={p.id} className="bg-white border border-[#E5E7E3] rounded-xl overflow-hidden">
                                    <img src={p.images?.[0]} alt={p.name} className="w-full h-40 object-cover bg-[#F3F4F1]" />
                                    <div className="p-4">
                                        <div className="font-display font-bold">{p.name}</div>
                                        <div className="text-xs text-[#5C6661]">{p.category_name}</div>
                                        <div className="mt-2 flex items-center justify-between">
                                            <span className="font-bold text-[#C8553D]">{format(p.selling_price_rwf)}</span>
                                            <span className="text-xs">{p.stock} in stock</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="orders">
                        <div className="space-y-3 mt-4">
                            {orders.length === 0 && <div className="text-sm text-[#5C6661]">No incoming orders.</div>}
                            {orders.map((o) => (
                                <div key={o.id} className="bg-white border border-[#E5E7E3] rounded-xl p-5">
                                    <div className="flex justify-between">
                                        <div>
                                            <div className="font-bold">#{o.id.slice(0, 8)} — {o.buyer_name}</div>
                                            <div className="text-xs text-[#5C6661]">{new Date(o.created_at).toLocaleString()}</div>
                                        </div>
                                        <StatusPill status={o.status} />
                                    </div>
                                    <div className="text-sm mt-2 space-y-1">
                                        {o.items
                                            .filter((it) => it.supplier_id === user.id)
                                            .map((it) => (
                                                <div key={it.product_id} className="flex justify-between">
                                                    <span>{it.product_name} × {it.quantity}</span>
                                                    <span>{format(it.subtotal_rwf)}</span>
                                                </div>
                                            ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="messages">
                        <div className="grid md:grid-cols-[260px_1fr] gap-4 mt-4">
                            <div className="bg-white border border-[#E5E7E3] rounded-xl p-3 space-y-1 max-h-[500px] overflow-auto">
                                {threads.length === 0 && <div className="text-sm text-[#5C6661] p-3">No messages.</div>}
                                {threads.map((t) => (
                                    <button key={t.other_id} onClick={() => openThread(t.other_id)} className={`w-full text-left p-3 rounded-lg hover:bg-[#F3F4F1] ${activeThread === t.other_id ? "bg-[#F3F4F1]" : ""}`}>
                                        <div className="font-medium">{t.other_name}</div>
                                        <div className="text-xs text-[#5C6661] truncate">{t.last_message}</div>
                                    </button>
                                ))}
                            </div>
                            <div className="bg-white border border-[#E5E7E3] rounded-xl p-4 flex flex-col h-[500px]">
                                <div className="flex-1 overflow-auto space-y-2 p-2">
                                    {msgs.map((m) => (
                                        <div key={m.id} className={`max-w-[70%] p-2 rounded-lg text-sm ${m.sender_id === user.id ? "ml-auto bg-[#2A4740] text-white" : "bg-[#F3F4F1]"}`}>
                                            {m.content}
                                        </div>
                                    ))}
                                </div>
                                {activeThread && (
                                    <form onSubmit={send} className="flex gap-2 pt-2 border-t border-[#E5E7E3]">
                                        <input value={text} onChange={(e) => setText(e.target.value)} className="flex-1 border border-[#CFD3CE] rounded-lg px-3 py-2 text-sm" />
                                        <button className="btn-primary text-sm"><Send className="w-4 h-4" /></button>
                                    </form>
                                )}
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
            <Footer />
        </div>
    );
}
