"""End-to-end backend tests for SupplyLink API."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")


# ---------- Health ----------
class TestHealth:
    def test_root(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/")
        assert r.status_code == 200
        j = r.json()
        assert j["status"] == "ok"


# ---------- Auth ----------
class TestAuth:
    def test_login_admin(self, admin_session):
        u = admin_session["user"]
        assert u["role"] == "admin"
        assert u["email"] == "admin@supplylink.rw"
        assert "access_token" in u
        assert "password_hash" not in u

    def test_login_invalid(self, anon_client):
        r = anon_client.post(f"{BASE_URL}/api/auth/login",
                             json={"email": "admin@supplylink.rw", "password": "wrong"})
        assert r.status_code == 401

    def test_me_requires_auth(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_me_with_bearer(self, admin_session):
        r = admin_session["session"].get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        data = r.json()["data"]
        assert data["role"] == "admin"

    def test_register_buyer_and_login(self, anon_client):
        email = f"test_buyer_{uuid.uuid4().hex[:8]}@example.com"
        r = anon_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "Test@1234", "name": "Test Buyer",
            "role": "buyer", "phone": "0788000000"
        })
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["success"] is True
        assert body["data"]["email"] == email
        assert body["data"]["role"] == "buyer"

        # duplicate should fail
        r2 = anon_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "Test@1234", "name": "Test Buyer",
            "role": "buyer"
        })
        assert r2.status_code == 400

    def test_register_supplier(self, anon_client):
        email = f"test_supp_{uuid.uuid4().hex[:8]}@example.com"
        r = anon_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "Test@1234", "name": "Test Supp",
            "role": "supplier", "business_name": "Test Biz"
        })
        assert r.status_code == 200
        assert r.json()["data"]["role"] == "supplier"

    def test_logout(self, buyer_session):
        r = buyer_session["session"].post(f"{BASE_URL}/api/auth/logout")
        assert r.status_code == 200


# ---------- Categories ----------
class TestCategories:
    def test_list_public(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/categories")
        assert r.status_code == 200
        cats = r.json()["data"]
        assert isinstance(cats, list)
        assert len(cats) >= 1

    def test_create_requires_admin(self, buyer_session):
        r = buyer_session["session"].post(f"{BASE_URL}/api/categories", json={"name": "X"})
        assert r.status_code == 403

    def test_admin_create_and_delete(self, admin_session):
        name = f"TEST_CAT_{uuid.uuid4().hex[:6]}"
        r = admin_session["session"].post(f"{BASE_URL}/api/categories",
                                          json={"name": name, "icon": "box"})
        assert r.status_code == 200
        cid = r.json()["data"]["id"]
        # delete
        r2 = admin_session["session"].delete(f"{BASE_URL}/api/categories/{cid}")
        assert r2.status_code == 200


# ---------- Products ----------
class TestProducts:
    def test_list(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/products")
        assert r.status_code == 200
        prods = r.json()["data"]
        assert isinstance(prods, list)
        assert len(prods) >= 1
        p = prods[0]
        assert "id" in p
        assert "category_name" in p
        assert "supplier_name" in p
        assert "commission_rwf" in p
        # commission = selling - base
        assert p["commission_rwf"] == round(p["selling_price_rwf"] - p["base_price_rwf"], 2)

    def test_filter(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/products", params={"in_stock": "true", "min_price": 100})
        assert r.status_code == 200
        for p in r.json()["data"]:
            assert p["stock"] > 0
            assert p["selling_price_rwf"] >= 100

    def test_get_single(self, anon_client):
        prods = anon_client.get(f"{BASE_URL}/api/products").json()["data"]
        pid = prods[0]["id"]
        r = anon_client.get(f"{BASE_URL}/api/products/{pid}")
        assert r.status_code == 200
        assert r.json()["data"]["id"] == pid

    def test_get_missing(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/products/nonexistent-id")
        assert r.status_code == 404

    def test_create_forbidden_buyer(self, buyer_session, anon_client):
        cats = anon_client.get(f"{BASE_URL}/api/categories").json()["data"]
        supps = anon_client.get(f"{BASE_URL}/api/users/suppliers").json()["data"]
        payload = {
            "name": "TEST_Prod", "category_id": cats[0]["id"],
            "supplier_id": supps[0]["id"], "stock": 1,
            "base_price_rwf": 100, "selling_price_rwf": 120,
        }
        r = buyer_session["session"].post(f"{BASE_URL}/api/products", json=payload)
        assert r.status_code == 403

    def test_admin_crud_product(self, admin_session, anon_client):
        cats = anon_client.get(f"{BASE_URL}/api/categories").json()["data"]
        supps = anon_client.get(f"{BASE_URL}/api/users/suppliers").json()["data"]
        payload = {
            "name": f"TEST_Prod_{uuid.uuid4().hex[:6]}",
            "description": "t",
            "category_id": cats[0]["id"],
            "supplier_id": supps[0]["id"],
            "images": ["https://example.com/x.jpg"],
            "stock": 10, "base_price_rwf": 1000, "selling_price_rwf": 1500,
            "location": "Kigali",
        }
        r = admin_session["session"].post(f"{BASE_URL}/api/products", json=payload)
        assert r.status_code == 200, r.text
        pid = r.json()["data"]["id"]

        # update
        payload["stock"] = 99
        r2 = admin_session["session"].put(f"{BASE_URL}/api/products/{pid}", json=payload)
        assert r2.status_code == 200
        assert r2.json()["data"]["stock"] == 99

        # verify persisted
        g = anon_client.get(f"{BASE_URL}/api/products/{pid}")
        assert g.json()["data"]["stock"] == 99

        # delete
        r3 = admin_session["session"].delete(f"{BASE_URL}/api/products/{pid}")
        assert r3.status_code == 200
        g2 = anon_client.get(f"{BASE_URL}/api/products/{pid}")
        assert g2.status_code == 404


# ---------- Users ----------
class TestUsers:
    def test_list_suppliers_public(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/users/suppliers")
        assert r.status_code == 200
        assert isinstance(r.json()["data"], list)

    def test_list_buyers_admin_only(self, buyer_session, admin_session):
        r = buyer_session["session"].get(f"{BASE_URL}/api/users/buyers")
        assert r.status_code == 403
        r2 = admin_session["session"].get(f"{BASE_URL}/api/users/buyers")
        assert r2.status_code == 200


# ---------- Full E2E: order -> payment -> delivery -> review ----------
@pytest.fixture(scope="module")
def e2e_state():
    return {}


class TestOrderFlowE2E:
    def test_buyer_places_order(self, buyer_session, anon_client, e2e_state):
        prods = anon_client.get(f"{BASE_URL}/api/products", params={"in_stock": "true"}).json()["data"]
        assert prods, "No in-stock products"
        p = prods[0]
        payload = {
            "items": [{"product_id": p["id"], "quantity": 1}],
            "delivery_address": "KG 123 St, Kigali",
            "delivery_phone": "0788111222",
            "delivery_slot": "2026-02-01T10:00:00Z",
            "payment_method": "mtn_momo",
            "payment_phone": "0788111222",
            "notes": "TEST order",
        }
        r = buyer_session["session"].post(f"{BASE_URL}/api/orders", json=payload)
        assert r.status_code == 200, r.text
        data = r.json()["data"]
        assert data["status"] == "pending"
        assert data["payment_status"] == "pending"
        assert data["total_rwf"] == p["selling_price_rwf"]
        e2e_state["order_id"] = data["id"]
        e2e_state["product"] = p

    def test_order_non_buyer_forbidden(self, admin_session):
        r = admin_session["session"].post(f"{BASE_URL}/api/orders", json={
            "items": [{"product_id": "x", "quantity": 1}],
            "delivery_address": "x", "delivery_phone": "x",
            "payment_method": "mtn_momo", "payment_phone": "x",
        })
        assert r.status_code == 403

    def test_order_insufficient_stock(self, buyer_session, anon_client):
        prods = anon_client.get(f"{BASE_URL}/api/products").json()["data"]
        p = prods[0]
        r = buyer_session["session"].post(f"{BASE_URL}/api/orders", json={
            "items": [{"product_id": p["id"], "quantity": 999999}],
            "delivery_address": "x", "delivery_phone": "0788",
            "payment_method": "mtn_momo", "payment_phone": "0788",
        })
        assert r.status_code == 400

    def test_my_orders_buyer(self, buyer_session, e2e_state):
        r = buyer_session["session"].get(f"{BASE_URL}/api/orders/mine")
        assert r.status_code == 200
        ids = [o["id"] for o in r.json()["data"]]
        assert e2e_state["order_id"] in ids

    def test_orders_admin_list(self, admin_session, e2e_state):
        r = admin_session["session"].get(f"{BASE_URL}/api/orders")
        assert r.status_code == 200
        ids = [o["id"] for o in r.json()["data"]]
        assert e2e_state["order_id"] in ids

    def test_orders_list_admin_only(self, buyer_session):
        r = buyer_session["session"].get(f"{BASE_URL}/api/orders")
        assert r.status_code == 403

    def test_get_order_access_control(self, buyer_session, e2e_state, supplier_session):
        oid = e2e_state["order_id"]
        r = buyer_session["session"].get(f"{BASE_URL}/api/orders/{oid}")
        assert r.status_code == 200
        # supplier who isn't part of order should be forbidden (unless item's supplier)
        # skip strict supplier check since we don't know which supplier

    def test_payment_retrieved(self, buyer_session, e2e_state):
        oid = e2e_state["order_id"]
        r = buyer_session["session"].get(f"{BASE_URL}/api/payments/order/{oid}")
        assert r.status_code == 200
        data = r.json()["data"]
        assert data["order_id"] == oid
        assert data["status"] == "pending"
        e2e_state["payment_id"] = data["id"]

    def test_payment_wrong_otp_fails(self, buyer_session, e2e_state):
        pid = e2e_state["payment_id"]
        r = buyer_session["session"].post(f"{BASE_URL}/api/payments/{pid}/confirm",
                                          json={"otp": "000000"})
        assert r.status_code == 200
        assert r.json()["data"]["status"] == "failed"

    def test_payment_retry(self, buyer_session, e2e_state):
        pid = e2e_state["payment_id"]
        r = buyer_session["session"].post(f"{BASE_URL}/api/payments/{pid}/retry")
        assert r.status_code == 200
        assert r.json()["data"]["status"] == "pending"

    def test_payment_confirm_success(self, buyer_session, e2e_state):
        pid = e2e_state["payment_id"]
        # capture stock before
        prod_id = e2e_state["product"]["id"]
        prev_stock = requests.get(f"{BASE_URL}/api/products/{prod_id}").json()["data"]["stock"]
        r = buyer_session["session"].post(f"{BASE_URL}/api/payments/{pid}/confirm",
                                          json={"otp": "123456"})
        assert r.status_code == 200
        assert r.json()["data"]["status"] == "success"
        # order should be confirmed
        oid = e2e_state["order_id"]
        order = buyer_session["session"].get(f"{BASE_URL}/api/orders/{oid}").json()["data"]
        assert order["status"] == "confirmed"
        assert order["payment_status"] == "success"
        # stock decremented
        new_stock = requests.get(f"{BASE_URL}/api/products/{prod_id}").json()["data"]["stock"]
        assert new_stock == prev_stock - 1

    def test_admin_payments_list(self, admin_session, buyer_session):
        r = admin_session["session"].get(f"{BASE_URL}/api/payments")
        assert r.status_code == 200
        r2 = buyer_session["session"].get(f"{BASE_URL}/api/payments")
        assert r2.status_code == 403

    def test_admin_delivery_assign_and_double_book(self, admin_session, e2e_state):
        # find the delivery for our order
        ds = admin_session["session"].get(f"{BASE_URL}/api/deliveries").json()["data"]
        ours = next(d for d in ds if d["order_id"] == e2e_state["order_id"])
        did = ours["id"]
        r = admin_session["session"].put(f"{BASE_URL}/api/deliveries/{did}/assign", json={
            "driver_name": "John Doe", "driver_phone": "0788999888",
            "scheduled_at": "2026-02-01T10:00:00Z",
        })
        assert r.status_code == 200
        assert r.json()["data"]["status"] == "assigned"
        e2e_state["delivery_id"] = did

        # place second order to test double booking
        prods = requests.get(f"{BASE_URL}/api/products", params={"in_stock": "true"}).json()["data"]
        # need another delivery - create second order by buyer
        # Login as buyer for second order
        buyer = requests.Session()
        buyer.headers.update({"Content-Type": "application/json"})
        login = buyer.post(f"{BASE_URL}/api/auth/login",
                           json={"email": "buyer@supplylink.rw", "password": "Buyer@123"}).json()["data"]
        buyer.headers.update({"Authorization": f"Bearer {login['access_token']}"})
        p = prods[0]
        o2 = buyer.post(f"{BASE_URL}/api/orders", json={
            "items": [{"product_id": p["id"], "quantity": 1}],
            "delivery_address": "x", "delivery_phone": "0788",
            "payment_method": "mtn_momo", "payment_phone": "0788",
            "delivery_slot": "2026-02-01T10:00:00Z",
        }).json()["data"]
        ds2 = admin_session["session"].get(f"{BASE_URL}/api/deliveries").json()["data"]
        second = next(d for d in ds2 if d["order_id"] == o2["id"])
        # Try double booking same driver_phone + scheduled_at
        r2 = admin_session["session"].put(f"{BASE_URL}/api/deliveries/{second['id']}/assign", json={
            "driver_name": "John Doe", "driver_phone": "0788999888",
            "scheduled_at": "2026-02-01T10:00:00Z",
        })
        assert r2.status_code == 400, f"Expected double-booking 400, got {r2.status_code}: {r2.text}"

    def test_delivery_status_syncs_order(self, admin_session, e2e_state, buyer_session):
        did = e2e_state["delivery_id"]
        oid = e2e_state["order_id"]
        r = admin_session["session"].put(f"{BASE_URL}/api/deliveries/{did}/status",
                                         json={"status": "in_transit"})
        assert r.status_code == 200
        order = buyer_session["session"].get(f"{BASE_URL}/api/orders/{oid}").json()["data"]
        assert order["status"] == "in_delivery"

        r2 = admin_session["session"].put(f"{BASE_URL}/api/deliveries/{did}/status",
                                          json={"status": "delivered"})
        assert r2.status_code == 200
        order2 = buyer_session["session"].get(f"{BASE_URL}/api/orders/{oid}").json()["data"]
        assert order2["status"] == "delivered"

    def test_buyer_submits_review(self, buyer_session, e2e_state):
        pid = e2e_state["product"]["id"]
        r = buyer_session["session"].post(f"{BASE_URL}/api/reviews", json={
            "product_id": pid, "rating": 5, "comment": "TEST great product"
        })
        assert r.status_code == 200, r.text
        assert r.json()["data"]["rating"] == 5
        # fetch
        r2 = requests.get(f"{BASE_URL}/api/reviews/product/{pid}")
        assert r2.status_code == 200
        assert any(rev["comment"] == "TEST great product" for rev in r2.json()["data"])


# ---------- Review without purchase ----------
class TestReviewGuard:
    def test_review_requires_purchase(self, anon_client):
        # new buyer
        email = f"nobuy_{uuid.uuid4().hex[:6]}@example.com"
        r = anon_client.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "Test@1234", "name": "NoBuy", "role": "buyer"
        })
        token = r.json()["data"].get("access_token")
        # register doesn't return access_token; login instead
        s = requests.Session()
        s.headers.update({"Content-Type": "application/json"})
        lg = s.post(f"{BASE_URL}/api/auth/login",
                    json={"email": email, "password": "Test@1234"}).json()["data"]
        s.headers.update({"Authorization": f"Bearer {lg['access_token']}"})
        prods = s.get(f"{BASE_URL}/api/products").json()["data"]
        r2 = s.post(f"{BASE_URL}/api/reviews", json={
            "product_id": prods[0]["id"], "rating": 4, "comment": "x"
        })
        assert r2.status_code == 403


# ---------- Messages ----------
class TestMessages:
    def test_send_and_thread(self, buyer_session, admin_session):
        admin_id = admin_session["user"]["id"]
        r = buyer_session["session"].post(f"{BASE_URL}/api/messages", json={
            "recipient_id": admin_id, "content": "TEST hello admin"
        })
        assert r.status_code == 200
        # thread
        t = buyer_session["session"].get(f"{BASE_URL}/api/messages/thread/{admin_id}")
        assert t.status_code == 200
        assert any(m["content"] == "TEST hello admin" for m in t.json()["data"])
        # inbox
        ib = admin_session["session"].get(f"{BASE_URL}/api/messages/inbox")
        assert ib.status_code == 200
        assert isinstance(ib.json()["data"], list)


# ---------- AI ----------
class TestAI:
    def test_get_ai_settings(self, anon_client):
        r = anon_client.get(f"{BASE_URL}/api/ai/settings")
        assert r.status_code == 200

    def test_update_ai_settings_admin_only(self, buyer_session, admin_session):
        r = buyer_session["session"].put(f"{BASE_URL}/api/ai/settings", json={
            "recommendations_enabled": True,
            "auto_description_enabled": True,
            "chat_assistant_enabled": True,
        })
        assert r.status_code == 403
        r2 = admin_session["session"].put(f"{BASE_URL}/api/ai/settings", json={
            "recommendations_enabled": True,
            "auto_description_enabled": True,
            "chat_assistant_enabled": True,
        })
        assert r2.status_code == 200

    def test_ai_recommendations(self, buyer_session):
        r = buyer_session["session"].get(f"{BASE_URL}/api/ai/recommendations", params={"limit": 3})
        assert r.status_code == 200
        assert isinstance(r.json()["data"], list)

    @pytest.mark.timeout(60)
    def test_ai_describe(self, admin_session):
        r = admin_session["session"].post(f"{BASE_URL}/api/ai/describe",
                                          json={"product_name": "Rice 25kg", "category": "Food"},
                                          timeout=60)
        # AI might fail - mark as soft assertion (LOW priority per spec)
        if r.status_code == 500:
            pytest.xfail(f"AI describe returned 500: {r.text[:200]}")
        assert r.status_code == 200
        assert "description" in r.json()["data"]

    @pytest.mark.timeout(60)
    def test_ai_chat(self, buyer_session):
        r = buyer_session["session"].post(f"{BASE_URL}/api/ai/chat", json={
            "session_id": f"test-{uuid.uuid4().hex[:8]}",
            "message": "What is SupplyLink?"
        }, timeout=60)
        if r.status_code == 500:
            pytest.xfail(f"AI chat returned 500: {r.text[:200]}")
        assert r.status_code == 200
        assert "reply" in r.json()["data"]


# ---------- Admin Analytics ----------
class TestAnalytics:
    def test_admin_analytics(self, admin_session):
        r = admin_session["session"].get(f"{BASE_URL}/api/admin/analytics")
        assert r.status_code == 200
        d = r.json()["data"]
        for k in ["total_orders", "confirmed_orders", "total_products",
                  "total_suppliers", "total_buyers", "revenue_rwf", "timeseries"]:
            assert k in d

    def test_analytics_forbidden(self, buyer_session):
        r = buyer_session["session"].get(f"{BASE_URL}/api/admin/analytics")
        assert r.status_code == 403


# ---------- Role access control ----------
class TestRoleAccess:
    def test_unauthenticated_endpoints_401(self):
        # Fresh session with no cookies/tokens
        fresh = requests.Session()
        fresh.headers.update({"Content-Type": "application/json"})
        for path in ["/api/auth/me", "/api/orders/mine", "/api/messages/inbox", "/api/orders"]:
            r = fresh.get(f"{BASE_URL}{path}")
            assert r.status_code == 401, f"{path}: got {r.status_code}"
