import assert from "node:assert/strict"
import { once } from "node:events"
import { createServer } from "node:http"
import { describe, it } from "node:test"

import express from "express"

import {
  createRequireBookingReader,
  createRequirePassenger,
  type PassengerSession,
} from "./require-passenger.ts"

async function postWithSession(session: PassengerSession | null) {
  const app = express()
  app.post(
    "/bookings",
    createRequirePassenger(async () => session),
    (_request, response) => {
      response.json({ passenger: response.locals.passenger })
    }
  )

  const server = createServer(app)
  server.listen(0, "127.0.0.1")
  await once(server, "listening")

  const address = server.address()
  if (!address || typeof address === "string") {
    server.close()
    throw new Error("Could not start the Passenger middleware test server.")
  }

  try {
    return await fetch(`http://127.0.0.1:${address.port}/bookings`, {
      method: "POST",
    })
  } finally {
    server.close()
    await once(server, "close")
  }
}

async function getWithBookingReaderSession(
  session: PassengerSession | null
) {
  const app = express()
  app.get(
    "/bookings/:bookingId",
    createRequireBookingReader(async () => session),
    (_request, response) => {
      response.json({ reader: response.locals.bookingReader })
    }
  )

  const server = createServer(app)
  server.listen(0, "127.0.0.1")
  await once(server, "listening")

  const address = server.address()
  if (!address || typeof address === "string") {
    server.close()
    throw new Error("Could not start the booking reader middleware test server.")
  }

  try {
    return await fetch(`http://127.0.0.1:${address.port}/bookings/booking-1`)
  } finally {
    server.close()
    await once(server, "close")
  }
}

describe("Passenger booking route guard", () => {
  it("rejects guests", async () => {
    const response = await postWithSession(null)
    const body = await response.json()

    assert.equal(response.status, 401)
    assert.equal(body.error.code, "UNAUTHENTICATED")
  })

  it("rejects authenticated non-passenger roles", async () => {
    const response = await postWithSession({
      user: {
        id: "staff-1",
        name: "Staff User",
        email: "staff@example.com",
        role: "OPERATOR",
      },
    })
    const body = await response.json()

    assert.equal(response.status, 403)
    assert.equal(body.error.code, "FORBIDDEN")
  })

  it("accepts a passenger and supplies identity from the session", async () => {
    const response = await postWithSession({
      user: {
        id: "passenger-1",
        name: " Passenger Name ",
        email: " passenger@example.com ",
        role: "PASSENGER",
      },
    })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(body.passenger, {
      id: "passenger-1",
      name: "Passenger Name",
      email: "passenger@example.com",
    })
  })

  describe("Booking reader route guard", () => {
    it("allows staff roles using the session-derived identity", async () => {
      const response = await getWithBookingReaderSession({
        user: {
          id: "operator-1",
          name: "Operator",
          email: "operator@example.com",
          role: "OPERATOR",
        },
      })
      const body = await response.json()

      assert.equal(response.status, 200)
      assert.deepEqual(body.reader, { id: "operator-1", role: "OPERATOR" })
    })
  })
})
