import type { RequestHandler } from "express"

import { sendError } from "../../platform/http-response.ts"

export interface PassengerSession {
  user: {
    id: unknown
    name: unknown
    email: unknown
    role: unknown
  }
}

type SessionLookup = (headers: Headers) => Promise<PassengerSession | null>

export function createRequireBookingReader(
  getSession: SessionLookup
): RequestHandler {
  return async (request, response, next) => {
    response.setHeader("Cache-Control", "no-store")
    const headers = new Headers()
    const cookie = request.get("cookie")
    if (cookie) headers.set("cookie", cookie)

    try {
      const session = await getSession(headers)
      if (
        !session ||
        typeof session.user.id !== "string" ||
        !session.user.id.trim()
      ) {
        sendError(
          response,
          401,
          "UNAUTHENTICATED",
          "A signed-in account is required."
        )
        return
      }

      const role = session.user.role
      if (
        role !== "PASSENGER" &&
        role !== "OPERATOR" &&
        role !== "ADMIN"
      ) {
        sendError(
          response,
          403,
          "FORBIDDEN",
          "This account cannot read bookings."
        )
        return
      }

      response.locals.bookingReader = {
        id: session.user.id,
        role,
      }
      next()
    } catch (error) {
      const requestId = sendError(
        response,
        500,
        "INTERNAL_ERROR",
        "Could not verify the current session."
      )
      console.error(`Booking reader session verification failed (${requestId}).`, error)
    }
  }
}

export function createRequirePassenger(
  getSession: SessionLookup
): RequestHandler {
  return async (request, response, next) => {
    response.setHeader("Cache-Control", "no-store")
    const headers = new Headers()
    const cookie = request.get("cookie")
    if (cookie) headers.set("cookie", cookie)

    try {
      const session = await getSession(headers)
      if (
        !session ||
        typeof session.user.id !== "string" ||
        !session.user.id.trim()
      ) {
        sendError(
          response,
          401,
          "UNAUTHENTICATED",
          "A signed-in Passenger account is required."
        )
        return
      }
      if (session.user.role !== "PASSENGER") {
        sendError(
          response,
          403,
          "FORBIDDEN",
          "Only a Passenger can submit a booking."
        )
        return
      }
      if (
        typeof session.user.name !== "string" ||
        !session.user.name.trim() ||
        typeof session.user.email !== "string" ||
        !session.user.email.trim()
      ) {
        const requestId = sendError(
          response,
          500,
          "INTERNAL_ERROR",
          "The current account is missing required checkout details."
        )
        console.error(`Passenger session data invalid (${requestId}).`)
        return
      }

      response.locals.passenger = {
        id: session.user.id,
        name: session.user.name.trim(),
        email: session.user.email.trim(),
      }
      next()
    } catch (error) {
      const requestId = sendError(
        response,
        500,
        "INTERNAL_ERROR",
        "Could not verify the current session."
      )
      console.error(`Passenger session verification failed (${requestId}).`, error)
    }
  }
}
