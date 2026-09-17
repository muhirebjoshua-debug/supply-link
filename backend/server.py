"""SupplyLink FastAPI backend - single entrypoint."""
from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
import secrets
from datetime import datetime, timezone, timedelta
from typing import Optional, List

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, Query, UploadFile, File, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import io
import uuid

from storage import init_storage, put_object, get_object, APP_NAME, MIME_TYPES
from ws_manager import manager

from models import (
    RegisterIn, LoginIn, UserOut,
    ForgotPasswordIn, ResetPasswordIn,
    CategoryIn, CategoryOut,
    ProductIn, ProductOut,
    OrderIn, OrderOut, OrderStatusIn, OrderItemOut,
    PaymentConfirmIn, PaymentOut,
    DeliveryAssignIn, DeliveryStatusIn, DeliveryOut,
    MessageIn, MessageOut,
    ReviewIn, ReviewOut,
    AIDescribeIn, AIChatIn, AISettingsIn,
    ApiResponse, new_id, now_iso,
)
from auth_utils import (
    hash_password, verify_password,
    create_access_token, create_refresh_token,
    set_auth_cookies, clear_auth_cookies,
    get_current_user_from_request, decode_token,
)
from seed import seed_all


logger = logging.getLogger("supplylink")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="SupplyLink API")
api = APIRouter(prefix="/api")


async def current_user(request: Request):
    return await get_current_user_from_request(request, db)


def require_role(*roles):
    async def _dep(request: Request):
        user = await current_user(request)
        if user["role"] not in roles:
            raise HTTPException(status_code=403, detail="Forbidden")
        return user
    return _dep


def ok(data=None, message=""):
    return {"success": True, "message": message, "data": data}


# =============== STARTUP ===============
@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.products.create_index("name")
    await db.products.create_index("category_id")
    await db.products.create_index("supplier_id")
    await db.orders.create_index("buyer_id")
    await db.orders.create_index("status")
    await db.messages.create_index([("sender_id", 1), ("recipient_id", 1)])
    await db.reviews.create_index("product_id")
    await seed_all(db)
    # Initialize object storage (non-blocking if it fails)
    init_storage()
    # Write test credentials
    memory_dir = Path("/app/memory")
    memory_dir.mkdir(exist_ok=True)
    (memory_dir / "test_credentials.md").write_text(
        "# SupplyLink Test Credentials\n\n"
        "## Admin (hidden access at /admin)\n"
        f"- Email: {os.environ.get('ADMIN_EMAIL')}\n"
        f"- Password: {os.environ.get('ADMIN_PASSWORD')}\n"
        "- Role: admin\n\n"
        "## Demo Supplier\n"
        "- Email: akagera@supplylink.rw\n"
        "- Password: Supplier@123\n"
        "- Role: supplier\n\n"
        "## Demo Buyer\n"
        "- Email: buyer@supplylink.rw\n"
        "- Password: Buyer@123\n"
        "- Role: buyer\n\n"
        "## Auth endpoints\n"
        "- POST /api/auth/register\n"
        "- POST /api/auth/login\n"
        "- GET  /api/auth/me\n"
        "- POST /api/auth/logout\n"
    )
    logger.info("Startup complete (seed + indexes).")


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


# =============== AUTH ===============
MAX_FAILED_ATTEMPTS = 5
LOCKOUT_MINUTES = 15


def _sanitize_user(u):
    u = dict(u)
    u["id"] = u.pop("_id")
    u.pop("password_hash", None)
    return u


def _client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for", "")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


