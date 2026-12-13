import { randomUUID } from "node:crypto"
import type { Response } from "express"

interface ValidationIssue {
  path: string
  code: string
  message: string
}

export function sendData(
  response: Response,
  status: number,
  data: unknown
): void {
  response.setHeader("X-Request-Id", randomUUID())
  response.setHeader("Cache-Control", "no-store")
  response.status(status).json(data)
}

export function sendError(
  response: Response,
  status: number,
  code: string,
  message: string,
  issues?: ValidationIssue[]
): string {
  const requestId = randomUUID()
  response.setHeader("X-Request-Id", requestId)
  response.setHeader("Cache-Control", "no-store")
  response.status(status).json({
    error: {
      code,
      message,
      requestId,
      ...(issues ? { issues } : {}),
    },
  })
  return requestId
}
