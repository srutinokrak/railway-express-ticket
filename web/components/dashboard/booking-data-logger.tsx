"use client"

import { useEffect, useState } from "react"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isPaginatedBookingResponse(value: unknown): value is {
  data: unknown[]
  pagination: { hasNext: boolean; totalPages: number }
} {
  if (!isRecord(value) || !Array.isArray(value.data)) return false
  if (!isRecord(value.pagination)) return false

  return (
    typeof value.pagination.hasNext === "boolean" &&
    Number.isInteger(value.pagination.totalPages) &&
    Number(value.pagination.totalPages) >= 0
  )
}

function responseError(value: unknown) {
  if (
    isRecord(value) &&
    isRecord(value.error) &&
    typeof value.error.message === "string"
  ) {
    return value.error.message
  }
  return "Could not load your bookings."
}

export default function BookingDataLogger() {
  const [error, setError] = useState("")

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return

    const controller = new AbortController()

    async function loadBookings() {
      const bookings: unknown[] = []
      let page = 1

      while (true) {
        const response = await fetch(
          `/api/v1/bookings?page=${page}&pageSize=100`,
          {
            cache: "no-store",
            credentials: "same-origin",
            headers: { accept: "application/json" },
            signal: controller.signal,
          }
        )

        let body: unknown
        try {
          body = await response.json()
        } catch {
          throw new Error("The booking service returned an invalid response.")
        }

        if (!response.ok) {
          throw new Error(responseError(body))
        }
        if (!isPaginatedBookingResponse(body)) {
          throw new Error("The booking service returned invalid booking data.")
        }

        bookings.push(...body.data)
        if (!body.pagination.hasNext) break

        page += 1
        if (page > body.pagination.totalPages) {
          throw new Error("The booking service returned invalid pagination.")
        }
      }

      console.log("Passenger bookings:", bookings)
    }

    void loadBookings().catch((caughtError: unknown) => {
      if (controller.signal.aborted) return

      const message =
        caughtError instanceof Error
          ? caughtError.message
          : "Could not load your bookings."
      console.error("Could not load passenger bookings.", caughtError)
      setError(message)
    })

    return () => controller.abort()
  }, [])

  if (!error) return null

  return (
    <p role="alert" className="mt-4 text-sm text-red-700">
      Could not load bookings: {error}
    </p>
  )
}
