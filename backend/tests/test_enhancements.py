"""Tests for NEW enhancements: uploads (object storage), payment ownership, and WebSocket messaging."""
import os
import io
import uuid
import json
import asyncio
import pytest
import requests
import websockets

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
WS_BASE = BASE_URL.replace("https://", "wss://").replace("http://", "ws://")


# 1x1 transparent PNG (tiny, valid)
_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\rIDATx\x9cc\x00"
    b"\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
)


# ---------------- Helpers ----------------
def _login(email, password):
    r = requests.post(f"{BASE_URL}/api/auth/login",
                      json={"email": email, "password": password}, timeout=30)
    if r.status_code != 200:
        pytest.skip(f"Login failed for {email}: {r.status_code} {r.text}")
    data = r.json()["data"]
    return data["access_token"], data


def _register_buyer(email, password="Test@1234", name="Second Buyer"):
    r = requests.post(f"{BASE_URL}/api/auth/register", json={
        "email": email, "password": password, "name": name, "role": "buyer",
        "phone": "0788000001"
    }, timeout=30)
    assert r.status_code == 200, r.text
    # register doesn't return access_token; login
    return _login(email, password)


# ---------------- /api/upload ----------------
class TestUpload:
    def test_upload_requires_auth(self):
        r = requests.post(f"{BASE_URL}/api/upload",
                          files={"file": ("x.png", _PNG, "image/png")}, timeout=30)
        assert r.status_code == 401, r.text

    def test_upload_buyer_forbidden(self):
        token, _ = _login("buyer@supplylink.rw", "Buyer@123")
        r = requests.post(f"{BASE_URL}/api/upload",
                          headers={"Authorization": f"Bearer {token}"},
                          files={"file": ("x.png", _PNG, "image/png")}, timeout=30)
        assert r.status_code == 403, r.text

    def test_upload_supplier_forbidden(self):
        token, _ = _login("akagera@supplylink.rw", "Supplier@123")
        r = requests.post(f"{BASE_URL}/api/upload",
                          headers={"Authorization": f"Bearer {token}"},
                          files={"file": ("x.png", _PNG, "image/png")}, timeout=30)
        assert r.status_code == 403, r.text

    def test_upload_rejects_non_image(self):
        token, _ = _login("admin@supplylink.rw", "Admin@123")
        r = requests.post(f"{BASE_URL}/api/upload",
                          headers={"Authorization": f"Bearer {token}"},
                          files={"file": ("evil.exe", b"MZ\x90\x00", "application/octet-stream")},
                          timeout=30)
        assert r.status_code == 400, r.text

    def test_upload_admin_png_success_and_roundtrip(self):
        token, _ = _login("admin@supplylink.rw", "Admin@123")
        r = requests.post(f"{BASE_URL}/api/upload",
                          headers={"Authorization": f"Bearer {token}"},
                          files={"file": ("tiny.png", _PNG, "image/png")}, timeout=60)
        if r.status_code != 200:
            pytest.skip(f"Upload failed (likely external storage unavailable): {r.status_code} {r.text[:200]}")
        body = r.json()
        assert body["success"] is True
        data = body["data"]
        assert data["content_type"] == "image/png"
        assert data["url"].startswith("/api/files/supplylink/products/")
        assert data["path"].startswith("supplylink/products/")

        # Fetch the file back publicly (no auth)
        full = f"{BASE_URL}{data['url']}"
        g = requests.get(full, timeout=60)
        assert g.status_code == 200, g.text
        assert g.headers.get("Content-Type", "").startswith("image/png")
        assert g.content == _PNG, f"bytes mismatch: got {len(g.content)} want {len(_PNG)}"

    def test_files_unknown_returns_404(self):
        r = requests.get(f"{BASE_URL}/api/files/supplylink/products/does-not-exist-{uuid.uuid4().hex}.png",
                         timeout=30)
        assert r.status_code == 404


# ---------------- Payment Ownership ----------------
@pytest.fixture(scope="module")
def two_buyers_with_order():
    """Buyer A has an active order+payment; Buyer B is a separate buyer for forbidden tests."""
    token_a, user_a = _login("buyer@supplylink.rw", "Buyer@123")
    email_b = f"buyer2_{uuid.uuid4().hex[:6]}@example.com"
    token_b, user_b = _register_buyer(email_b)

    # Place an order as buyer A
    prods = requests.get(f"{BASE_URL}/api/products",
                         params={"in_stock": "true"}).json()["data"]
    if not prods:
        pytest.skip("No in-stock products")
    p = prods[0]
    order = requests.post(
        f"{BASE_URL}/api/orders",
        headers={"Authorization": f"Bearer {token_a}"},
        json={
            "items": [{"product_id": p["id"], "quantity": 1}],
            "delivery_address": "KG TEST", "delivery_phone": "0788111333",
            "delivery_slot": "2026-03-01T10:00:00Z",
            "payment_method": "mtn_momo", "payment_phone": "0788111333",
            "notes": "TEST ownership",
        }, timeout=30,
    )
    assert order.status_code == 200, order.text
    oid = order.json()["data"]["id"]
    pay = requests.get(f"{BASE_URL}/api/payments/order/{oid}",
                       headers={"Authorization": f"Bearer {token_a}"}).json()["data"]
    return {
        "token_a": token_a, "token_b": token_b,
        "order_id": oid, "payment_id": pay["id"],
    }


