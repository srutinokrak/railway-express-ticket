# AGENTS.md — Coding Instructions

Instructions for AI agents and developers working in this repository. **Product rules live in `docs/` — never invent behavior; when a requirement is unclear, ask the user.**

## Read first (order matters)

1. `docs/requirement/SRS.md` — approved product baseline (v2.0). Authority for *what* the product does.
2. `docs/product/PRODUCT_DISCOVERY.md` — context, personas, MVP boundaries.
3. `docs/business-rules.md` — booking states, payment, concurrency.
4. `docs/openapi.yaml` — the API contract. Change it in the same commit as the code.
5. Relevant design doc: `docs/tech-stack.md`, `docs/architecture.md`, `docs/database-design.md`, `docs/ui-ux.md`, `docs/security-plan.md`, `docs/development-roadmap.md`.

## Project facts (do not re-litigate)

- Stack: TypeScript, Node.js LTS, Express, MongoDB Atlas (Mongoose), Next.js (App Router), npm workspaces (`server/`, `client/`).
- Roles: `passenger | operator | admin` (Guest = unauthenticated state only).
- Capacity: **100 tickets per train per departure date**, fixed, never editable. Remaining = `100 − confirmedCount`.
- Payment: **SSLCommerz**; confirm only after server-side verified success **and** atomic capacity check. States: `pending_payment → confirmed | paid_unconfirmed | payment_failed` (terminal).
- Exact refund message (never alter a character): `Ticket is not available anymore. Your money will be refunded in 48 hours.`
- Out of scope — do **not** build: cancellation, refunds, waitlists, seat numbers/classes, seat holds, capacity editing, manual staff bookings, automatic refunds.
- Currency: integer BDT (`৳`). Times: `Asia/Dhaka`; dates stored `YYYY-MM-DD`, times `HH:mm`.
- Email: booking confirmation only, sent after `CONFIRMED`; failure = log only.

## Structure & naming

```
server/src/
  config/  db/  middleware/  modules/<name>/{routes,controller,service,schema}/  email/  lib/
client/
  app/<route>/page.tsx  components/<Name>.tsx  lib/{api.ts,types.ts}
```

- Files: `kebab-case.ts` for code, `PascalCase.tsx` for components, docs are `SCREAMING_SNAKE.md` only for the two baseline files.
- One module = routes (path wiring) → controller (HTTP concerns) → service (business rules). No business logic in controllers or components.
- IDs: MongoDB `ObjectId` in DB, exposed as string `id` in API responses.
- Env access only via `server/src/config/env.ts`.

## TypeScript

- Strict mode; no `any` without justification; no unchecked `as` casts.
- Zod at every boundary (env, request body/query). Mongoose schemas mirror the Zod rules.
- Shared response/error shapes come from `docs/openapi.yaml` — keep types in sync.

## Errors & logging

- API error shape: `{ error: { code, message, details? } }` (see OpenAPI).
- Status codes: 400 validation, 401 unauth, 403 forbidden (PERM matrix), 404 not found, 409 conflict, 422 semantic (e.g. name-count mismatch), 429 rate limit.
- Throw typed `AppError`s; the global handler serializes. Stack traces to logs only, never responses.
- Logging: `pino`. Never log passwords, hashes, cookies, tokens, or API keys.

## Security (summary — details in `docs/security-plan.md`)

- Deny-by-default RBAC middleware; role from verified JWT only, never from body.
- Whitelisted DTOs — never mass-assign `status`, `role`, `capacity`, `reference`, `totalAmount`.
- Card data never enters our system. Gateway callbacks are untrusted until validation-API verified.
- No secrets in git; `.env.example` placeholders only.

## Testing

- Runner: Vitest + Supertest (`server/tests/`), Playwright for critical e2e.
- Every roadmap task ships with its listed tests; the **concurrency test (oversell guard)** must stay green.
- Commands (root): `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`.

## Git

- Trunk-based: small commits, Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- One concern per commit; docs change in the same commit as the behavior they describe.
- Never commit `.env*`, secrets, or build output. No force-push to shared branches.

## Definition of done (any task)

1. AC from `docs/development-roadmap.md` met. 2. Tests added/passing. 3. `lint` + `typecheck` + `test` green. 4. `docs/openapi.yaml` updated if the API changed. 5. No out-of-scope features. 6. Report: what changed, what remains.
