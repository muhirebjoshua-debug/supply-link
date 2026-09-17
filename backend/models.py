"""Pydantic models for SupplyLink."""
from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import List, Optional, Literal
from datetime import datetime, timezone
import uuid


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


# ---------- Auth ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=2)
    role: Literal["buyer", "supplier"] = "buyer"
    phone: Optional[str] = None
    business_name: Optional[str] = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str
    password: str = Field(min_length=6)


class UserOut(BaseModel):
    id: str
    email: EmailStr
    name: str
    role: str
    phone: Optional[str] = None
    business_name: Optional[str] = None
    created_at: str


# ---------- Category ----------
class CategoryIn(BaseModel):
    name: str
    icon: Optional[str] = None
    description: Optional[str] = None


class CategoryOut(BaseModel):
    id: str
    name: str
    icon: Optional[str] = None
    description: Optional[str] = None


# ---------- Product ----------
class ProductIn(BaseModel):
    name: str
    description: Optional[str] = ""
    category_id: str
    supplier_id: str
    images: List[str] = []
    stock: int = 0
    base_price_rwf: float
    selling_price_rwf: float
    location: Optional[str] = "Kigali"


class ProductOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: str
    category_id: str
    category_name: Optional[str] = None
    supplier_id: str
    supplier_name: Optional[str] = None
    images: List[str] = []
    stock: int
    base_price_rwf: float
    selling_price_rwf: float
    commission_rwf: float = 0
    location: str = "Kigali"
    avg_rating: float = 0
    review_count: int = 0
    created_at: str


# ---------- Order ----------
class OrderItemIn(BaseModel):
    product_id: str
    quantity: int = Field(ge=1)


class OrderIn(BaseModel):
    items: List[OrderItemIn]
    delivery_address: str
    delivery_phone: str
    delivery_slot: Optional[str] = None  # ISO datetime string
    payment_method: Literal["mtn_momo", "airtel_money"]
    payment_phone: str
    notes: Optional[str] = ""


class OrderItemOut(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    unit_price_rwf: float
    subtotal_rwf: float
    supplier_id: str


class OrderOut(BaseModel):
    id: str
    buyer_id: str
    buyer_name: Optional[str] = None
    items: List[OrderItemOut]
    total_rwf: float
    commission_rwf: float
    delivery_address: str
    delivery_phone: str
    delivery_slot: Optional[str] = None
    payment_method: str
    payment_phone: str
    payment_status: str
    status: str  # pending / confirmed / in_delivery / delivered / cancelled
    notes: str = ""
    created_at: str


class OrderStatusIn(BaseModel):
    status: Literal["pending", "confirmed", "in_delivery", "delivered", "cancelled"]


# ---------- Payment ----------
class PaymentConfirmIn(BaseModel):
    otp: Optional[str] = "123456"  # mock OTP


class PaymentOut(BaseModel):
    id: str
    order_id: str
    amount_rwf: float
    method: str
    phone: str
    transaction_id: str
    status: str
    created_at: str


# ---------- Delivery ----------
class DeliveryAssignIn(BaseModel):
    driver_name: str
    driver_phone: str
    scheduled_at: Optional[str] = None


class DeliveryStatusIn(BaseModel):
    status: Literal["pending", "assigned", "in_transit", "delivered"]


class DeliveryOut(BaseModel):
    id: str
    order_id: str
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    scheduled_at: Optional[str] = None
    status: str
    created_at: str


# ---------- Message ----------
class MessageIn(BaseModel):
    recipient_id: str
    content: str
    product_id: Optional[str] = None


class MessageOut(BaseModel):
    id: str
    sender_id: str
    sender_name: Optional[str] = None
    recipient_id: str
    content: str
    product_id: Optional[str] = None
    created_at: str
    read: bool = False


# ---------- Review ----------
class ReviewIn(BaseModel):
    product_id: str
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = ""


class ReviewOut(BaseModel):
    id: str
    product_id: str
    buyer_id: str
    buyer_name: Optional[str] = None
    rating: int
    comment: str
    created_at: str


# ---------- AI ----------
class AIDescribeIn(BaseModel):
    product_name: str
    category: Optional[str] = ""


class AIChatIn(BaseModel):
    session_id: str
    message: str


class AISettingsIn(BaseModel):
    recommendations_enabled: bool = True
    auto_description_enabled: bool = True
    chat_assistant_enabled: bool = True


# ---------- Generic ----------
class ApiResponse(BaseModel):
    success: bool = True
    message: str = ""
    data: Optional[dict] = None
