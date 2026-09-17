"""WebSocket connection manager for real-time messaging."""
import asyncio
import logging
from typing import Dict, List
from fastapi import WebSocket

logger = logging.getLogger("supplylink.ws")


class ConnectionManager:
    def __init__(self):
        self._conns: Dict[str, List[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, user_id: str, ws: WebSocket):
        # Caller is expected to have already accepted the connection.
        async with self._lock:
            self._conns.setdefault(user_id, []).append(ws)

    async def disconnect(self, user_id: str, ws: WebSocket):
        async with self._lock:
            conns = self._conns.get(user_id, [])
            if ws in conns:
                conns.remove(ws)
            if not conns and user_id in self._conns:
                self._conns.pop(user_id, None)

    async def send_to(self, user_id: str, payload: dict):
        conns = list(self._conns.get(user_id, []))
        for ws in conns:
            try:
                await ws.send_json(payload)
            except Exception as e:
                logger.warning(f"WS send failed: {e}")


manager = ConnectionManager()