class TestPaymentOwnership:
    def test_confirm_other_buyer_forbidden(self, two_buyers_with_order):
        pid = two_buyers_with_order["payment_id"]
        r = requests.post(f"{BASE_URL}/api/payments/{pid}/confirm",
                          headers={"Authorization": f"Bearer {two_buyers_with_order['token_b']}"},
                          json={"otp": "123456"}, timeout=30)
        assert r.status_code == 403, r.text

    def test_retry_other_buyer_forbidden(self, two_buyers_with_order):
        pid = two_buyers_with_order["payment_id"]
        r = requests.post(f"{BASE_URL}/api/payments/{pid}/retry",
                          headers={"Authorization": f"Bearer {two_buyers_with_order['token_b']}"},
                          timeout=30)
        assert r.status_code == 403, r.text

    def test_payment_for_order_other_buyer_forbidden(self, two_buyers_with_order):
        oid = two_buyers_with_order["order_id"]
        r = requests.get(f"{BASE_URL}/api/payments/order/{oid}",
                         headers={"Authorization": f"Bearer {two_buyers_with_order['token_b']}"},
                         timeout=30)
        assert r.status_code == 403, r.text

    def test_payment_for_order_admin_ok(self, two_buyers_with_order):
        admin_token, _ = _login("admin@supplylink.rw", "Admin@123")
        oid = two_buyers_with_order["order_id"]
        r = requests.get(f"{BASE_URL}/api/payments/order/{oid}",
                         headers={"Authorization": f"Bearer {admin_token}"}, timeout=30)
        assert r.status_code == 200
        assert r.json()["data"]["order_id"] == oid

    def test_own_buyer_retry_then_confirm_ok(self, two_buyers_with_order):
        pid = two_buyers_with_order["payment_id"]
        tok_a = two_buyers_with_order["token_a"]
        r = requests.post(f"{BASE_URL}/api/payments/{pid}/retry",
                          headers={"Authorization": f"Bearer {tok_a}"}, timeout=30)
        assert r.status_code == 200
        assert r.json()["data"]["status"] == "pending"
        r2 = requests.post(f"{BASE_URL}/api/payments/{pid}/confirm",
                           headers={"Authorization": f"Bearer {tok_a}"},
                           json={"otp": "123456"}, timeout=30)
        assert r2.status_code == 200
        assert r2.json()["data"]["status"] == "success"

    def test_admin_can_retry(self, two_buyers_with_order):
        # After own buyer confirmed, admin can also retry (ownership allows admin)
        admin_token, _ = _login("admin@supplylink.rw", "Admin@123")
        pid = two_buyers_with_order["payment_id"]
        r = requests.post(f"{BASE_URL}/api/payments/{pid}/retry",
                          headers={"Authorization": f"Bearer {admin_token}"}, timeout=30)
        assert r.status_code == 200


# ---------------- WebSocket /api/ws/messages ----------------
def _run(coro):
    return asyncio.get_event_loop().run_until_complete(coro)


@pytest.fixture(scope="module")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


class TestWebSocket:
    def test_ws_invalid_token_closes_4401(self, event_loop):
        async def run():
            url = f"{WS_BASE}/api/ws/messages?token=not-a-real-token"
            try:
                async with websockets.connect(url, open_timeout=15, close_timeout=5) as ws:
                    # server may close immediately; try to receive
                    await ws.recv()
                return None
            except websockets.exceptions.ConnectionClosed as e:
                return e.code
            except websockets.exceptions.InvalidStatus as e:
                # some servers reject with HTTP status before upgrade
                return f"status:{e.response.status_code}"
        code = event_loop.run_until_complete(run())
        assert code == 4401, f"Expected close code 4401, got {code}"

    def test_ws_valid_token_and_message_broadcast(self, event_loop):
        # Log in buyer (recipient) and admin (sender)
        buyer_token, buyer_user = _login("buyer@supplylink.rw", "Buyer@123")
        admin_token, admin_user = _login("admin@supplylink.rw", "Admin@123")
        buyer_id = buyer_user["id"]

        async def run():
            url_buyer = f"{WS_BASE}/api/ws/messages?token={buyer_token}"
            url_admin = f"{WS_BASE}/api/ws/messages?token={admin_token}"
            async with websockets.connect(url_buyer, open_timeout=15) as ws_buyer, \
                       websockets.connect(url_admin, open_timeout=15) as ws_admin:
                # give server a beat
                await asyncio.sleep(0.5)

                # Admin sends HTTP message to buyer
                payload = {"recipient_id": buyer_id, "content": f"TEST ws {uuid.uuid4().hex[:6]}"}
                r = requests.post(
                    f"{BASE_URL}/api/messages",
                    headers={"Authorization": f"Bearer {admin_token}"},
                    json=payload, timeout=20,
                )
                assert r.status_code == 200, r.text

                # Both should receive the frame
                async def recv(ws):
                    raw = await asyncio.wait_for(ws.recv(), timeout=10)
                    return json.loads(raw)

                buyer_frame = await recv(ws_buyer)
                admin_frame = await recv(ws_admin)
                return payload["content"], buyer_frame, admin_frame

        content, buyer_frame, admin_frame = event_loop.run_until_complete(run())
        for frame in (buyer_frame, admin_frame):
            assert frame.get("type") == "message"
            assert frame.get("data", {}).get("content") == content
            assert frame.get("data", {}).get("recipient_id") == buyer_id
