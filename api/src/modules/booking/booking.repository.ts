import {
  MongoServerError,
  ObjectId,
  type Collection,
  type Document,
  type Filter,
} from "mongodb"

import { db } from "../../config/db.ts"
import {
  IdempotencyKeyAlreadyExists,
  type BookingCheckout,
  type BookingListQuery,
  type BookingListResult,
  type BookingMoney,
  type BookingRecord,
  type BookingRepository,
  type NewPendingBooking,
} from "./booking.model.ts"

interface BookingDocument extends Document {
  _id: ObjectId
  userId: string
  trainId: ObjectId
  providerTransactionId: string
  idempotencyKey: string
  requestFingerprint: string
  status: "PENDING_PAYMENT" | "CONFIRMED" | "PAID_UNCONFIRMED"
  quantity: number
  tickets: Array<{ passengerName: string }>
  amountDue?: BookingMoney
  bookingReference?: string | null
  totalPaid?: BookingMoney | null
  checkout: BookingCheckout | null
  confirmedAt?: Date | null
  createdAt: Date
  updatedAt: Date
}

const bookingCollection: Collection<BookingDocument> =
  db.collection<BookingDocument>("bookings")

let indexesPromise: Promise<void> | undefined

async function ensureIndexes() {
  if (!indexesPromise) {
    indexesPromise = Promise.all([
      bookingCollection.createIndex(
        { providerTransactionId: 1 },
        { unique: true, name: "booking_provider_transaction_unique" }
      ),
      bookingCollection.createIndex(
        { userId: 1, idempotencyKey: 1 },
        { unique: true, name: "booking_user_idempotency_unique" }
      ),
      bookingCollection.createIndex(
        { userId: 1, createdAt: -1 },
        { name: "booking_user_created_at" }
      ),
    ])
      .then(() => undefined)
      .catch((error: unknown) => {
        indexesPromise = undefined
        throw error
      })
  }

  await indexesPromise
}

function toRecord(document: BookingDocument): BookingRecord {
  const amountDue = document.amountDue ?? document.checkout?.amount
  if (!amountDue) {
    throw new Error("Booking record is missing its amount due.")
  }

  return {
    id: document._id.toHexString(),
    userId: document.userId,
    trainId: document.trainId.toHexString(),
    providerTransactionId: document.providerTransactionId,
    idempotencyKey: document.idempotencyKey,
    requestFingerprint: document.requestFingerprint,
    status: document.status,
    quantity: document.quantity,
    tickets: document.tickets,
    amountDue,
    ...(document.bookingReference !== undefined
      ? { bookingReference: document.bookingReference }
      : {}),
    ...(document.totalPaid !== undefined
      ? { totalPaid: document.totalPaid }
      : {}),
    ...(document.confirmedAt !== undefined
      ? { confirmedAt: document.confirmedAt }
      : {}),
    checkout: document.checkout ?? null,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  }
}

export const bookingRepository: BookingRepository = {
  async listBookings(query: BookingListQuery): Promise<BookingListResult> {
    await ensureIndexes()

    const filter: Filter<BookingDocument> = {}
    if (query.userId) filter.userId = query.userId
    if (query.status) filter.status = query.status
    if (query.trainId) filter.trainId = new ObjectId(query.trainId)

    const createdAt: { $gte?: Date; $lt?: Date } = {}
    if (query.fromDate) createdAt.$gte = query.fromDate
    if (query.toDateExclusive) createdAt.$lt = query.toDateExclusive
    if (Object.keys(createdAt).length > 0) filter.createdAt = createdAt

    const sort: Record<string, 1 | -1> =
      query.sort === "createdAt:asc"
        ? { createdAt: 1 as const }
        : query.sort === "confirmedAt:desc"
          ? { confirmedAt: -1 as const }
          : { createdAt: -1 as const }
    const [documents, totalItems] = await Promise.all([
      bookingCollection
        .find(filter)
        .sort(sort)
        .skip((query.page - 1) * query.pageSize)
        .limit(query.pageSize)
        .toArray(),
      bookingCollection.countDocuments(filter),
    ])

    return {
      bookings: documents.map(toRecord),
      totalItems,
    }
  },

  async findById(bookingId) {
    if (!ObjectId.isValid(bookingId)) return null
    await ensureIndexes()
    const document = await bookingCollection.findOne({
      _id: new ObjectId(bookingId),
    })
    return document ? toRecord(document) : null
  },

  async findByIdempotencyKey(userId, idempotencyKey) {
    await ensureIndexes()
    const document = await bookingCollection.findOne({ userId, idempotencyKey })
    return document ? toRecord(document) : null
  },

  async insertPendingBooking(booking: NewPendingBooking) {
    await ensureIndexes()
    const document: BookingDocument = {
      _id: new ObjectId(),
      ...booking,
      trainId: new ObjectId(booking.trainId),
      status: "PENDING_PAYMENT",
      tickets: booking.tickets,
      checkout: null,
    }

    try {
      await bookingCollection.insertOne(document)
    } catch (error) {
      if (
        error instanceof MongoServerError &&
        error.code === 11000 &&
        error.keyPattern?.userId === 1 &&
        error.keyPattern?.idempotencyKey === 1
      ) {
        throw new IdempotencyKeyAlreadyExists()
      }
      throw error
    }

    return toRecord(document)
  },

  async saveCheckout(bookingId, checkout, updatedAt) {
    await ensureIndexes()
    const document = await bookingCollection.findOneAndUpdate(
      { _id: new ObjectId(bookingId), status: "PENDING_PAYMENT", checkout: null },
      { $set: { checkout, updatedAt } },
      { returnDocument: "after", includeResultMetadata: false }
    )

    if (!document) {
      const existing = await bookingCollection.findOne({
        _id: new ObjectId(bookingId),
      })
      if (existing?.checkout) return toRecord(existing)
      throw new Error("Pending booking was not available to store checkout.")
    }
    return toRecord(document)
  },
}
