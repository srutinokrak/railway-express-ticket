import { z } from "zod"
import type { Request, Response } from "express"

import { bookingService } from "../../application/booking/index.ts"
import { sendData, sendError } from "../../platform/http-response.ts"
import {
  type Booking,
  BookingSubmissionError,
  PAID_UNCONFIRMED_REFUND_NOTICE,
} from "./booking.model.ts"

const bookingIdSchema = z.string().regex(/^[a-f\d]{24}$/i)
const dhakaDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(isValidDhakaDate, "Expected a valid YYYY-MM-DD date.")

const listBookingsQuerySchema = z
  .object({
    status: z
      .enum(["PENDING_PAYMENT", "CONFIRMED", "PAID_UNCONFIRMED"])
      .optional(),
    trainId: bookingIdSchema.optional(),
    fromDate: dhakaDateSchema.optional(),
    toDate: dhakaDateSchema.optional(),
    userId: z.string().trim().min(1).optional(),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    sort: z
      .enum(["createdAt:desc", "createdAt:asc", "confirmedAt:desc"])
      .default("createdAt:desc"),
  })
  .strict()
  .superRefine((query, context) => {
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      context.addIssue({
        code: "custom",
        path: ["fromDate"],
        message: "fromDate must not be after toDate.",
      })
    }
  })

const bookingRequestSchema = z
  .object({
    trainId: bookingIdSchema,
    quantity: z.number().int().min(1).max(100),
    passengerNames: z
      .array(z.string())
      .min(1)
      .max(100)
      .refine((names) => names.every((name) => name.trim().length > 0)),
  })
  .strict()
  .superRefine((request, context) => {
    if (request.passengerNames.length !== request.quantity) {
      context.addIssue({
        code: "custom",
        path: ["passengerNames"],
        message: "Passenger name count must equal ticket quantity.",
      })
    }
  })

const customerDetailsSchema = z
  .object({
    phone: z.string().refine((value) => value.trim().length > 0),
    addressLine1: z.string().refine((value) => value.trim().length > 0),
    addressLine2: z.string().optional(),
    city: z.string().refine((value) => value.trim().length > 0),
    state: z.string().optional(),
    postalCode: z.string().refine((value) => value.trim().length > 0),
    country: z.string().refine((value) => value.trim().length > 0),
  })
  .strict()

const checkoutRequestSchema = z
  .object({ customerDetails: customerDetailsSchema })
  .strict()

const idempotencyKeySchema = z
  .string()
  .regex(
    /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i
  )

function requestIssues(error: z.ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    code: issue.code,
    message: issue.message,
  }))
}

function isValidDhakaDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    year > 0 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

function dhakaDayStart(value: string) {
  return new Date(`${value}T00:00:00.000+06:00`)
}

function serializeBooking(booking: Booking) {
  return {
    ...booking,
    createdAt: booking.createdAt.toISOString(),
    ...(booking.confirmedAt !== undefined
      ? { confirmedAt: booking.confirmedAt?.toISOString() ?? null }
      : {}),
    ...(booking.status === "PAID_UNCONFIRMED"
      ? { refundNotice: PAID_UNCONFIRMED_REFUND_NOTICE }
      : {}),
  }
}

function passengerContext(value: unknown): value is {
  id: string
  name: string
  email: string
} {
  if (typeof value !== "object" || value === null) return false
  const passenger = value as Record<string, unknown>
  return (
    typeof passenger.id === "string" &&
    typeof passenger.name === "string" &&
    typeof passenger.email === "string"
  )
}

function sendBookingError(response: Response, error: BookingSubmissionError) {
  const statusByCode = {
    NOT_FOUND: 404,
    QUANTITY_EXCEEDS_AVAILABILITY: 409,
    IDEMPOTENCY_KEY_REUSE: 409,
    BOOKING_CREATION_IN_PROGRESS: 409,
    BOOKING_NOT_PENDING: 409,
    UPSTREAM_UNAVAILABLE: 502,
  } as const
  const requestId = sendError(
    response,
    statusByCode[error.code],
    error.code,
    error.message
  )
  if (error.code === "UPSTREAM_UNAVAILABLE") {
    console.error(`Booking checkout initiation failed (${requestId}).`, error)
  }
}

function requirePassengerContext(response: Response) {
  const passenger = response.locals.passenger
  if (passengerContext(passenger)) return passenger

  const requestId = sendError(
    response,
    500,
    "INTERNAL_ERROR",
    "The current account could not be verified."
  )
  console.error(`Booking request has no Passenger session (${requestId}).`)
  return null
}

