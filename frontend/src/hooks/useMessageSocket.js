import { useEffect, useRef } from "react";

/**
 * Opens a WebSocket to the backend for real-time messages.
 * Calls `onMessage(data)` for each `{type: "message", data: ...}` frame.
 * Auto-reconnects on close after 2s.
 */
export default function useMessageSocket(onMessage) {
    const wsRef = useRef(null);
    const timerRef = useRef(null);
    const mountedRef = useRef(true);

    useEffect(() => {
        mountedRef.current = true;
        const token = localStorage.getItem("sl_token");
        if (!token) return;

        const backendUrl = process.env.REACT_APP_BACKEND_URL || "";
        const wsUrl = backendUrl.replace(/^http/, "ws") + `/api/ws/messages?token=${encodeURIComponent(token)}`;

        const open = () => {
            try {
                const ws = new WebSocket(wsUrl);
                wsRef.current = ws;
                ws.onmessage = (ev) => {
                    try {
                        const msg = JSON.parse(ev.data);
                        if (msg?.type === "message") onMessage?.(msg.data);
                    } catch {}
                };
                ws.onclose = () => {
                    if (mountedRef.current) {
                        timerRef.current = setTimeout(open, 2000);
                    }
                };
                ws.onerror = () => ws.close();
            } catch {}
        };
        open();

        return () => {
            mountedRef.current = false;
            if (timerRef.current) clearTimeout(timerRef.current);
            if (wsRef.current) {
                try {
                    wsRef.current.close();
                } catch {}
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
}
