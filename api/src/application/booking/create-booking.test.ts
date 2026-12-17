import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  BookingSubmissionError,
  type BookingListQuery,
  type BookingRecord,
  type BookingRepository,
  type CheckoutAdapter,
  type CreateBookingInput,
} from "../../modules/booking/booking.model.ts"
import { createBookingApplicationService } from "../../modules/booking/booking.service.ts"
import type { Train, TrainRepository } from "../../modules/train/train.model.ts"

const train: Train = {
  id: "691f1c2a4f8e5b0012345678",
  name: "Subarna Express",
  number: "701",
  origin: "Dhaka",
  destination: "Chattogram",
  departureTime: "07:00",
  arrivalTime: "13:00",
  timezone: "Asia/Dhaka",
  fare: { amountMinor: 85000, currency: "BDT" },
  capacity: 100,
  confirmedCount: 15,
  createdAt: new Date("2026-12-16T08:00:00.000Z"),
  updatedAt: new Date("2026-12-16T08:00:00.000Z"),
}

const input: CreateBookingInput = {
  trainId: train.id,
  quantity: 2,
  passengerNames: ["Ayesha Rahman", "Rahim Rahman"],
}

const customerDetails = {
  phone: "01700000000",
  addressLine1: "12 Example Road",
  city: "Dhaka",
  postalCode: "1000",
  country: "Bangladesh",
}

const idempotencyKey = "92f1c2a4-f8e5-4b00-9234-56789abcdef0"
const bookingId = "691f1d10bf77a2001a4b0001"
const checkoutUrl = "https://sandbox.sslcommerz.com/gwprocess/v4/example"

function createHarness(remainingSeats = 85) {
  const savedRecords = new Map<string, BookingRecord>()
  const calls = { checkout: 0, insert: 0 }
  let trainFareAmountMinor = train.fare.amountMinor
  let lastBookingListQuery: BookingListQuery | undefined

  const repository: BookingRepository = {
    async listBookings(query) {
      lastBookingListQuery = query
      const bookings = [...savedRecords.values()].filter(
        (record) => !query.userId || record.userId === query.userId
      )
      return { bookings, totalItems: bookings.length }
    },
    async findById(id) {
      return savedRecords.get(id) ?? null
    },
    async findByIdempotencyKey(userId, key) {
      return (
        [...savedRecords.values()].find(
          (record) => record.userId === userId && record.idempotencyKey === key
        ) ?? null
      )
    },
    async insertPendingBooking(booking) {
      calls.insert += 1
      const record: BookingRecord = {
        ...booking,
        id: bookingId,
        status: "PENDING_PAYMENT",
        checkout: null,
      }
      savedRecords.set(record.id, record)
      return record
    },
    async saveCheckout(id, checkout, updatedAt) {
      const record = savedRecords.get(id)
      assert.ok(record)
      const updated = { ...record, checkout, updatedAt }
      savedRecords.set(id, updated)
      return updated
    },
  }

  const trains: Pick<TrainRepository, "findTrainById"> = {
    async findTrainById(id) {
      if (id !== train.id) return null
      return {
        ...train,
        fare: { ...train.fare, amountMinor: trainFareAmountMinor },
        confirmedCount: 100 - remainingSeats,
      }
    },
  }

  const checkout: CheckoutAdapter = {
    async startHostedCheckout(request) {
      calls.checkout += 1
      assert.equal(request.amount.amountMinor, 170000)
      return checkoutUrl
    },
  }

  const service = createBookingApplicationService(
    repository,
    trains,
    checkout,
    () => new Date("2026-12-16T09:00:00.000Z"),
    () => "txn_test00000000000000000000",
    "test-only-fingerprint-secret"
  )

  return {
    service,
    calls,
    seedBooking(record: BookingRecord) {
      savedRecords.set(record.id, record)
    },
    getLastBookingListQuery() {
      return lastBookingListQuery
    },
    setTrainFare(amountMinor: number) {
      trainFareAmountMinor = amountMinor
    },
  }
}

