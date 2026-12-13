import type { RequestHandler } from "express"

import { sendError } from "../platform/http-response.ts"

interface AdminSession {
  user: { role: unknown }
}

type SessionLookup = (headers: Headers) => Promise<AdminSession | null>

export function createRequireAdmin(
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

      if (!session) {
        sendError(
          response,
          401,
          "UNAUTHENTICATED",
          "A signed-in Admin account is required."
        )
        return
      }

      if (session.user.role !== "ADMIN") {
        sendError(
          response,
          403,
          "FORBIDDEN",
          "Only an Admin can manage users and roles."
        )
        return
      }

      next()
    } catch {
      const requestId = sendError(
        response,
        500,
        "INTERNAL_ERROR",
        "Could not verify the current session."
      )
      console.error(`Admin session verification failed (${requestId}).`)
    }
  }
}
