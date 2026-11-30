# AGENTS.md — Railway Express Ticket

> **Charter:** The approved v2 documents in `docs/` are the product. You do not design behavior — you implement it faithfully, test it, and report honestly. Where a document is silent or deferred, you stop and ask; you never fill a gap with a guess.

## 1. Ground truth routing

| I need to know… | Read | Rule |
|---|---|---|
| What must the product do? | `requirements/SRS.md`, `requirements/USE_CASES.md`, `requirements/ACCEPTANCE_CRITERIA.md`, `domain/BUSINESS_RULES.md` | Behavior comes verbatim from these — no reinterpretation |
| Is this already decided? | `architecture/ADR/README.md` | Accepted ADRs supersede older v1 proposals |
| What is the HTTP contract? | `api/API_DESIGN.md`, `api/openapi.yaml` | Contract-first: code and spec change in the same commit |
| How is MongoDB shaped? | `database/DATABASE_DESIGN.md`, `COLLECTION_SCHEMAS.md`, `TRANSACTION_STRATEGY.md`, `INDEX_STRATEGY.md` | Follow the strategy docs exactly |
| What is in/out of scope? | `product/PRODUCT_DISCOVERY.md`, `planning/*` | Deferred stays deferred |

Known quirk: `ADR-0001-modular-monolith.md` carries a stale filename — the ADR actually approves **separate client/server deployments**.

**Open items need an owner before they may become behavior:** `AMB-*`, `DAMB-001`, `PLAN-D-01..12`, and the missing `TEST_STRATEGY.md` (owned by task T-028). Entry point: M0 in `planning/MILESTONES.md`.

## 2. Repo shape

```
web/        Next.js + TypeScript + shadcn/Tailwind  → Vercel project 1
api/        TypeScript API, surface /api/v1          → Vercel project 2
            Better Auth owns /api/auth/* (MongoDB adapter)
docs/       approved v2 baseline — source of truth
.opencode/  agent workspace;  skill locks in skills-lock.json
```

- `api/src/**` and `web/src/**` are `.gitkeep` scaffolding. There are **no manifests, lockfiles, CI, tests, or runnable commands** — never invent a command or claim a check passed.
- The **backend framework is not yet selected** (`api/API_DESIGN.md`); choosing one is a stop-and-ask item (§6).
- Server layering is mandatory: **handler → one application service → domain module → repository/adapter**. Modules: `identity`, `catalog`, `availability`, `booking`, `payment`, `notification`, `admin`, `platform`. Domain modules import no UI and no provider SDKs; all MongoDB access lives in repositories.
- Prefer same-origin `/api/*` rewrites on Vercel to reduce CORS/cookie complexity (ADR-0001).

## 3. Booking & payment invariants (never violate)

1. `trains.confirmedCount` is the **only** counter. Remaining seats = `capacity − confirmedCount`, derived at read time. Availability is advisory: never cached, never a reservation, no holds.
2. Increment happens **only** inside the payment-success transaction and **only** while `confirmedCount + quantity ≤ capacity` — the guard lives in the update filter, not in a preceding read (`database/TRANSACTION_STRATEGY.md`).
3. Only provider-reported success changes state. Non-success statuses → logged `NO_OP`. Duplicate or unknown transaction ids → logged no-op. Side effects (email, confirmation responses) run **after commit only**.
4. The paid-but-unconfirmed notice is one approved constant from `domain/BUSINESS_RULES.md` (BINV-010 / UC-008): “Ticket is not available anymore. Your money will be refunded in 48 hours.” Never paraphrase it; never store it as database text.
5. Idempotency is structural: documented unique indexes/keys plus bounded retry — replayed callbacks must be harmless.

## 4. Identity & permissions

- Derive `userId` and role **from the session, never from the request**; enforce the approved permission matrix server-side.
- Reject any client-supplied `role`, `status`, `capacity`, `confirmedCount`, `bookingReference`.
- A passenger can never read another passenger's booking.

## 5. Never build (deferred MVP behavior)

seat holds · capacity edits · cancellation · any refund flow, refund status, or admin exception view · waitlist · seat numbers/classes · per-user purchase limits · staff-created/amended bookings · Redis/caches · background jobs · email retry/outbox · TTL/audit collections

*(Refs: `product/PRODUCT_DISCOVERY.md`, `architecture/SYSTEM_ARCHITECTURE.md` AD-006/AD-010, ADR-0008.)*

## 6. Stop and ask

- Architecture changes, new dependencies, framework/tooling setup.
- Destructive operations (drops, purges, force-push).
- Any temptation to encode an open item (§1) as if it were decided.

## 7. Definition of done

1. Maps to an explicit acceptance criterion in `requirements/ACCEPTANCE_CRITERIA.md`.
2. Focused tests included — none written for deferred behavior.
3. `api/openapi.yaml` updated in the same change if the contract moved.
4. lint / typecheck / test green once the toolchain exists — until then, say it doesn't exist.
5. Report: what changed · what was verified · what remains — no more than was asked for.