describe("booking submission application service", () => {
  it("saves the booking and fare without starting checkout", async () => {
    const { service, calls } = createHarness()

    const result = await service.createBooking("user-1", idempotencyKey, input)

    assert.equal(result.booking.status, "PENDING_PAYMENT")
    assert.equal(result.booking.userId, "user-1")
    assert.equal(result.booking.quantity, 2)
    assert.equal(result.booking.amountDue.amountMinor, 170000)
    assert.deepEqual(result.booking.tickets, [
      { passengerName: "Ayesha Rahman" },
      { passengerName: "Rahim Rahman" },
    ])
    assert.equal(result.replayed, false)
    assert.deepEqual(calls, { checkout: 0, insert: 1 })
  })

  it("replays the original booking without starting checkout", async () => {
    const { service, calls } = createHarness()

    const first = await service.createBooking("user-1", idempotencyKey, input)
    const replay = await service.createBooking("user-1", idempotencyKey, input)

    assert.equal(replay.replayed, true)
    assert.deepEqual(replay.booking, first.booking)
    assert.deepEqual(calls, { checkout: 0, insert: 1 })
  })

  it("rejects idempotency-key reuse with a different payload", async () => {
    const { service } = createHarness()

    await service.createBooking("user-1", idempotencyKey, input)

    await assert.rejects(
      service.createBooking("user-1", idempotencyKey, {
        ...input,
        passengerNames: ["Ayesha Rahman", "Different Passenger"],
      }),
      (error: unknown) =>
        error instanceof BookingSubmissionError &&
        error.code === "IDEMPOTENCY_KEY_REUSE"
    )
  })

  it("rejects quantities above advisory remaining seats before saving", async () => {
    const { service, calls } = createHarness(1)

    await assert.rejects(
      service.createBooking("user-1", idempotencyKey, {
        ...input,
        quantity: 2,
      }),
      (error: unknown) =>
        error instanceof BookingSubmissionError &&
        error.code === "QUANTITY_EXCEEDS_AVAILABILITY"
    )
    assert.deepEqual(calls, { checkout: 0, insert: 0 })
  })

  it("starts checkout only on request and reuses the saved checkout", async () => {
    const { service, calls, setTrainFare } = createHarness()
    const booking = await service.createBooking("user-1", idempotencyKey, input)
    setTrainFare(100000)

    const first = await service.startCheckout(
      "user-1",
      "Ayesha Rahman",
      "ayesha@example.com",
      booking.booking.id,
      customerDetails
    )
    const replay = await service.startCheckout(
      "user-1",
      "Ayesha Rahman",
      "ayesha@example.com",
      booking.booking.id,
      customerDetails
    )

    assert.equal(first.checkout.redirectUrl, checkoutUrl)
    assert.deepEqual(replay.checkout, first.checkout)
    assert.deepEqual(calls, { checkout: 1, insert: 1 })
  })

  it("does not return or start checkout for another passenger's booking", async () => {
    const { service, calls } = createHarness()
    const booking = await service.createBooking("user-1", idempotencyKey, input)

    assert.equal(await service.getBooking("user-2", booking.booking.id), null)
    assert.deepEqual(
      await service.getBooking("operator-1", booking.booking.id, true),
      booking.booking
    )
    await assert.rejects(
      service.startCheckout(
        "user-2",
        "Other Passenger",
        "other@example.com",
        booking.booking.id,
        customerDetails
      ),
      (error: unknown) =>
        error instanceof BookingSubmissionError && error.code === "NOT_FOUND"
    )
    assert.deepEqual(calls, { checkout: 0, insert: 1 })
  })

  it("scopes passenger booking lists to the authenticated user", async () => {
    const {
      service,
      seedBooking,
      getLastBookingListQuery,
    } = createHarness()
    const ownBooking = await service.createBooking(
      "user-1",
      idempotencyKey,
      input
    )
    seedBooking({
      ...ownBooking.booking,
      id: "691f1d10bf77a2001a4b0002",
      userId: "user-2",
      providerTransactionId: "txn_other_user",
      idempotencyKey: "another-idempotency-key",
      requestFingerprint: "another-fingerprint",
      checkout: null,
      updatedAt: ownBooking.booking.createdAt,
    })

    const result = await service.listBookings("user-1", false, {
      userId: "user-2",
      page: 1,
      pageSize: 20,
      sort: "createdAt:desc",
    })

    assert.deepEqual(
      result.bookings.map((booking) => booking.id),
      [ownBooking.booking.id]
    )
    assert.equal(getLastBookingListQuery()?.userId, "user-1")
    assert.equal(result.pagination.totalItems, 1)
  })
})
