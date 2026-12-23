# 💸 PayFlow — Digital Wallet Platform

<div align="center">

![PayFlow Banner](https://img.shields.io/badge/PayFlow-Digital%20Wallet-6366f1?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0xMiAyQzYuNDggMiAyIDYuNDggMiAxMnM0LjQ4IDEwIDEwIDEwIDEwLTQuNDggMTAtMTBTMTcuNTIgMiAxMiAyek0xMiAyMGMtNC40MSAwLTgtMy41OS04LThzMy41OS04IDgtOCA4IDMuNTkgOCA4LTMuNTkgOC04IDh6bTEtMTNoLTJ2NWwtNC4yNSAyLjU1Ljc1IDEuMjMgNS01VjdoLTF6Ii8+PC9zdmc+)

[![NestJS](https://img.shields.io/badge/NestJS-10.x-E0234E?style=flat-square&logo=nestjs)](https://nestjs.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14.x-000000?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.x-2D3748?style=flat-square&logo=prisma)](https://www.prisma.io/)
[![Better Auth](https://img.shields.io/badge/Better%20Auth-1.16-6366f1?style=flat-square)](https://better-auth.com/)
[![Arcjet](https://img.shields.io/badge/Arcjet-Security-FF4500?style=flat-square)](https://arcjet.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.x-06B6D4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

**A bank-grade, full-stack digital wallet with real-time P2P payments, enterprise security, and multi-provider authentication.**

[Features](#-features) · [Tech Stack](#-tech-stack) · [Getting Started](#-getting-started) · [API Docs](#-api-documentation) · [Security](#-security-overview) · [Contributing](#-contributing)

</div>

---

## 📖 Overview

**PayFlow** is a production-ready digital wallet platform built as a Turborepo monorepo. It demonstrates a modern fintech stack combining real-time peer-to-peer payments, multi-factor authentication, enterprise-grade API security, and rich analytics — all in a sleek dark-themed UI.

> _"Do not save what is left after spending, but spend what is left after saving."_ — Warren Buffett

### Key Value Propositions

- 🔐 **Bank-grade security** — Arcjet multi-tier rate limiting + shield + bot detection + payment PINs
- 🔑 **Flexible authentication** — Email/Password and Google OAuth via Better Auth
- 💳 **Real-time wallet operations** — Add funds, withdraw, send P2P with live balance updates
- 📊 **Actionable analytics** — Month-over-month stats, settlement rates, spending category breakdown
- 📧 **Real OTP delivery** — Password reset via email (Nodemailer/Gmail) + SMS (Twilio / Fast2SMS)
- 🧩 **Monorepo architecture** — Shared types, Prisma client, and config across all apps

---

## ✨ Features

### 🔑 Authentication & Identity

- **Email/Password** sign-up and sign-in with bcrypt hashing
- **Google OAuth** social login via Better Auth
- **JWT tokens** (access + refresh) with HttpOnly cookie handling
- **Better Auth sessions** — dual-mode guard checks BA session before falling back to JWT
- **Forgot Password** flow with real OTP delivery:
  - 📧 Email via Gmail SMTP or any SMTP provider (Nodemailer)
  - 📱 SMS via Twilio or Fast2SMS (Indian gateway)
  - 60-second resend cooldown with live countdown timer
- **Payment PIN** creation, verification, and change
- **Delete Account (Option B Soft-Delete & Data Scrubbing)**:
  - Requires typing `DELETE` to confirm in the UI
  - Sets `isDeleted: true` and logs exact timestamp in `deletedAt`
  - Scrubs private credentials: wipes password hash, payment PIN, avatar, linked OAuth accounts, and bank accounts
  - Revokes all active sessions immediately
  - Frees original email & phone number so user can re-register in the future if desired
  - Locks wallet while preserving historical ledger records for accounting integrity

### 💰 Digital Wallet

- Real-time balance display
- **Add Money** to wallet (simulated bank debit)
- **Withdraw** to linked bank account
- Payment PIN gate on all sensitive operations
- Wallet ID shown on Profile Card for easy P2P discovery
- **Receive Payment QR Code Modal** — clicking **Scan QR** on the Dashboard opens a pop-up card displaying a unique scannable QR code (`qrcode.react`), mixed **PayFlow UPI ID** (`<mobile>.<walletSuffix>@payflow`), optional requested amount embedding, one-click copy, and PNG download

### 💸 P2P Payments

- Send money by **PayFlow UPI ID** (linked to each user's wallet & shown below their Receive QR Code, `<mobile>.<walletSuffix>@payflow`), **QR Code (`upi://pay?...` link or uploaded QR image scan)**, **phone number**, or **wallet ID** with **category tagging** (`P2P Transfers`, `Food & Dining`, `Shopping`, `Bills & Utilities`, `Travel & Fuel`, `Rent & Housing`, etc.)
- Transaction search and **type filter** (all / sent / received)
- Paginated transaction history with timestamps, amounts, and counterparty info
- **PDF Statement Export** — generate & download branded multi-page PDF account statements (powered by `jsPDF` + `jspdf-autotable`) respecting active search and filters
- Full transaction detail view

### 📊 Analytics & Reporting

- **Month-over-month percentage change** for sent, received, and transaction count
- **Settlement rate** — percentage of transactions fully completed
- **Weekly trend** sparkline chart
- **Transaction Category Pie/Donut Chart** — automatic classification from payment category tags, note keywords, and transaction types, with interactive **Spending / All Txns** scope toggle, share percentages, and center total summary
- Spending trends bar chart

### 🏦 Wallet & Payment Sources

- **All-India Bank Directory Pop-up** — displays **6 Major Indian Banks** (`SBI`, `HDFC`, `ICICI`, `Axis`, `Kotak`, `PNB`) statically on top with authentic SVG bank logos, plus **35+ remaining Indian banks** in a searchable scrollable directory
- **Mandatory eKYC & Annual Re-eKYC (with Mandatory OTP)** — bank linking is strictly blocked without active eKYC verified using **12-digit Aadhaar**, **PAN Card**, **Bank-Linked Mobile Number**, and a mandatory **6-digit eKYC OTP** dispatched to both Email and Bank-Linked Mobile (5-minute TTL, bcrypt-hashed & document-bound), generating a **15-digit eKYC Number** with consecutive-year Re-eKYC renewal
- **Open New Bank Account (with Mandatory OTP)** — new users can open an account directly in any selected bank by submitting KYC documents, Name, DOB, Parent/Guardian Name, Structured Address (`Street`, `City`, `District`, `State`, `Pincode`), Annual Income, Occupation, Linked Mobile & Email, optional Nominee Name, and mandatory **6-digit eKYC OTP** verification — randomly generating an **11-digit Account Number**, **15-digit eKYC Number**, **11-digit CIFS Number**, **Random 6-Digit IFSC Code** (`<4-char Bank Code>0<6 random digits>`, e.g. `SBIN0482913`), and showing the formatted **Bank Address**
- Unlink bank accounts & real empty-state when no accounts are linked
- Displays linked bank logos, masked account numbers, Bank Address, 15-digit eKYC badges, and CIFS numbers

### 🛡️ Security (Arcjet Enterprise)

| Tier        | Applied To                        | Rules                                                                   |
| ----------- | --------------------------------- | ----------------------------------------------------------------------- |
| `FINANCIAL` | Add money, withdraw, send payment | Shield, bot detection, `5 req/min` sliding window                       |
| `AUTH`      | Login, forgot/reset password      | Shield, bot detection, `10 req/5min` sliding window                     |
| `SIGNUP`    | Register                          | Shield, bot detection, `validateEmail` (disposable block), `5 req/hour` |
| `PIN`       | Set/verify payment PIN            | Shield, bot detection, `3 req/min` sliding window                       |
| `EDGE`      | All Next.js routes (middleware)   | Shield, bot detection, `100 req/min` sliding window                     |

- Payment PIN (bcrypt-hashed, separate from account password)
- Helmet HTTP security headers
- NestJS built-in throttler as secondary defence

### 🎨 UI / UX

- **Dark theme** — `#0a0a0f` background, indigo-violet gradient accents
- **Split-screen auth cover** with 5 rotating financial quotes (auto-advance every 6 s)
- **Sidebar toggle** — hide/show with animated icon
- **Profile Card Modal** — user info, wallet ID, PIN status badge, **inline Add/Update Mobile Number** (for Google OAuth & existing users), **Sign Out** button, and delete account flow
- **Receive QR Code Modal** — Dashboard quick-action pop-up displaying unique QR code and UPI-style PayFlow ID (`mobile.wallet@payflow`)
- Responsive layout (mobile-first)
- Framer Motion micro-animations
- Toast notifications

### 🔔 Notifications

- In-app notification centre
- Fraud alert system with automated detection rules

---

## 🛠 Tech Stack

| Layer                  | Technology                                                        |
| ---------------------- | ----------------------------------------------------------------- |
| **Frontend**           | Next.js 14 (App Router), React 18, TypeScript 5, Tailwind CSS 3   |
| **State Management**   | Zustand, React Hook Form, Zod                                     |
| **Charts & Animation** | Recharts, Framer Motion                                           |
| **Backend**            | NestJS 10, TypeScript 5, Passport.js (JWT strategy)               |
| **Authentication**     | Better Auth 1.16 (Prisma adapter, Google OAuth, Email/Password) |
| **Security**           | Arcjet (`@arcjet/node`, `@arcjet/nest`, `@arcjet/next`)           |
| **ORM**                | Prisma 5.22                                                       |
| **Database**           | PostgreSQL 16 (Docker)                                            |
| **Cache / Queue**      | Redis 7 (Docker)                                                  |
| **Email**              | Nodemailer (Gmail SMTP / standard SMTP)                           |
| **SMS**                | Twilio / Fast2SMS                                                 |
| **Monorepo**           | Turborepo + npm workspaces                                        |
| **Linting/Formatting** | ESLint, Prettier                                                  |

---

## 📁 Project Structure

```
Wallet-Web-App/
├── apps/
│   ├── api/                        # NestJS REST API (port 5000)
│   │   └── src/
│   │       ├── arcjet/             # Enterprise security module
│   │       │   ├── arcjet.module.ts
│   │       │   ├── arcjet.service.ts
│   │       │   ├── arcjet.guard.ts   (global APP_GUARD)
│   │       │   └── arcjet.decorators.ts
│   │       ├── auth/               # Auth — JWT + Better Auth + OTP
│   │       │   ├── auth.controller.ts
│   │       │   ├── auth.service.ts
│   │       │   ├── auth.guard.ts     (dual-mode JWT + BA)
│   │       │   ├── better-auth.ts    (BA config)
│   │       │   └── otp-delivery.service.ts
│   │       ├── wallet/             # Wallet balance & operations
│   │       ├── payments/           # P2P payments & history
│   │       ├── analytics/          # Spending analytics & stats
│   │       ├── bank-accounts/      # Link/unlink bank accounts
│   │       ├── fraud/              # Automated fraud detection
│   │       └── notifications/      # In-app notifications
│   │
│   └── web/                        # Next.js 14 frontend (port 3007)
│       └── src/
│           ├── app/
│           │   ├── (auth)/         # Login, Register (split-screen)
│           │   └── (dashboard)/    # Dashboard, Wallet, Payments, Analytics
│           ├── components/
│           │   ├── auth/           # AuthCoverPanel, OTP UI
│           │   ├── features/       # ProfileModal, etc.
│           │   ├── layout/         # Sidebar, Header
│           │   ├── providers/      # AuthProvider, ThemeProvider
│           │   └── ui/             # Shared design system components
│           ├── lib/
│           │   ├── api.ts          # Axios instance (withCredentials)
│           │   └── better-auth-client.ts
│           ├── store/              # Zustand stores (auth, wallet, …)
│           └── middleware.ts       # Arcjet edge security
│
├── packages/
│   ├── database/                   # Prisma schema, migrations, PrismaClient
│   │   └── prisma/
│   │       ├── schema.prisma
│   │       └── migrations/
│   ├── types/                      # Shared TypeScript interfaces
│   ├── config/                     # Shared app config
│   └── ui/                         # Shared UI component library
│
├── docker-compose.yml              # PostgreSQL + Redis
├── turbo.json                      # Turborepo pipeline
├── package.json                    # Root npm workspaces
└── .env                            # Root environment variables
```

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Browser                           │
│           Next.js 14 App (Tailwind + Zustand + BA client)       │
│           Arcjet Edge Middleware (shield + bot + rate-limit)    │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTPS / REST
┌──────────────────────────▼─────────────────────────────────────┐
│                    NestJS API (port 5000)                      │
│  ┌──────────┐  ┌────────────┐  ┌──────────┐  ┌──────────────┐  │
│  │ Arcjet   │  │ Better Auth│  │ Passport │  │  OTP Delivery│  │
│  │ Guard    │  │ /api/auth/*│  │ JWT Guard│  │  (Email+SMS) │  │
│  └──────────┘  └────────────┘  └──────────┘  └──────────────┘  │
│  ┌──────────┐  ┌────────────┐  ┌──────────┐  ┌──────────────┐  │
│  │  Auth    │  │  Wallet    │  │ Payments │  │  Analytics   │  │
│  │ Module   │  │  Module    │  │  Module  │  │  Module      │  │
│  └──────────┘  └────────────┘  └──────────┘  └──────────────┘  │
└───────────────────────────┬────────────────────────────────────┘
                            │ Prisma ORM
         ┌──────────────────┼─────────────────┐
         │                  │                 │
   ┌─────▼─────┐     ┌──────▼─────┐    ┌──────▼──────┐
   │PostgreSQL │     │   Redis    │    │   Arcjet    │
   │   (DB)    │     │  (Cache)   │    │   Cloud     │
   └───────────┘     └────────────┘    └─────────────┘
```

<img src="Docs\Architecture.gif" alt="Architecture Demo" width="1200" />

---

## ⚡ Algorithmic & Complexity Optimizations

PayFlow applies Data Structures & Algorithms (DSA) across both backend and frontend to minimize latency, DB round-trips, and memory overhead:

| Module | Technique / Data Structure | Time Complexity | Space Complexity |
|---|---|---|---|
| **Wallet Service** (`getBalance`) | **Two-Pointer Sorted Merge** + `Set<string>` deduplication over pre-sorted sent/received lists | `O(k)` (`k = 5`, replaces `O((k+m) log(k+m))` sort) | `O(k)` |
| **Analytics Service** (`getDashboard`) | **Direct-Mapped Fixed 7-Day Array** (integer day-offset indexing) + parallel `Promise.all` batch | `O(W)` single pass (`1` RTT vs `5` sequential) | `O(1)` fixed 7 buckets + minimal column projection |
| **Analytics Service** (`getSpending`) | **Direct-Mapped Month Array** + `Int32Array(7)` frequency table + `Map` categories in single pass | `O(N + C log C)` | `O(M + C)` (`Int32Array(7)` = 28 bytes) |
| **Prisma Service** (`syncBetterAuthAccounts`) | **Batched `createMany`** replacing sequential N+1 loop | `O(1)` DB round-trip (vs `O(N)` RTT) | `O(N)` minimal `{ id, passwordHash }` projection |
| **Auth Service** (OTP & Delete) | **Cryptographic `randomInt`**, single-active-token `O(1)` bcrypt check, atomic `$transaction` cleanup | `O(1)` token verification & `1` atomic RTT | `O(1)` |
| **Fraud & Payments** | **Concurrent DB Rule Evaluation** (`Promise.all`) for sender/recipient & velocity/age checks | `2x` lower DB wait RTT | `O(1)` |
| **Frontend Search & Analytics** | **Debouncing (`250–300ms`)**, `useMemo` filtering, sequence cancellation, and **`Map` range cache** | `O(1)` cached range toggles & search API calls | `O(R)` (`R <= 3` cached ranges) |

---

## 🚀 Getting Started

### Prerequisites

| Tool                    | Version |
| ----------------------- | ------- |
| Node.js                 | ≥ 18.x  |
| npm                     | ≥ 9.x   |
| Docker & Docker Compose | Latest  |
| Git                     | Latest  |

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/wallet-web-app.git
cd wallet-web-app
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Environment Variables

```bash
cp .env.example .env
```

Open `.env` and fill in all required values (see [Environment Variables](#-environment-variables) below).

### 4. Start Docker Services

```bash
docker compose up -d
```

This starts **PostgreSQL** (port 5432) and **Redis** (port 6379).

### 5. Run Database Migrations

```bash
cd packages/database
npx prisma migrate dev --name init
npx prisma generate
```

### 6. Start the Backend API

```bash
cd apps/api
npm run start:dev
```

API runs at **http://localhost:5000**

### 7. Start the Frontend

```bash
cd apps/web
npm run dev
```

Frontend runs at **http://localhost:3007**

> **Tip:** Use Turborepo to run everything from the root:
>
> ```bash
> npx turbo dev
> ```

---

## 🔧 Environment Variables

Create a `.env` file in the project root with the following variables:

### Database & Cache

| Variable       | Description                  | Required |
| -------------- | ---------------------------- | -------- |
| `DATABASE_URL` | PostgreSQL connection string | ✅       |
| `REDIS_URL`    | Redis connection string      | ✅       |

```env
DATABASE_URL="postgresql://postgres:fake_password_123@localhost:5432/payflow_db"
REDIS_URL="redis://localhost:6379"
```

### JWT Authentication

| Variable                 | Description                                 | Required |
| ------------------------ | ------------------------------------------- | -------- |
| `JWT_SECRET`             | Access token signing secret (min 32 chars)  | ✅       |
| `JWT_REFRESH_SECRET`     | Refresh token signing secret (min 32 chars) | ✅       |
| `JWT_EXPIRES_IN`         | Access token TTL (e.g. `15m`)               | ✅       |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL (e.g. `7d`)               | ✅       |

```env
JWT_SECRET="fake_jwt_secret_key_at_least_32_characters_long_12345"
JWT_REFRESH_SECRET="fake_jwt_refresh_secret_key_at_least_32_chars_67890"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
```

### Better Auth

| Variable             | Description                                 | Required |
| -------------------- | ------------------------------------------- | -------- |
| `BETTER_AUTH_SECRET` | Better Auth signing secret (min 32 chars)   | ✅       |
| `BETTER_AUTH_URL`    | Public URL of the API (for OAuth callbacks) | ✅       |

```env
BETTER_AUTH_SECRET="fake_better_auth_secret_key_32_chars_minimum_abcde"
BETTER_AUTH_URL="http://localhost:5000"
```

### OAuth Providers

| Variable               | Description                | Required              |
| ---------------------- | -------------------------- | --------------------- |
| `GOOGLE_CLIENT_ID`     | Google OAuth client ID     | ✅ (for Google login) |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | ✅ (for Google login) |

```env
GOOGLE_CLIENT_ID="fake_google_client_id_123456789.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-fake_google_client_secret_abcdef123"
```

### Email (Choose One)

**Option A — Gmail (recommended for development):**

| Variable             | Description                     |
| -------------------- | ------------------------------- |
| `GMAIL_USER`         | Your Gmail address              |
| `GMAIL_APP_PASSWORD` | 16-character Gmail App Password |

```env
GMAIL_USER="fake_email_account@gmail.com"
GMAIL_APP_PASSWORD="fake xxxx xxxx xxxx"
```

**Option B — Custom SMTP:**

| Variable      | Description               |
| ------------- | ------------------------- |
| `SMTP_HOST`   | SMTP server hostname      |
| `SMTP_PORT`   | SMTP port (587 or 465)    |
| `SMTP_SECURE` | `true` for TLS (port 465) |
| `SMTP_USER`   | SMTP username             |
| `SMTP_PASS`   | SMTP password             |
| `SMTP_FROM`   | Sender name & address     |

```env
SMTP_HOST="smtp.fake-mail-provider.com"
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER="fake_user@fake-domain.com"
SMTP_PASS="fake_smtp_app_password_12345"
SMTP_FROM="PayFlow <noreply@fake-domain.com>"
```

### SMS (Choose One)

**Option A — Twilio:**

| Variable              | Description                        |
| --------------------- | ---------------------------------- |
| `TWILIO_ACCOUNT_SID`  | Twilio Account SID                 |
| `TWILIO_AUTH_TOKEN`   | Twilio Auth Token                  |
| `TWILIO_PHONE_NUMBER` | Twilio phone number (E.164 format) |

```env
TWILIO_ACCOUNT_SID="AC00000000000000000000000000000000"
TWILIO_AUTH_TOKEN="fake_twilio_auth_token_0000000000000"
TWILIO_PHONE_NUMBER="+10000000000"
```

**Option B — Fast2SMS (India):**

| Variable           | Description                     |
| ------------------ | ------------------------------- |
| `FAST2SMS_API_KEY` | Fast2SMS API key from dashboard |

```env
FAST2SMS_API_KEY="fake_fast2sms_api_key_0000000000000000"
```

### Arcjet Security

| Variable      | Description                   | Required                   |
| ------------- | ----------------------------- | -------------------------- |
| `ARCJET_KEY`  | Arcjet API key from dashboard | ✅                         |
| `ARCJET_MODE` | `LIVE` or `DRY_RUN`           | Optional (default: `LIVE`) |

```env
ARCJET_KEY="ajkey_fake_sample_key_0000000000000000000"
ARCJET_MODE="DRY_RUN"
```

---

## 📡 API Documentation

> **Unified Routing & Protection**: All authentication endpoints are served under `/api/auth/*` (with `/auth/*` supported for backwards compatibility). Better Auth handles social OAuth and session-based authentication, while NestJS manages OTP verification, payment PIN security, and account lifecycle. Every single route is guarded by **Arcjet Enterprise Security**.

### 1. Better Auth Authentication Suite (Primary)

Mounted at `/api/auth/*` and secured by Arcjet Express Middleware:

| Method | Endpoint                    | Auth Required | Arcjet Tier | Protection Rules                                                                                             | Description                                               |
| ------ | --------------------------- | ------------- | ----------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| `POST` | `/api/auth/sign-up/email`   | ❌ None       | `SIGNUP`    | • Disposable email blocked (`validateEmail`)<br>• Zero bot tolerance<br>• Sliding window: 5 signups / 10 min | Register new user via Better Auth with email & password   |
| `POST` | `/api/auth/sign-in/email`   | ❌ None       | `AUTH`      | • Credential-stuffing shield<br>• Bot blocked<br>• Sliding window: 10 attempts / 1 min                       | Sign in with email & password (with auto-credential sync) |
| `GET`  | `/api/auth/sign-in/google`  | ❌ None       | `AUTH`      | • Bot blocked + Shield                                                                                       | Initiate Google OAuth 2.0 authentication redirect         |
| `GET`  | `/api/auth/callback/google` | ❌ None       | `AUTH`      | • Bot blocked + Shield                                                                                       | Google OAuth callback handler                             |
| `GET`  | `/api/auth/session`         | ❌ Cookie     | `AUTH`      | • Bot blocked + Shield                                                                                       | Retrieve active Better Auth session & authenticated user  |
| `POST` | `/api/auth/sign-out`        | ✅ Session    | `AUTH`      | • Bot blocked + Shield                                                                                       | Invalidate Better Auth session and clear session cookie   |

### 2. Account Security, Recovery & PIN Endpoints

Guarded by NestJS Controller Decorators & Global `ArcjetSecurityGuard`:

| Method   | Endpoint (Dual Route)       | Auth Required    | Arcjet Tier | Protection Rules                                                                          | Description                                                                                |
| -------- | --------------------------- | ---------------- | ----------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `POST`   | `/api/auth/forgot-password` | ❌ None          | `AUTH`      | • OTP spam / flooding defense<br>• Bot blocked<br>• Rate limit: 10 req / 1 min            | Send real verification OTP to user's Email (SMTP) & SMS                                    |
| `POST`   | `/api/auth/reset-password`  | ❌ None          | `AUTH`      | • OTP brute-force defense<br>• Bot blocked<br>• Rate limit: 10 req / 1 min                | Verify OTP code and reset password with automatic DB sync                                  |
| `POST`   | `/api/auth/set-pin`         | ✅ Session / JWT | `PIN`       | • Strict PIN brute-force defense<br>• Bot blocked<br>• Sliding window: 5 attempts / 5 min | Set or update 6-digit bcrypt-hashed payment PIN                                            |
| `GET`    | `/api/auth/me`              | ✅ Session / JWT | `STANDARD`  | • Token bucket: capacity 200, refill 100/min<br>• Arcjet Shield + Bot detection           | Get authenticated user profile & wallet status                                             |
| `GET`    | `/api/auth/profile`         | ✅ Session / JWT | `STANDARD`  | • Token bucket: capacity 200, refill 100/min<br>• Arcjet Shield + Bot detection           | Alias for `/api/auth/me`                                                                   |
| `PATCH`  | `/api/auth/phone`           | ✅ Session / JWT | `AUTH`      | • Rate limit: 10 req / 1 min<br>• Bot blocked + Shield                                    | Add or update user's 10-digit mobile number (validates uniqueness)                         |
| `POST`   | `/api/auth/refresh`         | ❌ None          | `STANDARD`  | • Token bucket rate limit<br>• Shield                                                     | Refresh expired JWT access token using refresh token                                       |
| `DELETE` | `/api/auth/account`         | ✅ Session / JWT | `STANDARD`  | • Shield + Bot detection                                                                  | Soft-delete account: sets `isDeleted`, `deletedAt`, scrubs credentials & frees email/phone |
| `POST`   | `/api/auth/register`        | ❌ None          | `SIGNUP`    | • Disposable email blocked<br>• Sliding window: 5 / 10 min                                | Direct NestJS registration (creates User + Better Auth Account)                            |
| `POST`   | `/api/auth/login`           | ❌ None          | `AUTH`      | • Credential stuffing defense<br>• Rate limit: 10 req / 1 min                             | Direct NestJS login (supports phone number & email)                                        |
| `POST`   | `/api/auth/logout`          | ✅ Session / JWT | `STANDARD`  | • Shield + Bot detection                                                                  | Invalidate active JWT session                                                              |

### 3. Wallet Endpoints

| Method | Path                     | Auth Required    | Arcjet Tier | Protection Rules                                                                  | Description                                                  |
| ------ | ------------------------ | ---------------- | ----------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `GET`  | `/api/wallet`            | ✅ Session / JWT | `STANDARD`  | Token bucket: 200 cap, 100/min                                                    | Get wallet balance, currency & recent transactions           |
| `GET`  | `/api/wallet/balance`    | ✅ Session / JWT | `STANDARD`  | Token bucket: 200 cap, 100/min                                                    | Alias for balance retrieval                                  |
| `POST` | `/api/wallet/add-money`  | ✅ Session / JWT | `FINANCIAL` | • Strict sliding window: 15 req / 1 min<br>• Zero bot tolerance<br>• Shield       | Add funds to digital wallet from linked bank account         |
| `POST` | `/api/wallet/withdraw`   | ✅ Session / JWT | `FINANCIAL` | • Strict sliding window: 15 req / 1 min<br>• Zero bot tolerance<br>• PIN required | Withdraw wallet funds to verified bank account               |
| `POST` | `/api/wallet/set-pin`    | ✅ Session / JWT | `PIN`       | Strict 5 attempts / 5 min                                                         | Set wallet payment PIN                                       |
| `POST` | `/api/wallet/verify-pin` | ✅ Session / JWT | `PIN`       | Strict 5 attempts / 5 min                                                         | Verify payment PIN before initiating high-value transactions |

### 4. Payments Endpoints

| Method | Path                                    | Auth Required    | Arcjet Tier | Protection Rules                                                            | Description                                                               |
| ------ | --------------------------------------- | ---------------- | ----------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `POST` | `/api/payments/send`                    | ✅ Session / JWT | `FINANCIAL` | • Strict sliding window: 15 req / 1 min<br>• Zero bot tolerance<br>• Shield | Send P2P money via PayFlow UPI ID, QR `upi://pay` URI, or mobile number   |
| `GET`  | `/api/payments/lookup?identifier=...`   | ✅ Session / JWT | `STANDARD`  | Token bucket: 200 cap, 100/min                                              | Lookup active recipient wallet by PayFlow UPI ID, QR URI, or mobile       |
| `GET`  | `/api/payments/recipients`              | ✅ Session / JWT | `STANDARD`  | Token bucket: 200 cap, 100/min                                              | Search recipient users by name, phone, email, or PayFlow UPI ID           |
| `GET`  | `/api/payments/history`                 | ✅ Session / JWT | `STANDARD`  | Token bucket: 200 cap, 100/min                                              | Get paginated transaction history with type/search filters                |
| `GET`  | `/api/payments/history/:id`             | ✅ Session / JWT | `STANDARD`  | Token bucket: 200 cap, 100/min                                              | Get single transaction detail                                             |

### Analytics Endpoints

| Method | Path                             | Auth   | Description                                         |
| ------ | -------------------------------- | ------ | --------------------------------------------------- |
| `GET`  | `/api/analytics/stats`           | ✅ JWT | Dashboard stats (totals, % change, settlement rate) |
| `GET`  | `/api/analytics/spending-trends` | ✅ JWT | Weekly/monthly spending trend data                  |
| `GET`  | `/api/analytics/categories`      | ✅ JWT | Spending breakdown by category                      |

### Bank Accounts Endpoints

| Method   | Path                               | Auth             | Arcjet Tier | Description                                                                                  |
| -------- | ---------------------------------- | ---------------- | ----------- | -------------------------------------------------------------------------------------------- |
| `GET`    | `/api/bank-accounts`               | ✅ Session / JWT | `STANDARD`  | List linked bank accounts                                                                    |
| `GET`    | `/api/bank-accounts/ekyc-status`   | ✅ Session / JWT | `STANDARD`  | Get eKYC & annual Re-eKYC verification status                                                |
| `POST`   | `/api/bank-accounts/ekyc/send-otp` | ✅ Session / JWT | `AUTH`      | Dispatch mandatory 6-digit eKYC OTP (5m TTL) to Email & Bank-Linked Mobile                   |
| `POST`   | `/api/bank-accounts/ekyc`          | ✅ Session / JWT | `AUTH`      | Complete/renew eKYC after OTP check with Aadhaar, PAN & mobile; generates 15-digit eKYC No   |
| `POST`   | `/api/bank-accounts/open-account`  | ✅ Session / JWT | `AUTH`      | Open new bank account after OTP check with full KYC; generates Account, eKYC & CIFS Numbers  |
| `POST`   | `/api/bank-accounts`               | ✅ Session / JWT | `AUTH`      | Link existing bank account (enforces mandatory active eKYC)                                  |
| `DELETE` | `/api/bank-accounts/:id`           | ✅ Session / JWT | `STANDARD`  | Unlink a bank account                                                                        |

### Notifications Endpoints

| Method  | Path                          | Auth   | Description               |
| ------- | ----------------------------- | ------ | ------------------------- |
| `GET`   | `/api/notifications`          | ✅ JWT | Get all notifications     |
| `PATCH` | `/api/notifications/:id/read` | ✅ JWT | Mark notification as read |

---

## 🔐 Security Overview

### Arcjet Multi-Tier Protection

PayFlow uses [Arcjet](https://arcjet.com/) as a first-class, multi-layered security system protecting the application across three defensive rings:

```
┌────────────────────────────────────────────────────────────────────────┐
│  Ring 1: Next.js Edge Middleware (@arcjet/next)                        │
│  Intercepts all browser traffic before reaching SSR/pages (120 req/m)  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│  Ring 2: Better Auth Express Middleware (apps/api/src/main.ts)         │
│  Arcjet intercepts /api/auth/* (sign-up, sign-in, OAuth callbacks)     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│  Ring 3: Global NestJS Guard (APP_GUARD: ArcjetSecurityGuard)          │
│  Enforces route-level decorators across all NestJS Controllers:        │
│  • @ArcjetSignup()    • @ArcjetAuth()       • @ArcjetPin()             │
│  • @ArcjetFinancial() • STANDARD (default fallback for all routes)     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
           ┌────────────────────────┼────────────────────────┐
           ▼                        ▼                        ▼
429 Too Many Requests         403 Forbidden            400 Bad Request
(Rate Limit + Retry-After)   (Bot / Shield Threat)    (Disposable Email)
```

**Security Tiers & Policies:**

| Tier        | Enforced On                                                                             | Rules & Limits                                                                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SIGNUP`    | `/register`, `/api/auth/sign-up/*`                                                      | • **Email Validation**: Denies disposable, invalid, or MX-less burner domains<br>• **Bot Blocking**: Zero-bot allowance<br>• **Rate Limiting**: Sliding window (5 signups / 10 min) |
| `AUTH`      | `/login`, `/forgot-password`, `/reset-password`, `/api/auth/sign-in/*`, OAuth callbacks | • **Credential Stuffing Defense**: Sliding window (10 attempts / 1 min)<br>• **Bot Detection**: Prohibits automated scrapers<br>• **Shield**: Blocks injection & XSS attacks        |
| `FINANCIAL` | `/wallet/add-money`, `/wallet/withdraw`, `/payments/send`                               | • **Financial Sliding Window**: Max 15 transactions / 1 min<br>• **Zero-Bot Tolerance**: Automated scripts completely blocked<br>• **Shield**: Active payload analysis              |
| `PIN`       | `/auth/set-pin`, `/wallet/set-pin`, `/wallet/verify-pin`                                | • **High-Sensitivity PIN Protection**: Max 5 attempts / 5 min to prevent PIN brute-forcing<br>• **Bot Blocking**                                                                    |
| `STANDARD`  | All other API routes (`/me`, `/logout`, `/refresh`, `/history`, `/analytics`, etc.)     | • **Token Bucket Rate Limiting**: Capacity 200, refill 100/min<br>• **Arcjet Shield** + **Bot Detection** enabled by default                                                        |
| `EDGE`      | Frontend Next.js routes (`middleware.ts`)                                               | • **Shield** + **Bot Detection** + **Sliding Window** (120 req/min)                                                                                                                 |

### Better Auth Sessions & Bi-Directional Credential Sync

Better Auth issues server-side sessions stored in the database alongside JWT tokens. The architecture features complete interoperability:

1. **Dual-Mode Guard**: Checks for a valid Better Auth session cookie first, falling back to Bearer JWT token validation. Both session-based browser users and token-based API clients work uniformly.
2. **Unified Password Hashing**: Better Auth is configured to use `bcrypt` with `bcrypt.compare`, ensuring 100% hash format compatibility with custom NestJS auth.
3. **Automatic Credential Account Linking**: When users registered via custom auth sign in through Better Auth (`/api/auth/sign-in/email`), an active synchronization middleware validates their credentials against `User.passwordHash` and automatically links an `Account` record, eliminating `401 Unauthorized` mismatches.
4. **Bi-Directional Sync**:
   - Registering via `/auth/register` creates both `User.passwordHash` and a Better Auth `Account`.
   - Registering via `/api/auth/sign-up/email` sets `User.passwordHash` via database hooks.
   - Password reset via OTP updates both `User.passwordHash` and `Account.password` atomically.
   - Dual-input login (email vs phone number) intelligently routes emails through Better Auth and phone numbers through custom auth.

### Payment PIN

All fund-movement operations require a **4–6 digit payment PIN** in addition to the user's authentication token. The PIN is bcrypt-hashed and stored separately from the account password.

---

## 🔑 OAuth Setup

### Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project → **APIs & Services** → **Credentials**
3. Create **OAuth 2.0 Client ID** (Web application)
4. Add Authorised redirect URI:
   ```
   http://localhost:5000/api/auth/callback/google
   ```
5. Copy **Client ID** and **Client Secret** → `.env`

---

## 📧 Email & SMS Setup

### Gmail App Password (for OTP emails)

1. Enable **2-Step Verification** on your Google account
2. Go to **Google Account** → **Security** → **App Passwords**
3. Generate a password for "Mail" → "Other device" → name it `PayFlow`
4. Use the 16-character password as `GMAIL_APP_PASSWORD`

### Twilio (for SMS OTP)

1. Create a [Twilio account](https://www.twilio.com/)
2. Get a phone number from the console
3. Copy **Account SID**, **Auth Token**, **Phone Number** → `.env`

### Fast2SMS (India — alternative SMS)

1. Create a [Fast2SMS account](https://www.fast2sms.com/)
2. Go to **Dev API** → copy the API key → `.env`

---

## 🗄 Database Migrations

The project uses Prisma migrations. After cloning, run:

```bash
cd packages/database

# Apply all pending migrations
npx prisma migrate dev

# (Alternative) Push schema without migration history
npx prisma db push

# Regenerate Prisma Client after schema changes
npx prisma generate

# Open Prisma Studio (GUI)
npx prisma studio
```

### Migration History

| Migration                                 | Description                                                                                           |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `20261123110356_add_password_reset_token` | Adds `PasswordResetToken` model for OTP-based password reset                                          |
| `20261124100000_add_better_auth`          | Adds `Account` and `Verification` models for Better Auth; extends `User` for OAuth; extends `Session` |

---

## 📜 Scripts

Run from the **project root** using Turborepo:

| Command           | Description                        |
| ----------------- | ---------------------------------- |
| `npx turbo dev`   | Start all apps in development mode |
| `npx turbo build` | Build all apps for production      |
| `npx turbo lint`  | Lint all packages                  |

Run from individual app directories:

| Directory           | Command                  | Description                  |
| ------------------- | ------------------------ | ---------------------------- |
| `apps/api`          | `npm run start:dev`      | Start NestJS in watch mode   |
| `apps/api`          | `npm run build`          | Compile NestJS to dist/      |
| `apps/web`          | `npm run dev`            | Start Next.js dev server     |
| `apps/web`          | `npm run build`          | Build Next.js for production |
| `packages/database` | `npx prisma studio`      | Launch Prisma GUI            |
| `packages/database` | `npx prisma migrate dev` | Run pending migrations       |

---

## 📐 Database Schema (Prisma Models)

```
User ──────────── Wallet (1:1)
  │                 │
  │                 ├── Transaction (many, as sender)
  │                 └── Transaction (many, as receiver)
  │
  ├── Session (many — JWT + Better Auth)
  ├── Account (many — OAuth provider tokens)
  ├── Verification (many — Better Auth tokens)
  ├── BankAccount (many)
  ├── Notification (many)
  ├── FraudAlert (many)
  └── PasswordResetToken (many — OTP tokens)
```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feat/amazing-feature`
3. **Verify TypeScript** compiles cleanly before committing:
   ```bash
   cd apps/api  ; npx tsc --noEmit
   cd apps/web  ; npx tsc --noEmit
   ```
4. **Commit** with a conventional commit message: `git commit -m "feat: add amazing feature"`
5. **Push** to your branch: `git push origin feat/amazing-feature`
6. Open a **Pull Request**

### Code Standards

- All code must be in **TypeScript** — no `any` types
- Follow the existing **NestJS module pattern** for new backend features
- Use **Zod** for all input validation on the frontend
- Apply the appropriate **Arcjet decorator** to any new controller endpoint that accepts user input
- Run `npx tsc --noEmit` in both apps before every PR — CI enforces this
- Keep the **README updated** when adding a new feature or endpoint

---

## 📄 License

This project is not licensed under the [ANY WHERE](https://x.com/meraj_alam13) — this project is self-hosted **MPV**.

---

<div align="center">

Built the Dream to Ease People's Life ❤️ as a Full-Stack Ai Engineer ~ **MD MERAJ ALAM**

_"An investment in knowledge pays the best interest."_ — Benjamin Franklin

</div>