async def _check_lockout(identifier: str):
    rec = await db.login_attempts.find_one({"_id": identifier})
    if not rec:
        return
    locked_until = rec.get("locked_until")
    if locked_until and datetime.now(timezone.utc) < datetime.fromisoformat(locked_until):
        mins = max(1, int((datetime.fromisoformat(locked_until) - datetime.now(timezone.utc)).total_seconds() // 60))
        raise HTTPException(status_code=429, detail=f"Too many failed attempts. Try again in {mins} minute(s).")


async def _record_failed(identifier: str):
    rec = await db.login_attempts.find_one({"_id": identifier})
    count = (rec or {}).get("count", 0) + 1
    update = {"count": count, "last_at": now_iso()}
    if count >= MAX_FAILED_ATTEMPTS:
        update["locked_until"] = (datetime.now(timezone.utc) + timedelta(minutes=LOCKOUT_MINUTES)).isoformat()
        update["count"] = 0
    await db.login_attempts.update_one({"_id": identifier}, {"$set": update}, upsert=True)


async def _clear_failed(identifier: str):
    await db.login_attempts.delete_one({"_id": identifier})


@api.post("/auth/register")
async def register(payload: RegisterIn, response: Response):
    email = payload.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    uid = new_id()
    doc = {
        "_id": uid,
        "email": email,
        "password_hash": hash_password(payload.password),
        "name": payload.name,
        "role": payload.role,
        "phone": payload.phone,
        "business_name": payload.business_name,
        "created_at": now_iso(),
    }
    await db.users.insert_one(doc)
    access = create_access_token(uid, email, payload.role)
    refresh = create_refresh_token(uid)
    set_auth_cookies(response, access, refresh)
    return ok(_sanitize_user(doc), "Registered")


@api.post("/auth/login")
async def login(payload: LoginIn, request: Request, response: Response):
    email = payload.email.lower()
    identifier = f"{_client_ip(request)}:{email}"
    await _check_lockout(identifier)
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        await _record_failed(identifier)
        raise HTTPException(status_code=401, detail="Invalid credentials")
    await _clear_failed(identifier)
    access = create_access_token(user["_id"], email, user["role"])
    refresh = create_refresh_token(user["_id"])
    set_auth_cookies(response, access, refresh)
    return ok({**_sanitize_user(user), "access_token": access}, "Logged in")


@api.post("/auth/forgot-password")
async def forgot_password(payload: ForgotPasswordIn, request: Request):
    """Always returns 200 to avoid email enumeration. Logs reset link to server logs."""
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if user:
        token = secrets.token_urlsafe(32)
        expires = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
        await db.password_reset_tokens.insert_one({
            "_id": new_id(),
            "token": token,
            "user_id": user["_id"],
            "used": False,
            "expires_at": datetime.now(timezone.utc) + timedelta(hours=1),
            "created_at": now_iso(),
        })
        # In production, email this. For now log it.
        logger.info(f"Password reset token for {email}: {token} (expires {expires})")
    return ok({"message": "If that email exists, a reset link has been generated."})


@api.post("/auth/reset-password")
async def reset_password(payload: ResetPasswordIn):
    rec = await db.password_reset_tokens.find_one({"token": payload.token})
    if not rec or rec.get("used"):
        raise HTTPException(status_code=400, detail="Invalid or used token")
    expires = rec.get("expires_at")
    if isinstance(expires, str):
        expires = datetime.fromisoformat(expires)
    if expires and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires and datetime.now(timezone.utc) > expires:
        raise HTTPException(status_code=400, detail="Token expired")
    await db.users.update_one({"_id": rec["user_id"]}, {"$set": {"password_hash": hash_password(payload.password)}})
    await db.password_reset_tokens.update_one({"_id": rec["_id"]}, {"$set": {"used": True}})
    return ok(None, "Password has been reset. Please sign in.")


@api.post("/auth/logout")
async def logout(response: Response, user=Depends(current_user)):
    clear_auth_cookies(response)
    return ok(None, "Logged out")


@api.get("/auth/me")
async def me(user=Depends(current_user)):
    return ok(user)


# =============== USERS ===============
@api.get("/users/suppliers")
async def list_suppliers():
    suppliers = await db.users.find({"role": "supplier"}, {"password_hash": 0}).to_list(1000)
    for s in suppliers:
        s["id"] = s.pop("_id")
    return ok(suppliers)


@api.get("/users/buyers")
async def list_buyers(admin=Depends(require_role("admin"))):
    buyers = await db.users.find({"role": "buyer"}, {"password_hash": 0}).to_list(1000)
    for b in buyers:
        b["id"] = b.pop("_id")
    return ok(buyers)


# =============== CATEGORIES ===============
@api.get("/categories")
async def list_categories():
    cats = await db.categories.find({}).to_list(1000)
    for c in cats:
        c["id"] = c.pop("_id")
    return ok(cats)


@api.post("/categories")
async def create_category(payload: CategoryIn, admin=Depends(require_role("admin"))):
    cid = new_id()
    doc = {"_id": cid, **payload.model_dump()}
    await db.categories.insert_one(doc)
    doc["id"] = doc.pop("_id")
    return ok(doc, "Category created")


@api.delete("/categories/{cid}")
async def delete_category(cid: str, admin=Depends(require_role("admin"))):
    await db.categories.delete_one({"_id": cid})
    return ok(None, "Deleted")


# =============== PRODUCTS ===============
async def _enrich_product(p):
    p["id"] = p.pop("_id")
    cat = await db.categories.find_one({"_id": p.get("category_id")})
    p["category_name"] = cat["name"] if cat else None
    sup = await db.users.find_one({"_id": p.get("supplier_id")}, {"name": 1, "business_name": 1})
    p["supplier_name"] = (sup.get("business_name") or sup.get("name")) if sup else None
    p["commission_rwf"] = round(p["selling_price_rwf"] - p["base_price_rwf"], 2)
    # reviews
    reviews = await db.reviews.find({"product_id": p["id"]}, {"_id": 0, "rating": 1}).to_list(1000)
    if reviews:
        p["avg_rating"] = round(sum(r["rating"] for r in reviews) / len(reviews), 1)
        p["review_count"] = len(reviews)
    else:
        p["avg_rating"] = 0
        p["review_count"] = 0
    return p


@api.get("/products")
async def list_products(
    q: Optional[str] = None,
    category_id: Optional[str] = None,
    supplier_id: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    location: Optional[str] = None,
    in_stock: Optional[bool] = None,
):
    flt = {}
    if q:
        flt["name"] = {"$regex": q, "$options": "i"}
    if category_id:
        flt["category_id"] = category_id
    if supplier_id:
        flt["supplier_id"] = supplier_id
    if location:
        flt["location"] = location
    if min_price is not None or max_price is not None:
        pf = {}
        if min_price is not None:
            pf["$gte"] = min_price
        if max_price is not None:
            pf["$lte"] = max_price
        flt["selling_price_rwf"] = pf
    if in_stock:
        flt["stock"] = {"$gt": 0}
    items = await db.products.find(flt).sort("created_at", -1).to_list(500)
    items = [await _enrich_product(p) for p in items]
    return ok(items)


@api.get("/products/{pid}")
async def get_product(pid: str):
    p = await db.products.find_one({"_id": pid})
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return ok(await _enrich_product(p))


@api.post("/products")
async def create_product(payload: ProductIn, admin=Depends(require_role("admin"))):
    pid = new_id()
    doc = {"_id": pid, **payload.model_dump(), "created_at": now_iso()}
    await db.products.insert_one(doc)
    return ok(await _enrich_product(doc), "Product created")


@api.put("/products/{pid}")
async def update_product(pid: str, payload: ProductIn, admin=Depends(require_role("admin"))):
    upd = payload.model_dump()
    result = await db.products.update_one({"_id": pid}, {"$set": upd})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    p = await db.products.find_one({"_id": pid})
    return ok(await _enrich_product(p), "Product updated")


@api.delete("/products/{pid}")
async def delete_product(pid: str, admin=Depends(require_role("admin"))):
    await db.products.delete_one({"_id": pid})
    return ok(None, "Deleted")


# =============== ORDERS ===============
async def _enrich_order(o):
    o["id"] = o.pop("_id")
    buyer = await db.users.find_one({"_id": o.get("buyer_id")}, {"name": 1, "business_name": 1})
    o["buyer_name"] = (buyer.get("business_name") or buyer.get("name")) if buyer else None
    return o


@api.post("/orders")
async def create_order(payload: OrderIn, user=Depends(require_role("buyer"))):
    if not payload.items:
        raise HTTPException(status_code=400, detail="No items")
    items_out = []
    total = 0.0
    commission = 0.0
    for it in payload.items:
        p = await db.products.find_one({"_id": it.product_id})
        if not p:
            raise HTTPException(status_code=400, detail=f"Product {it.product_id} not found")
        if p["stock"] < it.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {p['name']}")
        subtotal = p["selling_price_rwf"] * it.quantity
        total += subtotal
        commission += (p["selling_price_rwf"] - p["base_price_rwf"]) * it.quantity
        items_out.append({
            "product_id": p["_id"],
            "product_name": p["name"],
            "quantity": it.quantity,
            "unit_price_rwf": p["selling_price_rwf"],
            "subtotal_rwf": subtotal,
            "supplier_id": p["supplier_id"],
        })
    oid = new_id()
    order_doc = {
        "_id": oid,
        "buyer_id": user["id"],
        "items": items_out,
        "total_rwf": round(total, 2),
        "commission_rwf": round(commission, 2),
        "delivery_address": payload.delivery_address,
        "delivery_phone": payload.delivery_phone,
        "delivery_slot": payload.delivery_slot,
        "payment_method": payload.payment_method,
        "payment_phone": payload.payment_phone,
        "payment_status": "pending",
        "status": "pending",
        "notes": payload.notes or "",
        "created_at": now_iso(),
    }
    await db.orders.insert_one(order_doc)

    # Create pending payment record
    pid = new_id()
    await db.payments.insert_one({
        "_id": pid,
        "order_id": oid,
        "amount_rwf": order_doc["total_rwf"],
        "method": payload.payment_method,
        "phone": payload.payment_phone,
        "transaction_id": f"TX-{pid[:8].upper()}",
        "status": "pending",
        "created_at": now_iso(),
    })

    # Create pending delivery record
    did = new_id()
    await db.deliveries.insert_one({
        "_id": did,
        "order_id": oid,
        "driver_name": None,
        "driver_phone": None,
        "scheduled_at": payload.delivery_slot,
        "status": "pending",
        "created_at": now_iso(),
    })

    return ok(await _enrich_order(order_doc), "Order placed. Confirm payment to proceed.")


@api.get("/orders/mine")
async def my_orders(user=Depends(current_user)):
    if user["role"] == "admin":
        orders = await db.orders.find({}).sort("created_at", -1).to_list(500)
    elif user["role"] == "supplier":
        orders = await db.orders.find({"items.supplier_id": user["id"]}).sort("created_at", -1).to_list(500)
    else:
        orders = await db.orders.find({"buyer_id": user["id"]}).sort("created_at", -1).to_list(500)
    return ok([await _enrich_order(o) for o in orders])


@api.get("/orders")
async def list_orders(admin=Depends(require_role("admin"))):
    orders = await db.orders.find({}).sort("created_at", -1).to_list(1000)
    return ok([await _enrich_order(o) for o in orders])


@api.get("/orders/{oid}")
async def get_order(oid: str, user=Depends(current_user)):
    o = await db.orders.find_one({"_id": oid})
    if not o:
        raise HTTPException(status_code=404, detail="Not found")
    if user["role"] == "buyer" and o["buyer_id"] != user["id"]:
        raise HTTPException(status_code=403, detail="Forbidden")
    if user["role"] == "supplier" and not any(it["supplier_id"] == user["id"] for it in o["items"]):
        raise HTTPException(status_code=403, detail="Forbidden")
    return ok(await _enrich_order(o))


@api.put("/orders/{oid}/status")
async def update_order_status(oid: str, payload: OrderStatusIn, admin=Depends(require_role("admin"))):
    o = await db.orders.find_one({"_id": oid})
    if not o:
        raise HTTPException(status_code=404, detail="Not found")
    await db.orders.update_one({"_id": oid}, {"$set": {"status": payload.status}})
    # sync delivery
    if payload.status == "in_delivery":
        await db.deliveries.update_one({"order_id": oid}, {"$set": {"status": "in_transit"}})
    if payload.status == "delivered":
        await db.deliveries.update_one({"order_id": oid}, {"$set": {"status": "delivered"}})
    o = await db.orders.find_one({"_id": oid})
    return ok(await _enrich_order(o), "Status updated")


# =============== PAYMENTS (MOCK FLUTTERWAVE) ===============
@api.get("/payments")
async def list_payments(admin=Depends(require_role("admin"))):
    pays = await db.payments.find({}).sort("created_at", -1).to_list(1000)
    for p in pays:
        p["id"] = p.pop("_id")
    return ok(pays)


@api.get("/payments/order/{oid}")
async def payment_for_order(oid: str, user=Depends(current_user)):
    p = await db.payments.find_one({"order_id": oid})
    if not p:
        raise HTTPException(status_code=404, detail="No payment record")
    # ownership check: buyer of order, or admin
    order = await db.orders.find_one({"_id": oid}, {"buyer_id": 1})
    if user["role"] != "admin" and (not order or order.get("buyer_id") != user["id"]):
        raise HTTPException(status_code=403, detail="Forbidden")
    p["id"] = p.pop("_id")
    return ok(p)


@api.post("/payments/{pid}/confirm")
async def confirm_payment(pid: str, payload: PaymentConfirmIn, user=Depends(current_user)):
    """MOCK: Simulate MoMo/Airtel confirmation. OTP '123456' succeeds."""
    pay = await db.payments.find_one({"_id": pid})
    if not pay:
        raise HTTPException(status_code=404, detail="Not found")
    # ownership check: buyer of the order, or admin
    order = await db.orders.find_one({"_id": pay["order_id"]}, {"buyer_id": 1})
    if user["role"] != "admin" and (not order or order.get("buyer_id") != user["id"]):
        raise HTTPException(status_code=403, detail="Forbidden")
    if pay["status"] == "success":
        pay["id"] = pay.pop("_id")
        return ok(pay, "Already confirmed")

    success = (payload.otp or "").strip() == "123456"
    new_status = "success" if success else "failed"
    await db.payments.update_one({"_id": pid}, {"$set": {"status": new_status}})
    if success:
        # confirm order & deduct stock
        order = await db.orders.find_one({"_id": pay["order_id"]})
        if order:
            await db.orders.update_one(
                {"_id": order["_id"]},
                {"$set": {"payment_status": "success", "status": "confirmed"}},
            )
            for it in order["items"]:
                await db.products.update_one(
                    {"_id": it["product_id"]},
                    {"$inc": {"stock": -it["quantity"]}},
                )
    else:
        await db.orders.update_one({"_id": pay["order_id"]}, {"$set": {"payment_status": "failed"}})

    pay = await db.payments.find_one({"_id": pid})
    pay["id"] = pay.pop("_id")
    return ok(pay, "Payment confirmed" if success else "Payment failed – retry allowed")


@api.post("/payments/{pid}/retry")
async def retry_payment(pid: str, user=Depends(current_user)):
    pay = await db.payments.find_one({"_id": pid})
    if not pay:
        raise HTTPException(status_code=404, detail="Not found")
    order = await db.orders.find_one({"_id": pay["order_id"]}, {"buyer_id": 1})
    if user["role"] != "admin" and (not order or order.get("buyer_id") != user["id"]):
        raise HTTPException(status_code=403, detail="Forbidden")
    await db.payments.update_one({"_id": pid}, {"$set": {"status": "pending"}})
    pay = await db.payments.find_one({"_id": pid})
    pay["id"] = pay.pop("_id")
    return ok(pay, "Payment reset – please confirm again")


# =============== DELIVERIES ===============
@api.get("/deliveries")
async def list_deliveries(admin=Depends(require_role("admin"))):
    ds = await db.deliveries.find({}).sort("created_at", -1).to_list(1000)
    for d in ds:
        d["id"] = d.pop("_id")
    return ok(ds)


@api.put("/deliveries/{did}/assign")
async def assign_delivery(did: str, payload: DeliveryAssignIn, admin=Depends(require_role("admin"))):
    # prevent double-booking same slot for same driver
    if payload.scheduled_at:
        conflict = await db.deliveries.find_one({
            "_id": {"$ne": did},
            "driver_phone": payload.driver_phone,
            "scheduled_at": payload.scheduled_at,
            "status": {"$in": ["assigned", "in_transit"]},
        })
        if conflict:
            raise HTTPException(status_code=400, detail="Driver already booked for this slot")
    await db.deliveries.update_one({"_id": did}, {"$set": {
        "driver_name": payload.driver_name,
        "driver_phone": payload.driver_phone,
        "scheduled_at": payload.scheduled_at,
        "status": "assigned",
    }})
    d = await db.deliveries.find_one({"_id": did})
    d["id"] = d.pop("_id")
    return ok(d, "Delivery assigned")


@api.put("/deliveries/{did}/status")
async def update_delivery_status(did: str, payload: DeliveryStatusIn, admin=Depends(require_role("admin"))):
    await db.deliveries.update_one({"_id": did}, {"$set": {"status": payload.status}})
    d = await db.deliveries.find_one({"_id": did})
    if payload.status == "in_transit":
        await db.orders.update_one({"_id": d["order_id"]}, {"$set": {"status": "in_delivery"}})
    if payload.status == "delivered":
        await db.orders.update_one({"_id": d["order_id"]}, {"$set": {"status": "delivered"}})
    d["id"] = d.pop("_id")
    return ok(d, "Delivery status updated")


# =============== MESSAGES ===============
@api.post("/messages")
async def send_message(payload: MessageIn, user=Depends(current_user)):
    if not payload.content or not payload.content.strip():
        raise HTTPException(status_code=400, detail="Message content is required")
    if payload.recipient_id == user["id"]:
        raise HTTPException(status_code=400, detail="Cannot message yourself")
    recipient = await db.users.find_one({"_id": payload.recipient_id}, {"_id": 1})
    if not recipient:
        raise HTTPException(status_code=404, detail="Recipient not found")
    mid = new_id()
    doc = {
        "_id": mid,
        "sender_id": user["id"],
        "recipient_id": payload.recipient_id,
        "content": payload.content,
        "product_id": payload.product_id,
        "created_at": now_iso(),
        "read": False,
    }
    await db.messages.insert_one(doc)
    doc["id"] = doc.pop("_id")
    doc["sender_name"] = user.get("name")
    # Real-time push to recipient & sender (for multi-tab sync)
    payload_ws = {"type": "message", "data": doc}
    await manager.send_to(payload.recipient_id, payload_ws)
    await manager.send_to(user["id"], payload_ws)
    return ok(doc, "Sent")


@api.get("/messages/thread/{other_id}")
async def get_thread(other_id: str, user=Depends(current_user)):
    msgs = await db.messages.find({
        "$or": [
            {"sender_id": user["id"], "recipient_id": other_id},
            {"sender_id": other_id, "recipient_id": user["id"]},
        ]
    }).sort("created_at", 1).to_list(1000)
    # enrich
    user_ids = set()
    for m in msgs:
        user_ids.add(m["sender_id"])
    users = {u["_id"]: u for u in await db.users.find({"_id": {"$in": list(user_ids)}}).to_list(100)}
    out = []
    for m in msgs:
        m["id"] = m.pop("_id")
        m["sender_name"] = users.get(m["sender_id"], {}).get("name")
        out.append(m)
    # mark read
    await db.messages.update_many(
        {"sender_id": other_id, "recipient_id": user["id"], "read": False},
        {"$set": {"read": True}},
    )
    return ok(out)


@api.get("/messages/inbox")
async def inbox(user=Depends(current_user)):
    # Get distinct counterparts
    pipeline = [
        {"$match": {"$or": [{"sender_id": user["id"]}, {"recipient_id": user["id"]}]}},
        {"$sort": {"created_at": -1}},
    ]
    msgs = await db.messages.aggregate(pipeline).to_list(1000)
    threads = {}
    for m in msgs:
        other = m["recipient_id"] if m["sender_id"] == user["id"] else m["sender_id"]
        if other not in threads:
            threads[other] = {"other_id": other, "last_message": m["content"], "created_at": m["created_at"], "unread": 0}
        if m["recipient_id"] == user["id"] and not m.get("read"):
            threads[other]["unread"] += 1
    # enrich with user info
    uids = list(threads.keys())
    users = {u["_id"]: u for u in await db.users.find({"_id": {"$in": uids}}, {"name": 1, "business_name": 1, "role": 1}).to_list(100)}
    out = []
    for tid, t in threads.items():
        u = users.get(tid, {})
        t["other_name"] = u.get("business_name") or u.get("name") or "Unknown"
        t["other_role"] = u.get("role")
        out.append(t)
    return ok(out)


# =============== REVIEWS ===============
@api.post("/reviews")
async def create_review(payload: ReviewIn, user=Depends(require_role("buyer"))):
    # user must have purchased product with delivered/confirmed status
    orders = await db.orders.find({
        "buyer_id": user["id"],
        "items.product_id": payload.product_id,
        "status": {"$in": ["confirmed", "in_delivery", "delivered"]},
    }).to_list(1)
    if not orders:
        raise HTTPException(status_code=403, detail="You can only review products you have purchased")
    rid = new_id()
    doc = {
        "_id": rid,
        "product_id": payload.product_id,
        "buyer_id": user["id"],
        "buyer_name": user.get("name"),
        "rating": payload.rating,
        "comment": payload.comment or "",
        "created_at": now_iso(),
    }
    await db.reviews.insert_one(doc)
    doc["id"] = doc.pop("_id")
    return ok(doc, "Review submitted")


@api.get("/reviews/product/{pid}")
async def product_reviews(pid: str):
    reviews = await db.reviews.find({"product_id": pid}).sort("created_at", -1).to_list(500)
    for r in reviews:
        r["id"] = r.pop("_id")
    return ok(reviews)


# =============== AI (Gemini 3 Flash) ===============
async def _ai_enabled(feature: str) -> bool:
    s = await db.settings.find_one({"_id": "ai"})
    if not s:
        return False
    return bool(s.get(feature, False))


async def _gemini_chat(session_id: str, system: str, text: str) -> str:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    api_key = os.environ["EMERGENT_LLM_KEY"]
    chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system).with_model("gemini", "gemini-3-flash-preview")
    return await chat.send_message(UserMessage(text=text))


@api.get("/ai/settings")
async def get_ai_settings():
    s = await db.settings.find_one({"_id": "ai"}) or {}
    s.pop("_id", None)
    return ok(s)


@api.put("/ai/settings")
async def update_ai_settings(payload: AISettingsIn, admin=Depends(require_role("admin"))):
    await db.settings.update_one({"_id": "ai"}, {"$set": payload.model_dump()}, upsert=True)
    s = await db.settings.find_one({"_id": "ai"})
    s.pop("_id", None)
    return ok(s, "AI settings updated")


@api.post("/ai/describe")
async def ai_describe(payload: AIDescribeIn, admin=Depends(require_role("admin"))):
    if not await _ai_enabled("auto_description_enabled"):
        raise HTTPException(status_code=400, detail="AI description generator is disabled")
    try:
        system = "You are a B2B product copywriter for a Rwandan marketplace. Write concise (2-3 sentence) professional product descriptions with key attributes and use cases. Always write in English."
        text = f"Product: {payload.product_name}. Category: {payload.category}. Write a B2B marketplace description in 2-3 sentences."
        out = await _gemini_chat(f"describe-{new_id()}", system, text)
        return ok({"description": out}, "Generated")
    except Exception as e:
        logger.exception("AI describe failed")
        raise HTTPException(status_code=500, detail=f"AI error: {e}")


@api.post("/ai/chat")
async def ai_chat(payload: AIChatIn, user=Depends(current_user)):
    if not await _ai_enabled("chat_assistant_enabled"):
        raise HTTPException(status_code=400, detail="AI chat assistant is disabled")
    try:
        system = ("You are the SupplyLink assistant. You help Rwandan business owners find B2B wholesale products, "
                  "understand orders, deliveries, and MoMo/Airtel payments. Keep answers under 120 words, friendly and practical.")
        reply = await _gemini_chat(payload.session_id, system, payload.message)
        # store the exchange
        await db.ai_conversations.insert_one({
            "session_id": payload.session_id, "user_id": user["id"],
            "message": payload.message, "reply": reply, "created_at": now_iso(),
        })
        return ok({"reply": reply})
    except Exception as e:
        logger.exception("AI chat failed")
        raise HTTPException(status_code=500, detail=f"AI error: {e}")


@api.get("/ai/recommendations")
async def ai_recommendations(user=Depends(current_user), limit: int = 4):
    if not await _ai_enabled("recommendations_enabled"):
        return ok([])
    # Simple: pick top-rated / newest products the user hasn't bought
    bought = set()
    orders = await db.orders.find({"buyer_id": user["id"]}).to_list(100)
    for o in orders:
        for it in o.get("items", []):
            bought.add(it["product_id"])
    q = {}
    if bought:
        q["_id"] = {"$nin": list(bought)}
    items = await db.products.find(q).sort("created_at", -1).to_list(limit)
    items = [await _enrich_product(p) for p in items]
    return ok(items)


# =============== ADMIN ANALYTICS ===============
@api.get("/admin/analytics")
async def admin_analytics(admin=Depends(require_role("admin"))):
    total_orders = await db.orders.count_documents({})
    confirmed = await db.orders.count_documents({"status": {"$in": ["confirmed", "in_delivery", "delivered"]}})
    pending = await db.orders.count_documents({"status": "pending"})
    delivered = await db.orders.count_documents({"status": "delivered"})
    total_products = await db.products.count_documents({})
    total_suppliers = await db.users.count_documents({"role": "supplier"})
    total_buyers = await db.users.count_documents({"role": "buyer"})
    # revenue + commission (from confirmed orders)
    agg = await db.orders.aggregate([
        {"$match": {"payment_status": "success"}},
        {"$group": {"_id": None, "revenue": {"$sum": "$total_rwf"}, "commission": {"$sum": "$commission_rwf"}}},
    ]).to_list(1)
    revenue = agg[0]["revenue"] if agg else 0
    commission = agg[0]["commission"] if agg else 0

    # orders by day (last 14 days)
    orders = await db.orders.find({}, {"created_at": 1, "total_rwf": 1, "payment_status": 1}).to_list(2000)
    by_day = {}
    for o in orders:
        day = (o["created_at"] or "")[:10]
        if not day:
            continue
        d = by_day.setdefault(day, {"day": day, "orders": 0, "revenue": 0})
        d["orders"] += 1
        if o.get("payment_status") == "success":
            d["revenue"] += o.get("total_rwf", 0)
    timeseries = sorted(by_day.values(), key=lambda x: x["day"])[-14:]

    return ok({
        "total_orders": total_orders,
        "confirmed_orders": confirmed,
        "pending_orders": pending,
        "delivered_orders": delivered,
        "total_products": total_products,
        "total_suppliers": total_suppliers,
        "total_buyers": total_buyers,
        "revenue_rwf": revenue,
        "commission_rwf": commission,
        "timeseries": timeseries,
    })


# =============== UPLOADS (Object Storage) ===============
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB

@api.post("/upload")
async def upload_file(file: UploadFile = File(...), admin=Depends(require_role("admin"))):
    data = await file.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File too large (max 5MB)")
    ext = (file.filename.rsplit(".", 1)[-1] if file.filename and "." in file.filename else "bin").lower()
    if ext not in MIME_TYPES:
        raise HTTPException(status_code=400, detail="Only image files are supported (jpg, jpeg, png, gif, webp)")
    content_type = MIME_TYPES[ext]
    path = f"{APP_NAME}/products/{uuid.uuid4()}.{ext}"
    try:
        result = put_object(path, data, content_type)
    except Exception as e:
        logger.exception("Upload failed")
        raise HTTPException(status_code=500, detail=f"Upload failed: {e}")
    stored_path = result["path"]
    await db.files.insert_one({
        "_id": new_id(),
        "storage_path": stored_path,
        "original_filename": file.filename,
        "content_type": content_type,
        "size": result.get("size", len(data)),
        "is_deleted": False,
        "created_at": now_iso(),
    })
    # Public URL served by this backend (relative; frontend prefixes REACT_APP_BACKEND_URL)
    url = f"/api/files/{stored_path}"
    return ok({"url": url, "path": stored_path, "content_type": content_type})


@api.get("/files/{path:path}")
async def serve_file(path: str):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    try:
        data, content_type = get_object(path)
    except Exception:
        raise HTTPException(status_code=404, detail="File not found")
    return StreamingResponse(
        io.BytesIO(data),
        media_type=record.get("content_type", content_type),
        headers={"Cache-Control": "public, max-age=86400"},
    )


# =============== WEBSOCKET (real-time messaging) ===============
@api.websocket("/ws/messages")
async def ws_messages(websocket: WebSocket, token: str = Query(...)):
    # Accept first so we can send a proper close code to the client on auth failure.
    await websocket.accept()
    try:
        payload = decode_token(token)
        if payload.get("type") != "access":
            await websocket.close(code=4401)
            return
        user_id = payload["sub"]
    except Exception:
        await websocket.close(code=4401)
        return
    await manager.connect(user_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        await manager.disconnect(user_id, websocket)
    except Exception:
        await manager.disconnect(user_id, websocket)


# =============== HEALTH ===============
@api.get("/")
async def root():
    return {"message": "SupplyLink API", "status": "ok"}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
