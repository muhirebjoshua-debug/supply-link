# SupplyLink — B2B Marketplace (Rwanda)

## Problem Statement
Build a production-ready B2B marketplace that acts as a gateway between suppliers and business owner buyers, with a hidden enterprise admin dashboard. Admin controls products, pricing (with commission), orders, deliveries and payments. Rwanda-focused with MoMo/Airtel payments, tracked deliveries, reviews, buyer↔supplier messaging, multi-currency (RWF/USD/EUR), multi-language (EN/RW/FR) and optional AI features.

## Architecture
- **Backend**: FastAPI + MongoDB (Motor async driver), JWT auth (role-based: admin / supplier / buyer), UUID string IDs, Pydantic models. All routes prefixed `/api`.
- **Frontend**: React 19 + Tailwind + shadcn/ui, Framer Motion, react-fast-marquee, Recharts.
- **Design**: "Organic & Earthy" — Terracotta (#C8553D) + Deep Forest Green (#2A4740) on cream background. Cabinet Grotesk + Manrope typography.
- **AI**: Gemini 3 Flash via `emergentintegrations` + Universal Emergent LLM key.
- **Payments**: MOCK Flutterwave MoMo/Airtel flow (OTP 123456 succeeds). Retry supported.

## User Personas
1. **Admin** (hidden access at `/admin`) — operates the marketplace, manages all data, earns commission.
2. **Supplier** — sees their admin-managed products + incoming orders + messages.
3. **Buyer** (business owner) — browses catalog, cart, checkout with MoMo/Airtel, reviews, chats with suppliers, gets AI recommendations.

## Core Requirements (static)
- JWT auth with three roles; admin is hidden from UI registration
- Product CRUD by admin only; base price, selling price → auto commission computed
- Currency switcher (RWF default; display-only for USD/EUR; DB stays RWF)
- Language switcher (EN/RW/FR, persisted in localStorage)
- Orders: `pending → confirmed → in_delivery → delivered` (+cancelled)
- Payments: `pending → success/failed`, retries allowed
- Deliveries sync with order status; double-booking prevented
- Reviews only after purchase
- Messaging: buyer↔supplier threads with inbox
- AI: admin toggles 3 features (recommendations, auto description, chat assistant)

## What's been implemented (2026-04-23)
- [x] Backend: 30+ API endpoints covering auth, users, categories, products, orders, payments (mock Flutterwave), deliveries, messages, reviews, AI (describe/chat/recommendations/settings), admin analytics
- [x] Admin + supplier + buyer seed accounts + 6 categories + 8 sample products on startup
- [x] Frontend pages: Home (hero video + categories + featured + how-it-works + CTA), Products (filters: search, category, price, location, in-stock), ProductDetail (reviews + messaging), Cart, 3-step Checkout (details → MoMo/Airtel OTP → confirmation), Login, Register (role picker)
- [x] Buyer dashboard (orders, messages, AI recs, floating AI chat assistant)
- [x] Supplier dashboard (products, incoming orders, messages)
- [x] Admin dashboard with sidebar: Dashboard (KPIs + chart), Suppliers, Buyers, Products CRUD (+ AI description generator + image upload), Orders (+ status updates), Deliveries (assign driver + double-book prevention), Payments, Analytics, AI Settings (toggle on/off), Settings
- [x] Navbar: currency switcher, language switcher, cart indicator, user menu
- [x] data-testid coverage across all interactive elements
- [x] Backend test suite: 44/44 core + 14/14 enhancements = **58/58 passing**

## Enhancement round 2 (2026-04-23)
- [x] **Object-storage image uploads**: `POST /api/upload` (admin only, 5MB cap, image-only) via Emergent object storage. Images served at `GET /api/files/{path}`. Admin Products modal now has an Upload button with preview.
- [x] **Payment ownership checks**: `POST /api/payments/{pid}/confirm`, `POST /api/payments/{pid}/retry`, `GET /api/payments/order/{oid}` now require order buyer or admin (403 otherwise).
- [x] **Real-time messaging via WebSocket**: `/api/ws/messages?token={access_token}` endpoint with `ConnectionManager` broadcasting to recipient + sender. Buyer & Supplier dashboards subscribe via `useMessageSocket` hook with auto-reconnect.

## Enhancement round 3 (2026-04-23)
- [x] **Hero video component**: Extracted `/app/frontend/src/components/HeroVideo.jsx` — isolated, multi-source video, mobile-fallback image, graceful error fallback.
- [x] **Brute-force lockout**: 5 failed attempts per `{ip}:{email}` → 15-minute lockout (HTTP 429). Cleared on successful login. Scoped per email (locking A doesn't affect B).
- [x] **Password reset flow**: `POST /api/auth/forgot-password` (returns 200 always to prevent enumeration; logs `secrets.token_urlsafe(32)` token) + `POST /api/auth/reset-password` (single-use, 1-hour expiry via TTL index). Frontend pages `/forgot-password` and `/reset-password` with "Forgot?" link on Login.
- [x] **Message validation**: `POST /api/messages` now validates recipient existence (404), empty content (400), and self-messaging (400).
- [x] Tests: **72/72 passing** (44 core + 14 round-2 + 14 security).

## Prioritized Backlog (remaining)
### P1
- Replace MOCK payments with real Flutterwave integration (public/secret/encryption keys + webhook)
- Real-time messaging (WebSocket) instead of polling
- Image upload (integrate object storage) for product photos — today uses URL strings
- Brute-force lockout on `/api/auth/login`
- Ownership checks on `/api/payments/{pid}/confirm` and `/api/payments/order/{oid}`

### P2
- Supplier self-serve product editing (currently admin-only by design)
- Password reset flow (forgot / reset)
- Email / SMS notifications (SendGrid / Twilio) for order + payment events
- Advanced analytics: revenue by category, supplier leaderboard
- Pagination + virtualized product list for large catalogs
- Translate seeded data & AI responses to RW/FR automatically
- Add production hero video (custom 3D truck render)

## Test Credentials
- Admin: `admin@supplylink.rw` / `Admin@123`
- Supplier: `akagera@supplylink.rw` / `Supplier@123`
- Buyer: `buyer@supplylink.rw` / `Buyer@123`
- Payment OTP for mock confirmation: **123456**

## API Envelope
All endpoints return `{ success: bool, message: str, data: any }`.
