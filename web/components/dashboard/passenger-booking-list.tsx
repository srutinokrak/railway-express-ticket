"use client"

import { useEffect, useState } from "react"

type Money = {
  amountMinor: number
  currency: "BDT"
}

type Booking = {
  id: string
  trainId: string
  status: "CONFIRMED"
  quantity: number
  tickets: Array<{ passengerName: string }>
  amountDue: Money
  bookingReference?: string | null
  totalPaid?: Money | null
  confirmedAt?: string | null
  createdAt: string
}

type Train = {
  id: string
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
}

type BookingWithTrain = {
  booking: Booking
  train: Train
}

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; bookings: BookingWithTrain[] }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isMoney(value: unknown): value is Money {
  return (
    isRecord(value) &&
    Number.isSafeInteger(value.amountMinor) &&
    Number(value.amountMinor) >= 0 &&
    value.currency === "BDT"
  )
}

function isBooking(value: unknown): value is Booking {
  if (!isRecord(value)) return false
  const optionalReference =
    value.bookingReference === undefined ||
    value.bookingReference === null ||
    typeof value.bookingReference === "string"
  const optionalTotalPaid =
    value.totalPaid === undefined ||
    value.totalPaid === null ||
    isMoney(value.totalPaid)
  const optionalConfirmedAt =
    value.confirmedAt === undefined ||
    value.confirmedAt === null ||
    (typeof value.confirmedAt === "string" &&
      Number.isFinite(Date.parse(value.confirmedAt)))

  return (
    typeof value.id === "string" &&
    typeof value.trainId === "string" &&
    value.status === "CONFIRMED" &&
    Number.isInteger(value.quantity) &&
    Number(value.quantity) > 0 &&
    Array.isArray(value.tickets) &&
    value.tickets.length === value.quantity &&
    value.tickets.every(
      (ticket) =>
        isRecord(ticket) &&
        typeof ticket.passengerName === "string" &&
        ticket.passengerName.trim().length > 0
    ) &&
    isMoney(value.amountDue) &&
    optionalReference &&
    optionalTotalPaid &&
    optionalConfirmedAt &&
    typeof value.createdAt === "string" &&
    Number.isFinite(Date.parse(value.createdAt))
  )
}

function isTrain(value: unknown): value is Train {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.number === "string" &&
    typeof value.origin === "string" &&
    typeof value.destination === "string" &&
    typeof value.departureTime === "string" &&
    typeof value.arrivalTime === "string"
  )
}

function isBookingPage(value: unknown): value is {
  data: Booking[]
  pagination: { hasNext: boolean; totalPages: number }
} {
  return (
    isRecord(value) &&
    Array.isArray(value.data) &&
    value.data.every(isBooking) &&
    isRecord(value.pagination) &&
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

async function readResponse(response: Response, description: string) {
  try {
    return await response.json()
  } catch {
    throw new Error(`The ${description} service returned an invalid response.`)
  }
}

const moneyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
})

const dateFormatter = new Intl.DateTimeFormat("en-BD", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Dhaka",
})

function formatMoney(money: Money) {
  return moneyFormatter.format(money.amountMinor / 100)
}

function formatDate(value: string) {
  return dateFormatter.format(new Date(value))
}

