import { createHmac, randomBytes } from "node:crypto"

import type { TrainRepository } from "../train/train.model.ts"
import {
  BookingSubmissionError,
  IdempotencyKeyAlreadyExists,
  type Booking,
  type BookingCheckout,
  type BookingCustomerDetails,
  type BookingListQuery,
  type BookingRecord,
  type BookingRepository,
  type CheckoutAdapter,
  type CreateBookingInput,
} from "./booking.model.ts"

export interface BookingSubmission {
  booking: Booking
  replayed: boolean
}

export interface CheckoutInitiation {
  booking: Booking
  checkout: BookingCheckout
}

function requestFingerprint(input: CreateBookingInput, secret: string) {
  const canonicalInput = {
    trainId: input.trainId.toLowerCase(),
    quantity: input.quantity,
    passengerNames: input.passengerNames,
  }

  return createHmac("sha256", secret)
    .update(JSON.stringify(canonicalInput))
    .digest("hex")
}

function toBooking(record: {
  id: string
  userId: string
  trainId: string
  status: Booking["status"]
  quantity: number
  tickets: Booking["tickets"]
  amountDue: Booking["amountDue"]
  createdAt: Date
  bookingReference?: Booking["bookingReference"]
  totalPaid?: Booking["totalPaid"]
  confirmedAt?: Booking["confirmedAt"]
}): Booking {
  return {
    id: record.id,
    userId: record.userId,
    trainId: record.trainId,
    status: record.status,
    quantity: record.quantity,
    tickets: record.tickets,
    amountDue: record.amountDue,
    ...(record.bookingReference !== undefined
      ? { bookingReference: record.bookingReference }
      : {}),
    ...(record.totalPaid !== undefined ? { totalPaid: record.totalPaid } : {}),
    ...(record.confirmedAt !== undefined
      ? { confirmedAt: record.confirmedAt }
      : {}),
    createdAt: record.createdAt,
  }
}

function replay(record: BookingRecord): BookingSubmission {
  return {
    booking: toBooking(record),
    replayed: true,
  }
}

