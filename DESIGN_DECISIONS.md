# TradeSlot — Architecture, Assumptions & Design Decisions

This document details the architectural choices, tradeoffs, domain assumptions, and future-scope scaling blueprint for the **TradeSlot** multi-channel booking and dispatch backend.

---

## 1. Architectural Overview & Domain Modeling

TradeSlot bridges the gap between **mobile, on-the-road tradespeople** (e.g., plumbers, electricians, locksmiths) and **inbound customer inquiries** arriving across fragmented communication channels (WhatsApp, Website Live Chat, SMS, Email).

### Core Pipeline Architecture
```
  Inbound Message (WhatsApp / Webchat)
                 │
                 ▼
  ┌─────────────────────────────────────────┐
  │ Channel-Agnostic Intake Pipeline        │
  │ (Normalizes payload & resolves Customer)│
  └──────────────────┬──────────────────────┘
                     │
                     ▼
  ┌─────────────────────────────────────────┐
  │ Buffer Scheduling Engine                │
  │ (date-fns 30m travel buffer calculation)│
  └──────────────────┬──────────────────────┘
                     │
                     ▼
  ┌─────────────────────────────────────────┐
  │ Billing & Stripe Connect Engine         │
  │ (Destination Charges + Platform Fee Cut)│
  └─────────────────────────────────────────┘
```

---

## 2. Core Assumptions Made During Implementation

### 2.1 Single-Trader MVP with Multi-Tenant Foundation
* **Current Assumption**: The MVP operates with a primary seeded trader (`trader@tradeslot.com`) managing their daily operations.
* **Architectural Preparation**: The database schema is fully relational from day one: `Trader` owns `WorkArea`, `Booking`, `Business`, and `Payment`. Expanding to multi-tenant SaaS requires zero schema refactoring—only adding organization-scoped authorization middleware.

### 2.2 Work-Area Representation
* **Current Assumption**: Work areas are modeled as clean geographical zone descriptors (e.g., `"North London"`, `"Manchester Central"`, `"Brooklyn Zone 1"`) assigned per calendar date (`traderId + date` compound unique key).
* **Rationale**: Simple, high-speed string and zone matching satisfies the daily operational workflow without adding GIS database overhead for MVP stage.

### 2.3 Buffer Scheduling & Conflict Math
* **Current Assumption**: A fixed **30-minute travel-time buffer** is applied before and after each booked appointment window.
* **Math Formulation**:
  For an appointment $A = [A_{start}, A_{end}]$ and an existing booking $B = [B_{start}, B_{end}]$ with buffer $t_{buffer} = 30\text{ min}$:
  $$\text{Conflict} \iff A_{start} < (B_{end} + t_{buffer}) \quad \text{AND} \quad (A_{end} + t_{buffer}) > B_{start}$$
* **Rationale**: Guarantees tradespeople are never forced into back-to-back driving conflicts in traffic, preventing delayed arrivals.

### 2.4 Flat Booking Fee & Stripe Connect Destination Charges
* **Current Assumption**: Each booking operates under a flat service fee structure (e.g., `$50.00` total charge, `$10.00` platform cut, `$40.00` net trader payout).
* **Payment Architecture**: Built using **Stripe Connect Express** accounts with `payment_intent_data.transfer_data.destination` and `application_fee_amount`. Funds flow directly to the trader while TradeSlot automatically captures its platform commission at checkout.
* **Webhook Idempotency**: Stripe webhook events record `stripeEventId` with unique constraints in the `Payment` table, preventing duplicate ledger credits on network retries.

---

## 3. Production Scaling Blueprint & Future Scope

### 3.1 Distributed Concurrency & Double-Booking Prevention (Redis Redlock)
* **Challenge**: When two customers on WhatsApp and Webchat attempt to reserve the exact same slot simultaneously, database transactions could encounter race conditions under high concurrency.
* **Future Solution**: Implement distributed locking via **Redis Redlock**:
  ```typescript
  const lockKey = `lock:slot:${traderId}:${slotDate}:${slotHour}`;
  const lock = await redlock.acquire([lockKey], 5000); // 5-second lock
  try {
    // 1. Conflict check
    // 2. Reserve PENDING booking in PostgreSQL
  } finally {
    await lock.release();
  }
  ```

