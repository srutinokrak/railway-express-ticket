# UI/UX Plan — Railway Ticket Booking

**Status:** Draft for approval (Stage 7)
**Stack:** Next.js (App Router) in `client/`. Product content (roles, states, refund message) comes from the SRS; this document covers journeys, pages, components, and states only.

---

## 1. Passenger journeys

### J1 — Search & book (happy path)
1. **`/` Home** — public search form: Origin, Destination, Departure date → Search. No login required (FR-003).
2. **`/results`** — train cards: name/number, origin→destination, departure–arrival time (+1 day badge if arrival < departure), fare (BDT), **remaining seats** (advisory). Each card: **Book** → if not logged in → `/login?next=…`, else → booking form.
3. **`/book/[trainId]?date=…`** — quantity selector (1..remaining), dynamic list of `quantity` name inputs (one per ticket, FR-010; adding/removing re-validates), computed total (`qty × fare`), **Pay** → `POST /api/bookings` → redirect to SSLCommerz `paymentUrl`.
4. **Gateway** — passenger pays on SSLCommerz (card data never in our UI, NFR-007).
5. **`/booking/result?ref=…&status=…`** — reads `GET /api/bookings/:id`:
   - `confirmed` — ✅ reference, train details, passenger names, total paid, "View my bookings".
   - `paid_unconfirmed` — ⚠ **exact text** (FR-030): “Ticket is not available anymore. Your money will be refunded in 48 hours.”
   - `payment_failed` / unknown — neutral "payment not completed" state; no invented claims (AMB-002).

### J2 — Account & history
- **`/register`** (Guest only) → **`/login`** → return to `next` URL.
- **`/bookings`** — passenger's **confirmed** bookings (FR-018): reference, train details, passenger names, total paid, status (FR-019). Empty state when none.

### J3 — Operator/Admin
- **`/staff/trains`** — table of trains; **New train** (`/staff/trains/new`), **Edit** (`/staff/trains/[id]`): number, name, origin, destination, times, fare. **No capacity field anywhere** (FR-022 — the form simply doesn't have one).
- **`/staff/bookings`** — all bookings (FR-023), filter by train/date/status.
- **`/admin/users`** (admin only) — list users, create user, change role (FR-024). Operator sees this link denied (403 → access-denied state).

## 2. Routes & access

| Route | Guest | Passenger | Operator | Admin |
|---|---|---|---|---|
| `/`, `/results` | ✅ | ✅ | ✅ | ✅ |
| `/register`, `/login` | ✅ | — | — | — |
| `/book/[id]` | → login | ✅ | ❌ | ❌ |
| `/booking/result` | — | ✅ | ✅ | ✅ |
| `/bookings` | → login | ✅ (own) | ❌ | ❌ |
| `/staff/*` | → login | ❌ | ✅ | ✅ |
| `/admin/users` | → login | ❌ | ❌ | ✅ |

Client-side hiding is convenience only; the API enforces the PERM matrix (FR-025).

## 3. Reusable components (`client/components/`)

| Component | Purpose |
|---|---|
| `SearchForm` | Home/results search; date input defaults to today |
| `TrainCard` | Result card with times, fare, remaining seats |
| `QuantityPicker` | 1..remaining, disabled at remaining ≤ 0 (EX-002) |
| `PassengerNameList` | `quantity` name inputs; inline error if counts mismatch (EX-003) |
| `BookingSummary` | qty, names, total (BDT) before pay |
| `BookingStatusBadge` | color-coded status pill |
| `DataTable` + `FilterBar` | staff train/booking/user lists |
| `EmptyState`, `ErrorState`, `Spinner`/`Skeleton` | shared states |
| `AuthForm` | register/login shared shell |
| `RoleGuard` | route-level role gate (UI only) |

## 4. Loading, empty, and error states

| Situation | Behavior |
|---|---|
| Search submitted | Skeleton cards on `/results` |
| **No results** | Empty state: "No trains found for this route and date." (presentation only — AMB-004 defers *rules*; this is the designed default, confirm if you want different copy) |
| Booking submit in flight | Button disabled + spinner; no double submit |
| API 4xx/5xx | `ErrorState` with message from `{ error.message }`; login errors stay generic |
| 401 mid-session | Redirect to `/login?next=…` |
| 403 | "You don't have access to this page." |
| Payment result loading | Skeleton until booking fetch resolves |
| Email failure | **Not shown** — confirmation is the booking record (BR-402) |

## 5. Content rules

- All times displayed as Bangladesh local (`Asia/Dhaka`); amounts formatted as `৳550` BDT.
- The refund message on `/booking/result` must match the approved text **exactly** (NFR-009) — stored as a single shared constant, never retyped inline.
- No seat numbers/classes anywhere in copy (CON-004) — wording is "tickets", never "seats selected".
- Passenger names shown as given; no formatting assumptions (AMB-012 deferred).

## 6. Decisions / open items

| # | Decision | Note |
|---|---|---|
| D-7.1 | Server components for pages, client components only where interactivity is needed | Simplicity |
| D-7.2 | Result page reads booking via API (never trusts query params) | Architecture D-4.3 |
| O-7.1 | Empty-results copy (above) needs your sign-off — AMB-004 deferred it as a *rule*, but UI needs text now | **Confirm or supply copy** |
