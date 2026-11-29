# Business Rules — Railway Ticket Booking

**Status:** Draft for approval (Stage 2)
**Sources:** `docs/requirement/SRS.md` v2.0, `docs/product/PRODUCT_DISCOVERY.md` v2.0
**Principle:** This document defines booking behavior only. It complements the SRS and does not restate it. Where the SRS defers a behavior (AMB/EX items), this document marks it deferred and defines only the minimal technical handling required to keep the system safe.

---

## 1. Domain rules

| ID | Rule |
|---|---|
| BR-101 | A train is identified by train number (unique) and carries: name, origin, destination, departure time, arrival time, fare (BDT, fixed per train). Capacity is fixed at 100 and is not a writable field. |
| BR-102 | A train operates **daily**. A specific departure is identified by `(train, departureDate)`. |
| BR-103 | Availability for a departure = `100 − confirmed tickets` for that `(train, departureDate)` (per AMB-005). |
| BR-104 | Availability shown before payment is **advisory** (NFR-008). No seat hold exists; a `PENDING_PAYMENT` booking reserves nothing. |
| BR-105 | Availability at verified payment success is **authoritative** and decides confirmation (FR-011/FR-012). |
| BR-106 | Search matches `origin` and `destination` as case-insensitive exact strings against the train record, for a given `departureDate`. Edge cases (identical origin/destination, invalid dates, empty results) are deferred per AMB-004 — presentation only, no rule change. |
| BR-107 | Total amount = `quantity × fare`, always computed server-side. Amounts are integer BDT. Times are Bangladesh timezone (`Asia/Dhaka`) local values stored as `HH:mm`; dates as `YYYY-MM-DD` strings. |

## 2. Booking lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: booking created (qty, names valid)
    PENDING_PAYMENT --> CONFIRMED: verified payment success + capacity sufficient
    PENDING_PAYMENT --> PAID_UNCONFIRMED: verified payment success + capacity insufficient
    PENDING_PAYMENT --> PAYMENT_FAILED: gateway failure / cancel / uncertain
    CONFIRMED --> [*] terminal, immutable
    PAID_UNCONFIRMED --> [*] terminal, immutable
    PAYMENT_FAILED --> [*] terminal (no retry flow in MVP)
```

| State | Meaning | Capacity effect |
|---|---|---|
| `PENDING_PAYMENT` | Created, awaiting gateway payment. Created only after server-side validation: quantity 1..remaining (advisory), exactly one name per ticket (EX-001, EX-003). | None |
| `CONFIRMED` | Verified payment success **and** capacity reserved. Booking reference assigned (FR-016). Confirmation email sent (FR-017). Immutable (NFR-005). | Counts |
| `PAID_UNCONFIRMED` | Verified payment success but capacity insufficient (EX-004). Booking **not** confirmed. Passenger sees the exact approved message (FR-030). Refund is manual, outside the app (FR-031/FR-032). | None |
| `PAYMENT_FAILED` | Gateway reported failure/cancel/uncertain status. Booking never confirms. Minimal handling only — full status-to-outcome mapping deferred (AMB-002, EX-008). | None |

**Terminal-state rule:** a booking in `CONFIRMED`, `PAID_UNCONFIRMED`, or `PAYMENT_FAILED` never changes state again (NFR-005, idempotency per EX-011).

## 3. Payment rules (SSLCommerz)

| ID | Rule |
|---|---|
| BR-301 | Payment is routed through SSLCommerz; the passenger enters card data only on the gateway (NFR-007). The app never receives card details. |
| BR-302 | A booking reaches `CONFIRMED` only after **server-side verified** payment success (IPN and/or gateway validation API). Client-side redirect parameters alone are never trusted. |
| BR-303 | On verified success, the availability check runs atomically: `confirmedCount + quantity ≤ 100`. Success → `CONFIRMED`; failure → `PAID_UNCONFIRMED`. |
| BR-304 | Payment confirmation processing is **idempotent**: repeated IPN/return callbacks for the same transaction change nothing (EX-011 technical requirement). |
| BR-305 | No automatic refund is ever initiated (NFR-010). `PAID_UNCONFIRMED` cases are settled manually outside the application within 48 hours (operational, per refund message). |
| BR-306 | Booking reference format is deferred (AMB-007); implementation must produce a unique, opaque, non-sequential reference. |

## 4. Confirmation & email rules

| ID | Rule |
|---|---|
| BR-401 | Confirmation email is sent once, after transition to `CONFIRMED`, to the passenger's registered email, containing: booking reference, train details, passenger names, total paid (FR-017, NFR-006). |
| BR-402 | Email delivery failure does not roll back the booking. Retry/fallback behavior is deferred (AMB-003); MVP logs the failure. |

## 5. Concurrency rules (oversell prevention)

| ID | Rule |
|---|---|
| BR-501 | The oversell guard is a per-departure counter document `(trainId, departureDate, confirmedCount)` with a **conditional atomic update**: increment only when `confirmedCount + quantity ≤ 100`. |
| BR-502 | Confirmation executes the counter increment and booking-status change inside one MongoDB transaction (Atlas replica set). If the guard fails, the booking becomes `PAID_UNCONFIRMED`. |
| BR-503 | Concurrent successful payments for the last remaining seats resolve to at most 100 confirmed tickets (NFR-001). Losers receive `PAID_UNCONFIRMED` + exact refund message. |
| BR-504 | Duplicate submissions and repeated callbacks are safe: unique index on payment transaction id + terminal-state immutability (EX-011). |

## 6. Explicitly out of scope (no rules defined)

Cancellation, refund workflow, waitlist, seat class/number selection, seat holds, capacity editing, manual staff booking creation/amendment, automatic refund — all excluded per FR-026–FR-029, CON-011. Any such request must return "capability not available" (EX-007); no partial implementations.

---

## 7. Assumptions requiring confirmation

| ID | Assumption | Why it matters | Status |
|---|---|---|---|
| **A-1** | Capacity of 100 applies **per departure `(train, date)`**, not per train forever. | The SRS says "per train"; with daily trains and date-based search, per-departure is the only workable reading — but it is an interpretation. | **Needs your confirmation** |
| A-2 | Trains run daily; arrival is same-day (or next-day if arrival time < departure time, shown as "+1 day" in UI). | Stage 1 approved "fixed daily route"; SRS is silent on recurrence. | Assumed per Stage 1 |
| A-3 | `PAYMENT_FAILED` bookings are never confirmed and have no retry flow in MVP (passenger may start a new booking). | AMB-002/EX-008 defer the mapping; a minimal safe state is still required technically. | Minimal handling only |
| A-4 | Abandoned `PENDING_PAYMENT` bookings never affect availability and may be cleaned up technically later. | No expiry rule exists (no holds). | Assumed |
