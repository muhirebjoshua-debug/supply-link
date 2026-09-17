import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { api } from "../lib/api";
import { useCurrency } from "../contexts/CurrencyContext";
import { useAuth } from "../contexts/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { MessageCircle, Package, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import StatusPill from "../components/StatusPill";
import useMessageSocket from "../hooks/useMessageSocket";

export default function BuyerDashboard() {
    const { user } = useAuth();
    const { format } = useCurrency();
    const [orders, setOrders] = useState([]);
    const [threads, setThreads] = useState([]);
    const [activeThread, setActiveThread] = useState(null);
    const [msgs, setMsgs] = useState([]);
    const [text, setText] = useState("");
    const [recs, setRecs] = useState([]);
    const [chatOpen, setChatOpen] = useState(false);
    const [chatMsgs, setChatMsgs] = useState([]);
    const [chatInput, setChatInput] = useState("");
    const [chatBusy, setChatBusy] = useState(false);

    useEffect(() => {
        api.get("/orders/mine").then(({ data }) => setOrders(data.data || []));
        api.get("/messages/inbox").then(({ data }) => setThreads(data.data || []));
        api.get("/ai/recommendations").then(({ data }) => setRecs(data.data || [])).catch(() => {});
    }, []);

    // Real-time: subscribe to incoming messages and refresh thread/inbox
    useMessageSocket((m) => {
        // If we're viewing the related thread, append live
        if (activeThread && (m.sender_id === activeThread || m.recipient_id === activeThread)) {
            setMsgs((prev) => (prev.find((x) => x.id === m.id) ? prev : [...prev, m]));
        }
        // Always refresh inbox counts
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

    const sendChat = async (e) => {
        e.preventDefault();
        if (!chatInput) return;
        const my = chatInput;
        setChatMsgs((m) => [...m, { role: "user", text: my }]);
        setChatInput("");
        setChatBusy(true);
        try {
            const { data } = await api.post("/ai/chat", {
                session_id: `buyer-${user.id}`,
                message: my,
            });
            setChatMsgs((m) => [...m, { role: "ai", text: data.data.reply }]);
        } catch (e) {
            toast.error(e.response?.data?.detail || "AI unavailable");
        } finally {
            setChatBusy(false);
        }
    };

    return (
        <div className="bg-[#FAFAF7] min-h-screen">
            <Navbar />
            <div className="container-app py-10">
                <h1 className="font-display text-4xl font-black tracking-tighter mb-2">Hello, {user?.name}</h1>
                <p className="text-[#5C6661] mb-8">Track orders, chat with suppliers, and get recommendations.</p>

                <Tabs defaultValue="orders">
                    <TabsList>
                        <TabsTrigger value="orders" data-testid="tab-orders">My orders</TabsTrigger>
                        <TabsTrigger value="messages" data-testid="tab-messages">Messages</TabsTrigger>
                        <TabsTrigger value="recs" data-testid="tab-recs">Recommended</TabsTrigger>
                    </TabsList>
                    <TabsContent value="orders">
                        <div className="space-y-3 mt-4">
                            {orders.length === 0 && <div className="text-[#5C6661] text-sm">No orders yet.</div>}
                            {orders.map((o) => (
                                <div key={o.id} data-testid={`order-${o.id}`} className="bg-white border border-[#E5E7E3] rounded-xl p-5">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="font-display font-bold">Order #{o.id.slice(0, 8)}</div>
                                            <div className="text-xs text-[#5C6661]">{new Date(o.created_at).toLocaleString()}</div>
                                        </div>
                                        <StatusPill status={o.status} />
                                    </div>
                                    <div className="mt-3 text-sm space-y-1">
                                        {o.items.map((it) => (
                                            <div key={it.product_id} className="flex justify-between">
                                                <span>{it.product_name} × {it.quantity}</span>
                                                <span>{format(it.subtotal_rwf)}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex justify-between items-center mt-3 pt-3 border-t border-[#E5E7E3]">
                                        <div className="text-sm text-[#5C6661]">Payment: <b className={o.payment_status === "success" ? "text-[#22C55E]" : o.payment_status === "failed" ? "text-[#EF4444]" : "text-[#F59E0B]"}>{o.payment_status}</b></div>
                                        <div className="font-display font-black text-lg">{format(o.total_rwf)}</div>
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
                                    <button
                                        key={t.other_id}
                                        onClick={() => openThread(t.other_id)}
                                        data-testid={`thread-${t.other_id}`}
                                        className={`w-full text-left p-3 rounded-lg hover:bg-[#F3F4F1] ${activeThread === t.other_id ? "bg-[#F3F4F1]" : ""}`}
                                    >
                                        <div className="font-medium">{t.other_name}</div>
                                        <div className="text-xs text-[#5C6661] truncate">{t.last_message}</div>
                                        {t.unread > 0 && <span className="inline-block mt-1 text-[10px] bg-[#C8553D] text-white px-2 rounded-full">{t.unread} unread</span>}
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
                                        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" className="flex-1 border border-[#CFD3CE] rounded-lg px-3 py-2 text-sm" data-testid="msg-input" />
                                        <button className="btn-primary text-sm" data-testid="msg-send"><Send className="w-4 h-4" /></button>
                                    </form>
                                )}
                            </div>
                        </div>
                    </TabsContent>
                    <TabsContent value="recs">
                        <div className="mt-4">
                            {recs.length === 0 && <div className="text-sm text-[#5C6661]">No recommendations yet.</div>}
                            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                {recs.map((p) => (
                                    <a key={p.id} href={`/products/${p.id}`} className="bg-white border border-[#E5E7E3] rounded-xl overflow-hidden hover:-translate-y-1 transition">
                                        <div className="aspect-[4/3] bg-[#F3F4F1]">
                                            <img src={p.images?.[0]} alt={p.name} className="w-full h-full object-cover" />
                                        </div>
                                        <div className="p-3">
                                            <div className="font-display font-bold text-sm">{p.name}</div>
                                            <div className="text-xs text-[#C8553D] font-bold">{format(p.selling_price_rwf)}</div>
                                        </div>
                                    </a>
                                ))}
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </div>

            {/* Floating AI assistant */}
            <button onClick={() => setChatOpen(!chatOpen)} data-testid="ai-toggle" className="fixed bottom-6 right-6 btn-primary shadow-xl z-40">
                <Sparkles className="w-4 h-4" /> {chatOpen ? "Close" : "Ask AI"}
            </button>
            {chatOpen && (
                <div className="fixed bottom-24 right-6 w-96 bg-white border border-[#E5E7E3] rounded-xl shadow-2xl flex flex-col max-h-[70vh] z-40">
                    <div className="p-3 border-b border-[#E5E7E3] font-display font-bold flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#C8553D]" /> SupplyLink Assistant
                    </div>
                    <div className="flex-1 overflow-auto p-3 space-y-2 text-sm">
                        {chatMsgs.length === 0 && (
                            <div className="text-[#5C6661] text-xs">
                                Ask anything: "Find rice suppliers", "How do I pay?", "Bulk cement discount?"
                            </div>
                        )}
                        {chatMsgs.map((m, i) => (
                            <div key={i} className={`max-w-[85%] p-2 rounded-lg ${m.role === "user" ? "ml-auto bg-[#2A4740] text-white" : "bg-[#F3F4F1]"}`}>
                                {m.text}
                            </div>
                        ))}
                        {chatBusy && <div className="text-xs text-[#5C6661]">Thinking…</div>}
                    </div>
                    <form onSubmit={sendChat} className="p-2 border-t border-[#E5E7E3] flex gap-2">
                        <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Your question…" data-testid="ai-chat-input" className="flex-1 border border-[#CFD3CE] rounded-lg px-3 py-2 text-sm" />
                        <button disabled={chatBusy} className="btn-primary text-sm" data-testid="ai-chat-send"><Send className="w-4 h-4" /></button>
                    </form>
                </div>
            )}

            <Footer />
        </div>
    );
}
