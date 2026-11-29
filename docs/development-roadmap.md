# Development Roadmap — Railway Ticket Booking

**Status:** Draft for approval (Stage 9)
**Principle:** Small, dependency-aware tasks. Each task has acceptance criteria (AC) and required tests. Nothing starts before its dependencies are done. Implementation follows `AGENTS.md` and the approved docs.

**Test tiers:** `unit` (service logic), `api` (Supertest against a test DB), `e2e` (Playwright, critical journey only).

---

## Milestone M0 — Foundation
*Depends on: —*

| Task | AC | Tests |
|---|---|---|
| T0.1 Scaffold monorepo (npm workspaces: `server/`, `client/`, root scripts) | `npm install` at root; `npm run dev` starts API (port 4000) + web (3000) | — |
| T0.2 TypeScript, ESLint, Prettier configs (both apps) | `npm run lint` and `npm run typecheck` pass clean | — |
| T0.3 Env validation (`Zod` in `server/src/config/env.ts`, `.env.example`) | App refuses to boot with missing vars; example file committed, no secrets | unit |
| T0.4 Test harness (Vitest + Supertest + test DB wiring) | One passing smoke test; `npm test` script works | unit |
| T0.5 Error handling: typed `{ error: { code, message } }` + global handler | Unknown route/error returns the agreed shape | api |

## Milestone M1 — Auth & RBAC
*Depends on: M0*

| Task | AC | Tests |
|---|---|---|
| T1.1 User model + register/login/me/logout endpoints (cookie JWT, bcrypt) | Register creates `passenger`; login sets httpOnly cookie; `me` returns user without hash; duplicate email → 409 | api |
| T1.2 RBAC middleware enforcing PERM-001…013, deny-by-default | Each protected route returns 401/403 per matrix; role from token only (FR-025, NFR-002) | api |
| T1.3 Rate limiting on auth endpoints | Burst requests → 429 | api |

## Milestone M2 — Trains & Search
*Depends on: M1*

| Task | AC | Tests |
|---|---|---|
| T2.1 Train model (capacity fixed 100, not writable) + CRUD for operator/admin | Create/update works; `capacity` in PATCH payload rejected (FR-022); duplicate number → 409; passenger gets 403 | api |
| T2.2 Public search endpoint (origin, destination, date) with remaining seats | Returns advisory `remainingSeats = 100 − confirmedCount` (AMB-005, NFR-008); case-insensitive exact match; 400 on bad params | api |
| T2.3 Seed script (sample trains) | Seeded data visible in search | api |

## Milestone M3 — Booking creation & history
*Depends on: M2*

| Task | AC | Tests |
|---|---|---|
| T3.1 Booking model + `POST /api/bookings` → `pending_payment` | Validates qty 1..advisory remaining (EX-001), `passengers.length == quantity` (EX-003), server-computed total; unauthenticated → 401 (FR-004) | api |
| T3.2 `GET /api/bookings/mine`, `GET /api/bookings/:id`, `GET /api/bookings` (staff) | Passenger sees only own confirmed (FR-018); owner-or-staff on detail; staff sees all (FR-023); cross-owner → 403 with no data | api |
| T3.3 Departure counter collection + remaining-seat read path | Counter upserted safely; read path matches AMB-005 | unit + api |

## Milestone M4 — Payment & confirmation (core risk)
*Depends on: M3*