export default function PassengerBookingList() {
  const [state, setState] = useState<LoadState>({ status: "loading" })

  useEffect(() => {
    const controller = new AbortController()

    async function loadBookings(): Promise<BookingWithTrain[]> {
      const bookings: Booking[] = []
      let page = 1

      while (true) {
        const response = await fetch(
          `/api/v1/bookings?status=CONFIRMED&page=${page}&pageSize=100`,
          {
            cache: "no-store",
            credentials: "same-origin",
            headers: { accept: "application/json" },
            signal: controller.signal,
          }
        )
        const body = await readResponse(response, "booking")

        if (!response.ok) throw new Error(responseError(body))
        if (!isBookingPage(body)) {
          throw new Error("The booking service returned invalid booking data.")
        }

        bookings.push(...body.data)
        if (!body.pagination.hasNext) break

        page += 1
        if (page > body.pagination.totalPages) {
          throw new Error("The booking service returned invalid pagination.")
        }
      }

      const trainIds = [...new Set(bookings.map((booking) => booking.trainId))]
      const trains = new Map<string, Train>()
      await Promise.all(
        trainIds.map(async (trainId) => {
          const response = await fetch(
            `/api/v1/trains/${encodeURIComponent(trainId)}`,
            {
              cache: "no-store",
              headers: { accept: "application/json" },
              signal: controller.signal,
            }
          )
          const body = await readResponse(response, "train")

          if (!response.ok) throw new Error(responseError(body))
          if (!isTrain(body) || body.id !== trainId) {
            throw new Error("The train service returned invalid train details.")
          }
          trains.set(trainId, body)
        })
      )

      return bookings.map((booking) => {
        const train = trains.get(booking.trainId)
        if (!train) throw new Error("Could not match a booking to its train.")
        return { booking, train }
      })
    }

    void loadBookings()
      .then((bookings) => {
        if (!controller.signal.aborted) {
          setState({ status: "ready", bookings })
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        const message =
          error instanceof Error
            ? error.message
            : "Could not load your bookings."
        console.error("Could not load passenger bookings.", error)
        setState({ status: "error", message })
      })

    return () => controller.abort()
  }, [])

  if (state.status === "loading") {
    return (
      <p role="status" className="mt-6 text-sm text-[#667389]">
        Loading your confirmed bookings...
      </p>
    )
  }

  if (state.status === "error") {
    return (
      <p role="alert" className="mt-6 text-sm text-red-700">
        Could not load bookings: {state.message}
      </p>
    )
  }

  if (state.bookings.length === 0) {
    return (
      <div className="mt-6 border border-[#e0e4ea] bg-white p-6 sm:p-8">
        <h2 className="font-heading text-lg font-semibold text-[#1b2a43]">
          No confirmed bookings yet
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#667389]">
          Your confirmed train bookings will appear here.
        </p>
      </div>
    )
  }

  return (
    <ul className="mt-6 space-y-4">
      {state.bookings.map(({ booking, train }) => (
        <li key={booking.id}>
          <article className="border border-[#e0e4ea] bg-white p-5 sm:p-6">
            <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#edf0f3] pb-4">
              <div>
                <p className="text-xs text-[#667389]">Booking reference</p>
                <h2 className="mt-1 break-all font-heading text-lg font-semibold text-[#1b2a43]">
                  {booking.bookingReference || "Not assigned"}
                </h2>
                <p className="mt-1 break-all text-xs text-[#667389]">
                  Booking ID: {booking.id}
                </p>
              </div>
              <span className="bg-[#e8f1ec] px-3 py-1 text-xs font-medium text-[#08704b]">
                Confirmed
              </span>
            </header>

            <dl className="grid gap-x-8 gap-y-5 pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#667389]">Train</dt>
                <dd className="mt-1 font-medium text-[#1b2a43]">
                  {train.name} · {train.number}
                </dd>
                <dd className="mt-1 text-[#43516a]">
                  {train.origin} to {train.destination}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#667389]">Schedule</dt>
                <dd className="mt-1 font-medium text-[#1b2a43]">
                  {train.departureTime} – {train.arrivalTime}
                </dd>
                <dd className="mt-1 text-xs text-[#667389]">
                  Bangladesh time
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#667389]">Passengers</dt>
                <dd className="mt-1 text-[#1b2a43]">
                  {booking.tickets
                    .map((ticket) => ticket.passengerName)
                    .join(", ")}
                </dd>
                <dd className="mt-1 text-xs text-[#667389]">
                  {booking.quantity}{" "}
                  {booking.quantity === 1 ? "ticket" : "tickets"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#667389]">Total paid</dt>
                <dd className="mt-1 font-medium text-[#1b2a43]">
                  {booking.totalPaid
                    ? formatMoney(booking.totalPaid)
                    : "Not recorded"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#667389]">Confirmed</dt>
                <dd className="mt-1 text-[#1b2a43]">
                  {booking.confirmedAt
                    ? formatDate(booking.confirmedAt)
                    : "Confirmed"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#667389]">Booked on</dt>
                <dd className="mt-1 text-[#1b2a43]">
                  {formatDate(booking.createdAt)}
                </dd>
              </div>
            </dl>
          </article>
        </li>
      ))}
    </ul>
  )
}
