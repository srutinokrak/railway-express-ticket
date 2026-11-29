# Security Plan — Railway Ticket Booking

**Status:** Draft for approval (Stage 8)
**Scope:** Threats and mitigations for the MVP. Maps to SRS NFR-002, NFR-005, NFR-007, NFR-010. Secrets are never committed or exposed.

---

## 1. Authentication & session

| Threat | Mitigation |
|---|---|
| Password theft from DB | bcrypt (cost ≥ 10) hashes; hashes never leave the DB layer or appear in API responses |
| Token theft via XSS | JWT in **httpOnly, Secure, SameSite=Lax** cookie; no token in JS-accessible storage; Next.js output has no inline secrets |
| CSRF | SameSite=Lax cookie + `Origin`/`Referer` check on state-changing requests; JSON content-type required |
| Brute force | Rate limiting on `/auth/login`, `/auth/register`, `/bookings`, payment endpoints (best-effort per instance — see §5) |
| Session fixation/long-lived access | Single ~24h access token, no refresh tokens; logout clears cookie; JWT signed with `JWT_SECRET` (≥ 32 random bytes, env-only) |
| User enumeration | Generic login error: "Invalid email or password" |

## 2. Authorization (FR-025, NFR-002)

- Central **RBAC middleware** enforces the PERM-001…013 matrix; routes are **deny-by-default** — no route ships without an explicit permission.
- Role comes from the verified JWT, never from request bodies.
- Staff checks happen on the API; UI hiding is convenience only (see `docs/ui-ux.md` §2).
- Failures return 403 with no restricted data in body or logs (EX-005).
- Admin-only: user/role management (PERM-009). Nobody can change capacity (PERM-008) — update schema has no such field (EX-006).

## 3. Input validation & data handling

| Concern | Mitigation |
|---|---|
| Malformed/hostile payloads | Zod validation on every request body/query; Mongoose schema validation as second layer |
| Mass assignment (e.g. forcing `status: confirmed`, `role: admin`, `capacity`) | Whitelisted DTOs per endpoint; unknown keys stripped/rejected |
| Injection (NoSQL) | Mongoose parameterized queries; no user-supplied raw operators (`$where`, raw `$` keys rejected) |
| Oversell / integrity tampering | Confirmation only server-side with verified gateway callback (BR-302); capacity guard is an atomic conditional update (BR-501) |
| Amount tampering | `totalAmount` computed server-side from DB fare; client amounts ignored |
| PII exposure | Passwords excluded everywhere; error messages generic; only names/email stored (no card data — NFR-007) |

## 4. Payment security (SSLCommerz)

1. Card data **never** touches our systems — hosted gateway only (NFR-007).
2. Browser return parameters are **untrusted**: server calls the SSLCommerz validation API before any state change (BR-302).
3. IPN endpoint validates `val_id` + store credentials; invalid → rejected, no state change.
4. **Idempotency:** unique index on `payment.transactionId` + terminal-state immutability — replayed callbacks cannot re-confirm or change anything (BR-504, EX-011).
5. No refund capability exists in code paths (NFR-010/FR-031); `PAID_UNCONFIRMED` handling is display + manual ops.
6. Sandbox credentials in non-production; production store ID/password only in Vercel env.

## 5. Transport, headers, CORS

- HTTPS enforced by Vercel at the edge for both apps; HSTS enabled.
- `helmet` on the Express API: no `X-Powered-By`, sane CSP for API responses.
- CORS: explicit allow-list = `WEB_BASE_URL` only; credentials allowed; no `*` with credentials.
- Rate limiting: `express-rate-limit` — **known limitation:** serverless instances keep separate memory, so limits are per-instance (acceptable for MVP). Documented upgrade path: Upstash/Redis if stricter limits are later required.

## 6. Secrets management

| Rule | Practice |
|---|---|
| No secrets in git | `.env` git-ignored; `.env.example` committed with placeholders only |
| Environment parity | Vercel project env vars per environment (dev/prod separated) |
| Minimal exposure | Secrets read only in `server/src/config/env.ts` (Zod-validated at boot); never logged; never sent to the client bundle |
| Rotation | Changing `JWT_SECRET` invalidates sessions; store credentials rotatable in Vercel without code change |

## 7. Email & external calls

- API keys sent only in server-side `Authorization` headers.
- Outbound email contains booking data only; no secrets; sent after commit (BR-402) — an email failure can't affect data integrity.
- Webhook/callback handlers respond quickly and do heavy work idempotently (no unbounded trust in external payloads).

## 8. Dependency & operational hygiene

- `npm audit` in CI; minimal dependency set (NFR-1).
- Structured logs (pino) **without** passwords, tokens, cookie headers, or full PII payloads.
- Error handler returns typed `{ error }` bodies; stack traces only in server logs, never in responses.
- DB least privilege: application uses a dedicated Atlas user with read/write on its database only; IP allow-list where feasible.

## 9. Explicitly accepted residual risks (deferred by baseline)

| Item | Note |
|---|---|
| AMB-002 payment status mapping | Minimal safe handling only (never confirm unverified) — full mapping deferred |
| AMB-003 email retry | Failure logged only; no retry in MVP |
| AMB-009 initial admin | Provisioned operationally at deploy (script/seed), documented in deployment stage |
| Per-instance rate limits | Upgrade path documented in §5 |
