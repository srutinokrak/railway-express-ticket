# Tech Stack — Railway Ticket Booking

**Status:** Draft for approval (Stage 3)
**Selection criteria:** The developer's existing experience (Next.js, TypeScript, Node.js, Express, MongoDB), simplicity (NFR-1), and Vercel compatibility (NFR-4).

---

## 1. Decisions

| Layer | Choice | Rationale |
|---|---|---|
| Language | **TypeScript** (both apps) | Matches experience; catches contract errors between API and UI early. |
| Backend | **Node.js LTS + Express** | Required stack; small, well-understood REST framework. |
| Frontend | **Next.js (App Router) + React** | Matches experience; first-class Vercel hosting; file-based routing for the page set in `docs/ui-ux.md`. |
| Database | **MongoDB Atlas** (see comparison below) | Matches experience; document model fits booking documents (embedded passenger-name list); Atlas free tier; transactions on replica set cover confirmation atomicity. |
| ODM | **Mongoose** | Schema validation, typing hooks, standard for Mongo + TS. |
| Validation | **Zod** | One library for env validation, request bodies, and shared types. |
| Auth | **JWT (single access token, ~24h) in httpOnly cookie + bcrypt password hashing** | Simple, stateless, cookie is XSS-resistant and CSRF-mitigated via SameSite; no refresh-token complexity for MVP. |
| Payments | **SSLCommerz** (official flow: session create → gateway → IPN/validation verify) | Mandated by SRS (BR-005, CON-008). Sandbox used in development. |
| Email | **Resend API** (recommended, pending approval) | Simplest REST email API, free tier, no SMTP infra; alternative: Nodemailer + SMTP. Booking-confirmation-only scope (FR-017). |
| HTTP client (web) | Native `fetch` with a small typed wrapper | No extra dependency. |
| Logging | **pino** (structured JSON) | Vercel/serverless-friendly; minimal config. |
| Rate limiting | **express-rate-limit** (best effort) | See security plan for serverless limitations. |
| Tests | **Vitest + Supertest** (API), **Playwright** (E2E smoke) | Fast TS-native runner; Supertest for endpoint tests; Playwright for the critical journey. |
| Lint / format | **ESLint (typescript-eslint) + Prettier** | Standard, zero-debate setup. |
| Monorepo | **npm workspaces**: `server/` + `client/` | One clone, one root `npm install`, root scripts; each app still deploys independently on Vercel (root directory per project). |

## 2. Database comparison (MongoDB vs PostgreSQL)

| Criterion | MongoDB (chosen) | PostgreSQL |
|---|---|---|
| Data fit | Booking = single document with embedded `passengers[]`; flexible fields | Normalized tables; `booking_passengers` join table |
| Your experience | Direct | Not in stated experience |
| Atomic oversell guard | Single-document conditional `$inc` + transaction | `SELECT … FOR UPDATE` or `CHECK` constraint + transaction |
| Validation | Zod + Mongoose schema | DB constraints + ORM |
| Vercel/Atlas | Atlas M0 free tier, native | Atlas for Postgres (also fine) |
| Trade-off | Weaker ad-hoc relational querying (not needed here); integrity enforced mainly in app layer | Stronger referential integrity and ad-hoc joins — overkill for 4 collections |

**Decision:** MongoDB — simplest path given experience and schema shape. The one place relational strength matters (never exceed 100 confirmed per departure) is handled by the conditional counter + transaction (see `docs/business-rules.md` §5).

## 3. Repository layout

```
railway-express-ticket/
├── AGENTS.md                  # coding conventions for agents
├── package.json               # npm workspaces root
├── docs/                      # all planning documents (this set)
├── server/                    # Express + TS API
│   ├── api/index.ts           # Vercel serverless entry (exports the app)
│   ├── src/
│   │   ├── app.ts             # app factory (middleware, routes)
│   │   ├── server.ts          # local dev listener
│   │   ├── config/env.ts      # Zod-validated environment
│   │   ├── db/connection.ts
│   │   ├── middleware/        # auth, rbac, validate, rateLimit, errorHandler
│   │   ├── modules/           # auth, trains, bookings, payments, users (route→controller→service)
│   │   ├── email/             # confirmation template + sender
│   │   └── lib/               # sslcommerz client, bookingRef, clock
│   └── tests/
└── client/                    # Next.js + TS
    ├── app/                   # App Router pages (see docs/ui-ux.md)
    ├── components/            # reusable UI
    └── lib/                   # typed API client, shared types
```

## 4. Environment variables (validated at boot, `.env.example` committed)

| Variable | Used by | Purpose |
|---|---|---|
| `MONGODB_URI` | server | Atlas connection string |
| `JWT_SECRET` | server | Cookie token signing |
| `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` | server | Gateway credentials (sandbox in dev) |
| `SSLCOMMERZ_SANDBOX` | server | `true` outside production |
| `API_BASE_URL` | server/web | Public API URL (callbacks, IPN) |
| `WEB_BASE_URL` | server | Frontend origin (return redirects, CORS) |
| `EMAIL_API_KEY` / `EMAIL_FROM` | server | Email provider credentials |
| `NODE_ENV` | server | `development` \| `test` \| `production` |

Secrets live only in Vercel environment variables / local `.env` — never committed (see `docs/security-plan.md`).

## 5. Open items

1. **Email provider** — Resend recommended above; confirm or name your preferred provider (SMTP/Gmail also possible).
2. **SSLCommerz sandbox account** — store ID + password needed before payment integration can be tested (Stage 11+).
3. Vercel Express deployment mechanics (serverless entry, rewrites) are finalized in the deployment stage; this doc fixes the entry point as `server/api/index.ts`.