### 3.2 Asynchronous Job Queues (BullMQ / Redis)
* **Use Case**: Decouple high-latency third-party external API calls (WhatsApp Meta Cloud API messages, SMS dispatches via Twilio, customer email receipts, calendar webhooks).
* **Architecture**:
  * Producers enqueue `SEND_WHATSAPP_CONFIRMATION` or `DISPATCH_STRIPE_REFUND`.
  * Dedicated background worker processes consume jobs with exponential backoff retries and dead-letter queues (DLQ).

### 3.3 Two-Way External Calendar Sync (Google Calendar & Outlook)
* **Goal**: Reflect appointments made outside TradeSlot in the availability calculator.
* **Implementation**:
  1. OAuth2 integration with Google Calendar API / Microsoft Graph API.
  2. Webhook subscription (`watch` channels) to listen for new calendar events created directly by the trader.
  3. When an external calendar event is detected, inject a blocked time interval into TradeSlot's slot generator.

### 3.4 Dynamic Travel Buffers & Route Optimization (Mapbox / OR-Tools)
* **Upgrade**: Replace the fixed 30-minute buffer with dynamic driving estimations based on live traffic:
  * Ingest customer postcodes/addresses.
  * Query **Mapbox Directions API / Google Distance Matrix** for precise point-to-point driving time + 10 min parking cushion.
  * Daily Route Optimization: Use Google OR-Tools (Vehicle Routing Problem) to suggest optimal slot sequences minimizing total fuel and transit time.

### 3.5 Security, Rate Limiting & Observability
* **Rate Limiting**: Tiered rate limiters via `express-rate-limit` backed by Redis:
  * Public endpoints (inbound messages, availability): 60 req/min.
  * Authentication endpoints (login, refresh): 10 req/min (brute-force defense).
* **Observability**:
  * Structured JSON logs via **Winston** / **Pino** with correlation IDs.
  * APM tracing and exception capture using **Sentry**.
  * Health metrics exposed via `/metrics` (Prometheus) and visualized in Grafana.

---

## 4. API Summary Table

| Module | Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/v1/auth/login` | Public | Authenticates trader & issues JWT + HttpOnly cookie |
| **Auth** | `GET` | `/api/v1/auth/me` | Bearer/Cookie | Returns currently authenticated trader profile |
| **Auth** | `POST` | `/api/v1/auth/refresh-token` | Cookie | Rotates refresh token and issues new access token |
| **Work Area** | `GET` | `/api/v1/work-areas/:date` | Bearer/Cookie | Retrieves trader's work zone for given date |
| **Work Area** | `PUT` | `/api/v1/work-areas` | Bearer/Cookie | Sets/updates daily work zone |
| **Customer** | `POST` | `/api/v1/customers` | Bearer/Cookie | Creates customer manually |
| **Customer** | `GET` | `/api/v1/customers` | Bearer/Cookie | Lists all customers with booking counts |
| **Bookings** | `GET` | `/api/v1/bookings/availability` | Public | Returns open slots calculated with 30m travel buffer |
| **Bookings** | `POST` | `/api/v1/bookings` | Public | Creates booking with conflict & buffer check |
| **Bookings** | `GET` | `/api/v1/bookings` | Bearer/Cookie | Lists all bookings with status and date filters |
| **Bookings** | `PATCH`| `/api/v1/bookings/:id/status` | Bearer/Cookie | Transitions booking status (`CONFIRMED`, `COMPLETED`, etc.) |
| **Billing** | `GET` | `/api/v1/billing/config` | Public | Retrieves flat fee configuration & platform cut |
| **Billing** | `GET` | `/api/v1/billing/calculate/:id`| Bearer/Cookie | Returns exact payout & commission breakdown for a booking |
| **Payment** | `POST` | `/api/v1/payments/connect/onboard` | Bearer/Cookie | Generates Stripe Express onboarding URL |
| **Payment** | `GET` | `/api/v1/payments/connect/status` | Bearer/Cookie | Checks live onboarding & payout status from Stripe |
| **Payment** | `POST` | `/api/v1/payments/checkout` | Public | Creates Stripe Checkout session with destination transfer |
| **Payment** | `POST` | `/api/v1/payments/webhook` | Raw Signature | Idempotent webhook receiver for Stripe events |
| **Webchat** | `POST` | `/api/v1/webchat/message` | Public | Ingests web widget chat messages into unified pipeline |
| **WhatsApp**| `POST` | `/api/v1/whatsapp/webhook` | Public | Ingests Meta WhatsApp Cloud API webhooks into pipeline |
