# TradeSlot — Multi-Channel Booking & Dispatch Backend

TradeSlot is a production-grade backend engineered for mobile tradespeople (plumbers, electricians, locksmiths) who manage job dispatching across fragmented communication channels (WhatsApp, Webchat, SMS, etc.).

---

## 🌟 Key Features

* **Multi-Channel Intake Pipeline**: A single channel-agnostic ingestion pipeline that normalizes inbound messages from WhatsApp and Webchat, resolves or creates customer records, and dispatches to the booking engine.
* **Buffer-Aware Scheduling Engine**: Dynamic slot generation with configurable **30-minute travel-time buffers** before and after appointments using `date-fns`, preventing back-to-back driving conflicts in traffic.
* **Daily Work-Area Module**: Trader-authenticated endpoints allowing daily zone management (e.g. *"North London"*, *"Zone 1"*), associating requested dates with trader locations.
* **Stripe Connect Integration**:
  * **Express Onboarding**: Programmatic creation of Connected Accounts and hosted onboarding links.
  * **Direct Destination Charges**: Checkout Sessions routing earnings directly to the trader's account (`transfer_data.destination`) with automated platform fee deduction (`application_fee_amount`).
  * **Idempotent Webhooks**: Raw body HMAC signature verification and `stripeEventId` deduplication.
* **Production-Grade Auth & Architecture**: Modular architecture (`interface`, `validation`, `service`, `controller`, `routes`), JWT access & refresh token rotation with `HttpOnly` cookies, strict Zod validation, and centralized error handling.

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Runtime & Language** | Node.js (v20+), TypeScript (ESNext / NodeNext) |
| **Framework** | Express 5 |
| **ORM & Database** | Prisma 7 + PostgreSQL (Neon Serverless) |
| **Payments** | Stripe Connect (Express Accounts & Direct Transfers) |
| **Validation** | Zod v4 |
| **Date & Time Engine** | `date-fns` |
| **Security & Auth** | `bcrypt`, `jsonwebtoken`, `cookie-parser`, `cors` |

---

## 📂 Project Structure

```
src/
├── app.ts                  # Express application setup & middleware stack
├── server.ts               # HTTP server listener & graceful shutdown
├── config/                 # Environment configuration loader
├── errors/                 # AppError custom exception class
├── lib/
│   ├── jwt.ts              # Access & refresh token generator/verifier
│   ├── prisma.ts           # Prisma 7 client with @prisma/adapter-pg
│   └── stripe.ts           # Initialized Stripe SDK client
├── middlewares/
│   ├── auth.ts             # JWT authentication guard
│   ├── errorHandler.ts     # Global error handler (Zod, Prisma, JWT, AppError)
│   ├── notFound.ts         # 404 handler
│   └── validateRequest.ts  # Zod schema request validation middleware
├── modules/
│   ├── auth/               # Authentication & session rotation
│   ├── billing/            # Fee configuration & booking calculation
│   ├── booking/            # 30m buffer scheduling & conflict engine
│   ├── channel/            # Unified intake abstraction pipeline
│   ├── customer/           # Customer management & query services
│   ├── payment/            # Stripe Connect onboarding, checkout & webhooks
│   ├── trader/             # Trader profile services
│   ├── webchat/            # Web widget message receiver
│   ├── whatsapp/           # Meta WhatsApp Cloud API receiver
│   └── work-area/          # Daily geographical work zones
├── routes/                 # Central API route index
├── scripts/                # Database seed script
└── utils/                  # catchAsync & sendResponse helpers
```

---

## 🚀 Getting Started

### 1. Prerequisites
* Node.js (v20 or higher)
* PostgreSQL Database (e.g., Neon PostgreSQL)
* Stripe Account (in Test Mode)

### 2. Installation
```bash
git clone https://github.com/sadiq1020/tradeSlot-backend.git
cd tradeSlot-backend
npm install
```

### 3. Environment Variables
Create a `.env` file in the root directory based on `.env.example`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# Database
DATABASE_URL="postgresql://user:password@host:5432/tradeslot?sslmode=require"

# JWT
JWT_ACCESS_SECRET="your_secure_access_secret"
JWT_ACCESS_EXPIRES_IN="30m"
JWT_REFRESH_SECRET="your_secure_refresh_secret"
JWT_REFRESH_EXPIRES_IN="7d"

# Stripe Connect & Payments
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_CONNECT_RETURN_URL="http://localhost:3000/dashboard/settings?stripe=return"
STRIPE_CONNECT_REFRESH_URL="http://localhost:3000/dashboard/settings?stripe=refresh"
JOB_FLAT_FEE_CENTS=5000
PLATFORM_FLAT_FEE_CENTS=1000
STRIPE_CURRENCY="usd"

# Default Seed Trader
DEFAULT_TRADER_NAME="John Trader"
DEFAULT_TRADER_EMAIL="trader@tradeslot.com"
DEFAULT_TRADER_PASSWORD="Password123!"
```

### 4. Database Migration & Seeding
```bash
# Push schema to PostgreSQL
npx prisma db push

# Seed initial trader
npm run seed
```

### 5. Running the Application
```bash
# Start development server
npm run dev

# Run TypeScript typecheck
npm run typecheck

# Build for production
npm run build
```

---

## 📡 API Endpoints Overview

| Module | Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/v1/auth/login` | Public | Log in trader & set JWT cookie |
| **Auth** | `GET` | `/api/v1/auth/me` | Trader | Get current trader profile |
| **Auth** | `POST` | `/api/v1/auth/refresh-token` | Cookie | Rotate refresh token |
| **Work Area** | `GET` | `/api/v1/work-areas/:date` | Trader | Get work zone for specific date |
| **Work Area** | `PUT` | `/api/v1/work-areas` | Trader | Set or update daily work zone |
| **Customer** | `POST` | `/api/v1/customers` | Trader | Create customer manually |
| **Customer** | `GET` | `/api/v1/customers` | Trader | List customers with booking count |
| **Bookings** | `GET` | `/api/v1/bookings/availability` | Public | Calculate slots with 30m travel buffer |
| **Bookings** | `POST` | `/api/v1/bookings` | Public | Create booking with conflict check |
| **Bookings** | `GET` | `/api/v1/bookings` | Trader | List all bookings with filters |
| **Bookings** | `PATCH`| `/api/v1/bookings/:id/status` | Trader | Update booking status lifecycle |
| **Billing** | `GET` | `/api/v1/billing/config` | Public | View flat fee configuration |
| **Billing** | `GET` | `/api/v1/billing/calculate/:id`| Trader | Calculate payout breakdown |
| **Payment** | `POST` | `/api/v1/payments/connect/onboard` | Trader | Generate Stripe onboarding link |
| **Payment** | `GET` | `/api/v1/payments/connect/status` | Trader | Check live onboarding status |
| **Payment** | `POST` | `/api/v1/payments/checkout` | Public | Create Stripe Checkout session |
| **Payment** | `POST` | `/api/v1/payments/webhook` | Raw | Stripe webhook receiver |
| **Webchat** | `POST` | `/api/v1/webchat/message` | Public | Ingest web widget chat message |
| **WhatsApp**| `POST` | `/api/v1/whatsapp/webhook` | Public | Ingest WhatsApp Cloud API message |

---

## 📖 Architecture & Design Decisions
For in-depth analysis of domain modeling, architectural tradeoffs, double-booking prevention with Redis Redlock, job queues, and scalability roadmap, refer to [DESIGN_DECISIONS.md](./DESIGN_DECISIONS.md).
