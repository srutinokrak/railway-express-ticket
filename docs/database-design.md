# Database Design — Railway Ticket Booking

**Status:** Draft for approval (Stage 5)
**Engine:** MongoDB Atlas (replica set — required for transactions), ODM: Mongoose.
**Conventions:** money = integer BDT; dates = `YYYY-MM-DD` strings (Bangladesh timezone); times = `HH:mm` strings; all docs have `createdAt`/`updatedAt`.

---

## 1. ER diagram

```mermaid
erDiagram
    USER ||--o{ BOOKING : "places"
    TRAIN ||--o{ BOOKING : "sold for"
    TRAIN ||--o{ DEPARTURE : "operates as"
    DEPARTURE ||--o{ BOOKING : "confirmed tickets counted in"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role "passenger | operator | admin"
    }
    TRAIN {
        ObjectId _id PK
        string number UK
        string name
        string origin
        string destination
        string departureTime "HH:mm Asia/Dhaka"
        string arrivalTime "HH:mm"
        int fare "BDT"
        int capacity "always 100, not writable"
    }
    DEPARTURE {
        ObjectId _id PK
        ObjectId trainId FK
        string date "YYYY-MM-DD"
        int confirmedCount "0..100"
    }
    BOOKING {
        ObjectId _id PK
        string reference "UK, assigned on confirmation"
        ObjectId passengerId FK
        ObjectId trainId FK
        string departureDate "YYYY-MM-DD"
        int quantity
        object passengers "array of {name}, length == quantity"
        int totalAmount "qty * fare, server-computed"
        string status "pending_payment | confirmed | paid_unconfirmed | payment_failed"
        object payment "transactionId UK-sparse, valId, method, paidAt"
        string confirmedAt "set on confirmation"
    }
```

## 2. Collections

### `users`
| Field | Type | Notes |
|---|---|---|
| `name` | string | required |
| `email` | string | required, lowercase, **unique index** |
| `passwordHash` | string | bcrypt (cost 10+); never returned by API |
| `role` | enum `passenger\|operator\|admin` | default `passenger`; changed only via admin (PERM-009) |

Indexes: `{ email: 1 }` unique; `{ role: 1 }` (admin user list).

### `trains`
| Field | Type | Notes |
|---|---|---|
| `number` | string | required, **unique index** |
| `name`, `origin`, `destination` | string | required |
| `departureTime`, `arrivalTime` | string `HH:mm` | validated `^([01]\d\|2[0-3]):[0-5]\d$` |
| `fare` | integer | required, `> 0` (BDT) |
| `capacity` | integer | always `100`; set in schema default, **rejected on update** (FR-022, EX-006) |

Indexes: `{ number: 1 }` unique; `{ origin: 1, destination: 1 }` (search).

### `departures` (capacity counter)
| Field | Type | Notes |
|---|---|---|
| `trainId` | ObjectId | ref `trains` |
| `date` | string `YYYY-MM-DD` | departure date |
| `confirmedCount` | integer | `0..100`, guarded by conditional update |

Indexes: `{ trainId: 1, date: 1 }` **unique** (one counter per departure; upserted on first confirmation).

### `bookings`
| Field | Type | Notes |
|---|---|---|
| `reference` | string | unique sparse index — assigned only on `CONFIRMED` (FR-016) |
| `passengerId` | ObjectId | ref `users` (the buyer) |
| `trainId` | ObjectId | ref `trains` |
| `departureDate` | string | `YYYY-MM-DD` |
| `quantity` | integer | `1..100` |
| `passengers` | `[{ name: string }]` | **length must equal `quantity`** (FR-010) — enforced in service + schema validator |
| `totalAmount` | integer | `quantity × fare`, computed server-side at creation |
| `status` | enum | `pending_payment` → `confirmed` / `paid_unconfirmed` / `payment_failed`; terminal after first transition (NFR-005) |
| `payment` | subdoc | `transactionId` (SSLCommerz `tran_id`, **unique sparse index** → idempotency key), `valId`, `method`, `paidAt` |

Indexes:
- `{ passengerId: 1, createdAt: -1 }` — passenger history (FR-018)
- `{ trainId: 1, departureDate: 1 }` — staff booking views
- `{ status: 1 }` — operational queries
- `{ "payment.transactionId": 1 }` unique sparse — duplicate-callback guard (BR-504)
- `{ reference: 1 }` unique sparse

No PII beyond names/email is stored; no card data anywhere (NFR-007).

## 3. Constraints & application-level validation

| Rule | Enforcement |
|---|---|
| Capacity ≤ 100 per departure | Conditional `$inc` in transaction (BR-501/502) — the only authoritative guard |
| `passengers.length == quantity` | Mongoose schema validator + Zod pre-check + service check (EX-003) |
| Capacity not editable | `capacity` excluded from all update payloads; PATCH schema has no capacity field (FR-022) |
| Confirmed bookings immutable | No update path exists for `status ∈ {confirmed, paid_unconfirmed, payment_failed}`; service refuses (NFR-005) |
| Amounts | Computed server-side only; client amount fields ignored |

## 4. Transactions & atomicity

| Operation | Strategy |
|---|---|
| Create `pending_payment` booking | Single-document insert (atomic by itself) |
| **Confirm booking** | **MongoDB transaction:** conditional counter `$inc` (`confirmedCount + qty ≤ 100`) **and** booking status/reference update commit together (BR-502) |
| Mark `paid_unconfirmed` / `payment_failed` | Single-document update, idempotent (`status: pending_payment` filter) |
| Duplicate IPN | Blocked by unique `payment.transactionId` index + terminal-state filter |

**Note:** Atlas M0 (replica set) supports transactions — no infra change needed.

## 5. Remaining-seat read path

Search and booking forms read `confirmedCount` from `departures` (fallback `0` if the document does not exist yet):

```
remaining(train, date) = 100 − (departures.confirmedCount ?? 0)
```

Advisory before payment (NFR-008); authoritative re-check only inside the confirmation transaction.
