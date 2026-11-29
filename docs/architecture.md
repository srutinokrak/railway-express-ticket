# Architecture — Railway Ticket Booking

**Status:** Draft for approval (Stage 4)
**Inputs:** `docs/requirement/SRS.md`, `docs/product/PRODUCT_DISCOVERY.md`, `docs/business-rules.md`, `docs/tech-stack.md`
**Scope:** Components, boundaries, data flow, integrations, concurrency handling. Product behavior lives in the SRS; storage details in `docs/database-design.md`.

---

## 1. Components

```mermaid
flowchart LR
    U[Browser / Passenger & Staff]
    W[Next.js Web - client/]
    A[Express API - server/]
    DB[(MongoDB Atlas)]
    G[SSLCommerz Gateway]
    E[Email Provider]

    U -->|HTTPS pages| W
    W -->|REST JSON /api/*| A
    A -->|Mongoose| DB
    A -->|1 create payment session| G
    A -->|2 verify payment (validation API)| G
    G -->|3 IPN callback| A
    A -->|confirmation email| E
    U -->|redirect: pay on gateway| G
    G -->|browser return redirect| W
```

| Component | Responsibility | Boundary |
|---|---|---|
| **Next.js web** | Pages, forms, rendering states; calls the API with a typed fetch wrapper. Holds **no** business rules and never decides confirmation. | Presentation only |
| **Express API** | Auth, RBAC, validation, search, booking creation, payment session creation, payment verification, idempotent confirmation, email trigger, staff management. | Sole writer to the database |
| **MongoDB Atlas** | Storage + atomicity primitives (conditional counter update, transactions). | Data layer |
| **SSLCommerz** | Collects payment (card data never touches our systems, NFR-007). Reports success via browser return + IPN. | External, untrusted until verified server-side |
| **Email Provider** | Sends confirmation email after `CONFIRMED`. | External, async, best-effort (AMB-003) |

## 2. Booking data flow (happy path and the paid-but-unconfirmed path)

```mermaid
sequenceDiagram
    participant P as Passenger
    participant W as Next.js
    participant API as Express API
    participant DB as MongoDB
    participant G as SSLCommerz
    participant E as Email

    P->>W: select train + date + qty + passenger names
    W->>API: POST /api/bookings (authenticated)
    API->>API: validate qty (1..advisory remaining), names count == qty
    API->>DB: create booking PENDING_PAYMENT
    API->>G: create payment session (server-to-server)
    API-->>W: booking id + gateway payment URL
    W->>G: redirect, passenger pays
    G-->>API: IPN / return callback (val_id)
    API->>G: server-side validation API call (verify authenticity)
    alt verified success + capacity sufficient
        API->>DB: txn { conditional $inc counter (guard ≤100) ; booking → CONFIRMED + reference }
        API->>E: send confirmation email
    else verified success + capacity insufficient
        API->>DB: booking → PAID_UNCONFIRMED
    else failure / cancel / uncertain
        API->>DB: booking → PAYMENT_FAILED (minimal, AMB-002)
    end
    G-->>W: redirect to /booking/result?ref=...
    W->>API: GET /api/bookings/:id
    W-->>P: confirmed reference OR exact refund message (FR-030)
```

Key properties:

- **Single writer:** only the API writes; the web app cannot confirm anything.
- **Verify before trust:** callback parameters are confirmed against SSLCommerz's validation API before any state change (BR-302).
- **Result page is a read:** the browser return merely navigates; truth comes from `GET /api/bookings/:id`.

## 3. Integrations

| Integration | Direction | Contract |
|---|---|---|
| SSLCommerz session create | API → gateway | Server-to-server; returns hosted payment URL. |
| SSLCommerz IPN | Gateway → `POST /api/payments/ipn` | Server-to-server callback; idempotent processing (BR-304). |
| SSLCommerz browser return | Gateway → `GET /api/payments/return` → redirects to web result page | Untrusted input; triggers the same verification path. |
| SSLCommerz validation API | API → gateway | Confirms transaction authenticity/status. |
| Email | API → provider | Fire-and-forget after `CONFIRMED`; failure logged, never blocks (BR-402). |

## 4. Concurrent booking handling

Oversell protection (NFR-001, BR-501–BR-504):

1. A per-departure **counter document** `(trainId, departureDate, confirmedCount)` is the capacity authority.
2. Confirmation runs in **one MongoDB transaction**: conditional `$inc` guarded by `confirmedCount + qty ≤ 100`, then booking → `CONFIRMED` with reference.
3. If the guard fails (another payment won the last seats), the transaction aborts → booking becomes `PAID_UNCONFIRMED` → exact refund message.
4. **Idempotency:** unique index on payment transaction id + terminal-state immutability makes duplicate IPNs no-ops.
5. Pre-payment availability checks are advisory reads (no locks, no holds — CON-002).

## 5. Request pipeline (Express)

```
request → helmet/security headers → rate limit (sensitive routes) →
JSON parse → route → [Zod validation] → [auth: JWT cookie] → [RBAC: PERM matrix] →
controller → service (business rules) → Mongoose → response | typed error
```

- Errors return one shape: `{ error: { code, message, details? } }` (see OpenAPI).
- RBAC denies by default; the permission matrix (PERM-001…013) is enforced centrally in middleware, not per-route ad hoc (FR-025).

## 6. Deployment topology (Vercel)

- **One repo, two Vercel projects:** `client/` (Next.js, native) and `server/` (Express wrapped as a single serverless function via `server/api/index.ts` + rewrites for `/api/*`).
- Database: MongoDB Atlas (network access + credentials per environment).
- Callback URLs (IPN, return) point at the deployed API/web base URLs from environment config.
- Exact Vercel configuration, secrets, and rollback steps: deferred to the deployment stage document.

## 7. Decisions log (this stage)

| # | Decision | Rationale |
|---|---|---|
| D-4.1 | Confirmation authority = server-side verified callback only | NFR-007/BR-302; client is untrusted. |
| D-4.2 | Counter document + transaction, not counting bookings at confirm time | O(1) atomic guard; simple to test. |
| D-4.3 | Result page reads booking state via API | Decouples gateway redirect from truth. |
| D-4.4 | Email sent after commit, failures logged only | AMB-003 deferral; availability/confirmation must not depend on email. |
