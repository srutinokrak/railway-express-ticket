import type { RequestHandler } from "express"

import { sendError } from "../platform/http-response.ts"

interface TrainStaffSession {
  user: {
    id: unknown
    role: unknown
  }
}

type SessionLookup = (headers: Headers) => Promise<TrainStaffSession | null>

export function createRequireTrainStaff(
  getSession: SessionLookup
): RequestHandler {
  return async (request, response, next) => {
    response.setHeader("Cache-Control", "no-store")
    const headers = new Headers()
    const cookie = request.get("cookie")
    if (cookie) {
      headers.set("cookie", cookie)
    }

    try {
      const session = await getSession(headers)

      if (!session || typeof session.user.id !== "string") {
        sendError(
          response,
          401,
          "UNAUTHENTICATED",
          "A signed-in Operator or Admin account is required."
        )
        return
      }

      if (
        session.user.role !== "OPERATOR" &&
        session.user.role !== "ADMIN"
      ) {
        sendError(
          response,
          403,
          "FORBIDDEN",
          "Only an Operator or Admin can manage trains."
        )
        return
      }

      next()
    } catch (error) {
      const requestId = sendError(
        response,
        500,
        "INTERNAL_ERROR",
        "Could not verify the current session."
      )
      console.error(`Train session verification failed (${requestId}).`, error)
    }
  }
}