export function createBookingApplicationService(
  repository: BookingRepository,
  trains: Pick<TrainRepository, "findTrainById">,
  checkoutAdapter: CheckoutAdapter,
  now: () => Date = () => new Date(),
  createProviderTransactionId: () => string = () =>
    `txn_${randomBytes(12).toString("hex")}`,
  fingerprintSecret = process.env.BETTER_AUTH_SECRET
) {
  async function findReplay(
    userId: string,
    idempotencyKey: string,
    fingerprint: string
  ) {
    const existing = await repository.findByIdempotencyKey(
      userId,
      idempotencyKey
    )
    if (!existing) return null
    if (existing.requestFingerprint !== fingerprint) {
      throw new BookingSubmissionError(
        "IDEMPOTENCY_KEY_REUSE",
        "Idempotency key was already used with a different payload."
      )
    }
    return replay(existing)
  }

  return {
    async listBookings(
      userId: string,
      canReadAny: boolean,
      query: BookingListQuery
    ) {
      const result = await repository.listBookings({
        ...query,
        userId: canReadAny ? query.userId : userId,
      })
      const totalPages = Math.ceil(result.totalItems / query.pageSize)

      return {
        bookings: result.bookings.map(toBooking),
        pagination: {
          page: query.page,
          pageSize: query.pageSize,
          totalItems: result.totalItems,
          totalPages,
          hasNext: query.page < totalPages,
        },
      }
    },

    async createBooking(
      userId: string,
      idempotencyKey: string,
      input: CreateBookingInput
    ): Promise<BookingSubmission> {
      if (!fingerprintSecret) {
        throw new Error("BETTER_AUTH_SECRET is required for booking idempotency.")
      }
      const fingerprint = requestFingerprint(input, fingerprintSecret)
      const existing = await findReplay(userId, idempotencyKey, fingerprint)
      if (existing) return existing

      const train = await trains.findTrainById(input.trainId)
      if (!train) {
        throw new BookingSubmissionError("NOT_FOUND", "Train not found.")
      }

      const remainingSeats = train.capacity - train.confirmedCount
      if (input.quantity > remainingSeats) {
        throw new BookingSubmissionError(
          "QUANTITY_EXCEEDS_AVAILABILITY",
          "Requested quantity exceeds currently displayed remaining seats."
        )
      }

      const amountMinor = train.fare.amountMinor * input.quantity
      if (!Number.isSafeInteger(amountMinor)) {
        throw new Error("Checkout amount exceeds the supported range.")
      }

      const createdAt = now()
      let booking
      try {
        booking = await repository.insertPendingBooking({
          userId,
          trainId: train.id,
          providerTransactionId: createProviderTransactionId(),
          idempotencyKey,
          requestFingerprint: fingerprint,
          quantity: input.quantity,
          tickets: input.passengerNames.map((passengerName) => ({
            passengerName,
          })),
          amountDue: { amountMinor, currency: "BDT" },
          createdAt,
          updatedAt: createdAt,
        })
      } catch (error) {
        if (!(error instanceof IdempotencyKeyAlreadyExists)) throw error
        const duplicate = await findReplay(userId, idempotencyKey, fingerprint)
        if (duplicate) return duplicate
        throw new BookingSubmissionError(
          "BOOKING_CREATION_IN_PROGRESS",
          "This booking request is still being processed."
        )
      }

      return {
        booking: toBooking(booking),
        replayed: false,
      }
    },

    async getBooking(
      userId: string,
      bookingId: string,
      canReadAny = false
    ): Promise<Booking | null> {
      const record = await repository.findById(bookingId)
      if (!record || (!canReadAny && record.userId !== userId)) return null
      return toBooking(record)
    },

    async startCheckout(
      userId: string,
      userName: string,
      userEmail: string,
      bookingId: string,
      customerDetails: BookingCustomerDetails
    ): Promise<CheckoutInitiation> {
      const booking = await repository.findById(bookingId)
      if (!booking || booking.userId !== userId) {
        throw new BookingSubmissionError("NOT_FOUND", "Booking not found.")
      }
      if (booking.status !== "PENDING_PAYMENT") {
        throw new BookingSubmissionError(
          "BOOKING_NOT_PENDING",
          "Only pending bookings can proceed to payment."
        )
      }
      if (booking.checkout) {
        return { booking: toBooking(booking), checkout: booking.checkout }
      }

      const train = await trains.findTrainById(booking.trainId)
      if (!train) {
        throw new BookingSubmissionError("NOT_FOUND", "Train not found.")
      }

      let redirectUrl: string
      try {
        redirectUrl = await checkoutAdapter.startHostedCheckout({
          providerTransactionId: booking.providerTransactionId,
          amount: booking.amountDue,
          train,
          quantity: booking.quantity,
          userName,
          userEmail,
          customerDetails,
        })
      } catch {
        const latest = await repository.findById(bookingId)
        if (latest?.checkout) {
          return { booking: toBooking(latest), checkout: latest.checkout }
        }
        throw new BookingSubmissionError(
          "UPSTREAM_UNAVAILABLE",
          "Could not start hosted checkout. Try again with a new booking request."
        )
      }

      const checkout: BookingCheckout = {
        provider: "SSLCOMMERZ",
        providerTransactionId: booking.providerTransactionId,
        redirectUrl,
        amount: booking.amountDue,
      }
      let completed: BookingRecord
      try {
        completed = await repository.saveCheckout(
          booking.id,
          checkout,
          now()
        )
      } catch (error) {
        const latest = await repository.findById(bookingId)
        if (latest?.checkout) {
          return { booking: toBooking(latest), checkout: latest.checkout }
        }
        throw error
      }

      return {
        booking: toBooking(completed),
        checkout: completed.checkout ?? checkout,
      }
    },
  }
}