async function listBookings(request: Request, response: Response) {
  const query = listBookingsQuerySchema.safeParse(request.query)
  if (!query.success) {
    sendError(
      response,
      400,
      "VALIDATION_ERROR",
      "Booking filters are invalid.",
      requestIssues(query.error)
    )
    return
  }

  const reader = response.locals.bookingReader
  if (
    typeof reader !== "object" ||
    reader === null ||
    typeof reader.id !== "string" ||
    (reader.role !== "PASSENGER" &&
      reader.role !== "OPERATOR" &&
      reader.role !== "ADMIN")
  ) {
    const requestId = sendError(
      response,
      500,
      "INTERNAL_ERROR",
      "The current account could not be verified."
    )
    console.error(`Booking list has no authorized session (${requestId}).`)
    return
  }

  if (reader.role === "PASSENGER" && query.data.userId) {
    sendError(
      response,
      403,
      "FORBIDDEN",
      "Passengers cannot filter bookings by user id."
    )
    return
  }

  const fromDate = query.data.fromDate
    ? dhakaDayStart(query.data.fromDate)
    : undefined
  const toDateExclusive = query.data.toDate
    ? new Date(dhakaDayStart(query.data.toDate).getTime() + 24 * 60 * 60 * 1000)
    : undefined

  try {
    const result = await bookingService.listBookings(
      reader.id,
      reader.role !== "PASSENGER",
      {
        ...(query.data.status ? { status: query.data.status } : {}),
        ...(query.data.trainId ? { trainId: query.data.trainId } : {}),
        ...(fromDate ? { fromDate } : {}),
        ...(toDateExclusive ? { toDateExclusive } : {}),
        ...(query.data.userId ? { userId: query.data.userId } : {}),
        page: query.data.page,
        pageSize: query.data.pageSize,
        sort: query.data.sort,
      }
    )
    sendData(response, 200, {
      data: result.bookings.map(serializeBooking),
      pagination: result.pagination,
    })
  } catch (error) {
    const requestId = sendError(
      response,
      500,
      "INTERNAL_ERROR",
      "Could not load bookings."
    )
    console.error(`Booking list failed (${requestId}).`, error)
  }
}

async function getBooking(request: Request, response: Response) {
  const bookingId = bookingIdSchema.safeParse(request.params.bookingId)
  if (!bookingId.success) {
    sendError(response, 400, "VALIDATION_ERROR", "Invalid booking id.")
    return
  }

  const reader = response.locals.bookingReader
  if (
    typeof reader !== "object" ||
    reader === null ||
    typeof reader.id !== "string" ||
    (reader.role !== "PASSENGER" &&
      reader.role !== "OPERATOR" &&
      reader.role !== "ADMIN")
  ) {
    const requestId = sendError(
      response,
      500,
      "INTERNAL_ERROR",
      "The current account could not be verified."
    )
    console.error(`Booking read has no authorized session (${requestId}).`)
    return
  }

  try {
    const booking = await bookingService.getBooking(
      reader.id,
      bookingId.data,
      reader.role !== "PASSENGER"
    )
    if (!booking) {
      sendError(response, 404, "NOT_FOUND", "Booking not found.")
      return
    }
    sendData(response, 200, serializeBooking(booking))
  } catch (error) {
    const requestId = sendError(
      response,
      500,
      "INTERNAL_ERROR",
      "Could not load this booking."
    )
    console.error(`Booking read failed (${requestId}).`, error)
  }
}

async function createBooking(request: Request, response: Response) {
  const body = bookingRequestSchema.safeParse(request.body)
  if (!body.success) {
    sendError(
      response,
      400,
      "VALIDATION_ERROR",
      "Booking details are invalid.",
      requestIssues(body.error)
    )
    return
  }

  const idempotencyKey = idempotencyKeySchema.safeParse(
    request.get("Idempotency-Key")
  )
  if (!idempotencyKey.success) {
    sendError(
      response,
      400,
      "VALIDATION_ERROR",
      "A valid UUIDv4 Idempotency-Key header is required.",
      [
        {
          path: "Idempotency-Key",
          code: "INVALID_UUID",
          message: "Use a UUIDv4 idempotency key.",
        },
      ]
    )
    return
  }

  const passenger = requirePassengerContext(response)
  if (!passenger) return

  try {
    const submission = await bookingService.createBooking(
      passenger.id,
      idempotencyKey.data,
      body.data
    )
    if (submission.replayed) {
      response.setHeader("Idempotency-Replayed", "true")
    }
    sendData(response, 201, {
      booking: {
        ...submission.booking,
        createdAt: submission.booking.createdAt.toISOString(),
      },
    })
  } catch (error) {
    if (error instanceof BookingSubmissionError) {
      sendBookingError(response, error)
      return
    }

    const requestId = sendError(
      response,
      500,
      "INTERNAL_ERROR",
      "Could not create this booking."
    )
    console.error(`Booking creation failed (${requestId}).`, error)
  }
}

async function startCheckout(request: Request, response: Response) {
  const bookingId = bookingIdSchema.safeParse(request.params.bookingId)
  if (!bookingId.success) {
    sendError(response, 400, "VALIDATION_ERROR", "Invalid booking id.")
    return
  }

  const body = checkoutRequestSchema.safeParse(request.body)
  if (!body.success) {
    sendError(
      response,
      400,
      "VALIDATION_ERROR",
      "Checkout details are invalid.",
      requestIssues(body.error)
    )
    return
  }

  const passenger = requirePassengerContext(response)
  if (!passenger) return

  try {
    const initiation = await bookingService.startCheckout(
      passenger.id,
      passenger.name,
      passenger.email,
      bookingId.data,
      body.data.customerDetails
    )
    sendData(response, 200, { checkout: initiation.checkout })
  } catch (error) {
    if (error instanceof BookingSubmissionError) {
      sendBookingError(response, error)
      return
    }

    const requestId = sendError(
      response,
      500,
      "INTERNAL_ERROR",
      "Could not start payment for this booking."
    )
    console.error(`Booking checkout failed (${requestId}).`, error)
  }
}

export default { createBooking, getBooking, listBookings, startCheckout }
