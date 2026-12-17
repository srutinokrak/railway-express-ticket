import type { Train } from "../train/train.model.ts"

export const PAID_UNCONFIRMED_REFUND_NOTICE = {
  code: "REFUND_48H",
  message: "Ticket is not available anymore. Your money will be refunded in 48 hours.",
} as const

export type BookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "PAID_UNCONFIRMED"

export interface BookingTicket {
  passengerName: string
}

export interface BookingMoney {
  amountMinor: number
  currency: "BDT"
}

export interface BookingCheckout {
  provider: "SSLCOMMERZ"
  providerTransactionId: string
  redirectUrl: string
  amount: BookingMoney
}

export interface Booking {
  id: string
  userId: string
  trainId: string
  status: BookingStatus
  quantity: number
  tickets: BookingTicket[]
  amountDue: BookingMoney
  bookingReference?: string | null
  totalPaid?: BookingMoney | null
  confirmedAt?: Date | null
  createdAt: Date
}

export interface BookingRecord extends Booking {
  providerTransactionId: string
  idempotencyKey: string
  requestFingerprint: string
  checkout: BookingCheckout | null
  updatedAt: Date
}

export type BookingSort =
  | "createdAt:desc"
  | "createdAt:asc"
  | "confirmedAt:desc"

export interface BookingListQuery {
  status?: BookingStatus
  trainId?: string
  fromDate?: Date
  toDateExclusive?: Date
  userId?: string
  page: number
  pageSize: number
  sort: BookingSort
}

export interface BookingListResult {
  bookings: BookingRecord[]
  totalItems: number
}

export interface NewPendingBooking {
  userId: string
  trainId: string
  providerTransactionId: string
  idempotencyKey: string
  requestFingerprint: string
  quantity: number
  tickets: BookingTicket[]
  amountDue: BookingMoney
  createdAt: Date
  updatedAt: Date
}

export interface BookingCustomerDetails {
  phone: string
  addressLine1: string
  addressLine2?: string
  city: string
  state?: string
  postalCode: string
  country: string
}

export interface CreateBookingInput {
  trainId: string
  quantity: number
  passengerNames: string[]
}

export interface BookingRepository {
  listBookings(query: BookingListQuery): Promise<BookingListResult>
  findById(bookingId: string): Promise<BookingRecord | null>
  findByIdempotencyKey(
    userId: string,
    idempotencyKey: string
  ): Promise<BookingRecord | null>
  insertPendingBooking(booking: NewPendingBooking): Promise<BookingRecord>
  saveCheckout(
    bookingId: string,
    checkout: BookingCheckout,
    updatedAt: Date
  ): Promise<BookingRecord>
}

export interface CheckoutRequest {
  providerTransactionId: string
  amount: BookingMoney
  train: Train
  quantity: number
  userName: string
  userEmail: string
  customerDetails: BookingCustomerDetails
}

export interface CheckoutAdapter {
  startHostedCheckout(request: CheckoutRequest): Promise<string>
}

export class IdempotencyKeyAlreadyExists extends Error {
  constructor() {
    super("A booking already uses this idempotency key.")
    this.name = "IdempotencyKeyAlreadyExists"
  }
}

export type BookingSubmissionErrorCode =
  | "NOT_FOUND"
  | "QUANTITY_EXCEEDS_AVAILABILITY"
  | "IDEMPOTENCY_KEY_REUSE"
  | "BOOKING_CREATION_IN_PROGRESS"
  | "BOOKING_NOT_PENDING"
  | "UPSTREAM_UNAVAILABLE"

export class BookingSubmissionError extends Error {
  readonly code: BookingSubmissionErrorCode

  constructor(
    code: BookingSubmissionErrorCode,
    message: string
  ) {
    super(message)
    this.code = code
    this.name = "BookingSubmissionError"
  }
}