| Task | AC | Tests |
|---|---|---|
| T4.1 SSLCommerz client: create payment session (sandbox) | `POST /api/bookings` returns hosted `paymentUrl`; `tran_id` links to booking | api (mocked gateway) |
| T4.2 Verification service: validation-API call + idempotent state machine | Verified success + capacity → `confirmed` + unique reference (FR-016); success + no capacity → `paid_unconfirmed` + **exact** refund message in response (FR-030, NFR-009); failure → `payment_failed` (minimal, AMB-002); duplicate callback → no-op (BR-504) | unit + api |
| T4.3 Confirmation transaction: conditional `$inc` guard + status change atomically | **Concurrency test: 100 concurrent confirms of 1-ticket bookings → exactly 100 `confirmed`, rest `paid_unconfirmed`** (NFR-001); no oversell under race | api (concurrency) |
| T4.4 `/payments/return` (browser redirect → verify → 302 to result page) and `/payments/ipn` (form callback) | Both paths funnel into T4.2; invalid params → no state change | api |
| T4.5 Terminal-state immutability guard in service layer | Attempts to change confirmed/paid_unconfirmed/payment_failed are refused (NFR-005) | unit |

## Milestone M5 — Email
*Depends on: M4*

| Task | AC | Tests |
|---|---|---|
| T5.1 Confirmation email (reference, train details, names, total paid) sent once after `confirmed` | Content matches booking record (NFR-006); sent to registered email (FR-017); provider failure logged, booking intact (BR-402) | unit (template/args) + api (mocked provider) |

## Milestone M6 — Admin users
*Depends on: M1*

| Task | AC | Tests |
|---|---|---|
| T6.1 Admin user list/create/role-change endpoints | Admin works; operator/passenger → 403 (PERM-009, US-009) | api |

## Milestone M7 — UI (Next.js)
*Depends on: M1–M4 (passenger flow), M6 (admin page)*

| Task | AC | Tests |
|---|---|---|
| T7.1 Public search + results pages (`/`, `/results`) | Search works logged-out; states per `docs/ui-ux.md` §4 | e2e (smoke) |
| T7.2 Register/login + route guards | Redirect-to-`next` flow works; role gates hide staff links (API still authoritative) | e2e |
| T7.3 Booking form (qty + name list + total) → gateway redirect | Count-mismatch inline error (EX-003); disabled submit in flight | e2e |
| T7.4 Payment result page | `confirmed` shows reference; `paid_unconfirmed` shows **exact** refund string (NFR-009 — UI test) | e2e |
| T7.5 Passenger history (`/bookings`) | Only own confirmed bookings, required fields (FR-019) | e2e |
| T7.6 Staff trains CRUD + staff bookings views | No capacity field anywhere; filters work | e2e smoke |
| T7.7 Admin users page | Create user, change role | e2e smoke |

## Milestone M8 — Hardening
*Depends on: M4–M7*

| Task | AC | Tests |
|---|---|---|
| T8.1 Security pass per `docs/security-plan.md` (helmet, CORS allow-list, origin check, generic auth errors) | Checklist items verified; no secrets in logs/responses | api |
| T8.2 `npm audit` clean-ish; logging (pino) without PII/secrets | Spot-check logs | — |

## Milestone M9 — Deployment
*Depends on: M8*

| Task | AC | Tests |
|---|---|---|
| T9.1 MongoDB Atlas provisioning + connection config per environment | Dev/prod DBs separated | — |
| T9.2 Vercel projects: `client/` (Next) + `server/` (Express serverless entry, `/api/*` rewrites) | Both deployed; callbacks/IPN point at production URLs | — |
| T9.3 Secrets in Vercel env; SSLCommerz **production** credentials swapped from sandbox | No secret in git; `.env.example` unchanged | — |
| T9.4 Initial admin bootstrap (AMB-009) | Admin account exists via documented one-time seed | — |
| T9.5 Health check + rollback notes | `GET /api/health` green; rollback steps written | — |

## Milestone M10 — QA pass (Stage 13)
*Depends on: M0–M9*

| Task | AC | Tests |
|---|---|---|
| T10.1 Requirements coverage audit vs SRS (every FR/AC mapped to a test or manual check) | Coverage matrix produced; gaps listed | — |
| T10.2 Full suite run: unit + api + concurrency + e2e | All green | all |

---

**Sequencing summary:** M0 → M1 → (M2 → M3 → M4 → M5) ∥ M6 → M7 → M8 → M9 → M10. M4 is the risk center — budget review time there.
