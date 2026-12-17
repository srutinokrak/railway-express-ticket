"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, TrainFront } from "lucide-react"

import { getCurrentUser } from "@/lib/auth-request"

type Train = {
  id: string
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fare: {
    amountMinor: number
    currency: "BDT"
  }
  remainingSeats: number
}

type PageState =
  | { status: "checking-access" }
  | { status: "loading-train" }
  | { status: "forbidden" }
  | { status: "error"; message: string }
  | { status: "ready"; train: Train }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isTrain(value: unknown): value is Train {
  if (!isRecord(value) || !isRecord(value.fare)) {
    return false
  }

  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.number === "string" &&
    typeof value.origin === "string" &&
    typeof value.destination === "string" &&
    typeof value.departureTime === "string" &&
    typeof value.arrivalTime === "string" &&
    typeof value.fare.amountMinor === "number" &&
    value.fare.currency === "BDT" &&
    typeof value.remainingSeats === "number"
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
  return "The request could not be completed. Try again."
}

function isBookingSubmission(value: unknown): value is {
  booking: {
    id: string
    status: "PENDING_PAYMENT"
    amountDue: { amountMinor: number; currency: "BDT" }
  }
} {
  if (!isRecord(value) || !isRecord(value.booking)) {
    return false
  }

  const { id, status, amountDue } = value.booking
  return (
    typeof id === "string" &&
    /^[a-f\d]{24}$/i.test(id) &&
    status === "PENDING_PAYMENT" &&
    isRecord(amountDue) &&
    typeof amountDue.amountMinor === "number" &&
    amountDue.currency === "BDT"
  )
}

const fareFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
})

const bookingInputClass =
  "h-11 w-full rounded-sm border border-[#d6ddd9] bg-white px-3 text-sm text-[#18231e] outline-none focus:border-[#08704b] focus:ring-2 focus:ring-[#08704b]/15"

export default function BookingForm({
  trainId,
  initialQuantity,
  bookingHref,
  returnHref,
}: {
  trainId: string | undefined
  initialQuantity: number
  bookingHref: string
  returnHref: string
}) {
  const router = useRouter()
  const [retry, setRetry] = useState(0)
  const [page, setPage] = useState<PageState>(() =>
    trainId
      ? { status: "checking-access" }
      : {
          status: "error",
          message: "No train is selected. Return to search and choose a train.",
        }
  )
  const [quantity, setQuantity] = useState(initialQuantity)
  const [passengerNames, setPassengerNames] = useState<string[]>(() =>
    Array.from({ length: initialQuantity }, () => "")
  )
  const [formError, setFormError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const idempotencyKey = useRef<string | null>(null)

  useEffect(() => {
    if (!trainId) {
      return
    }
    const selectedTrainId = trainId

    const controller = new AbortController()

    async function loadBookingContext() {
      try {
        const user = await getCurrentUser()
        if (controller.signal.aborted) return

        if (!user) {
          router.replace(`/signin?returnTo=${encodeURIComponent(bookingHref)}`)
          return
        }
        if (user.role !== "PASSENGER") {
          setPage({ status: "forbidden" })
          return
        }

        const signedInName = user.name.trim()
        if (signedInName) {
          setPassengerNames((names) =>
            names.map((name, index) =>
              index === 0 && !name ? signedInName : name
            )
          )
        }

        setPage({ status: "loading-train" })
        const response = await fetch(
          `/api/v1/trains/${encodeURIComponent(selectedTrainId)}`,
          {
            cache: "no-store",
            headers: { accept: "application/json" },
            signal: controller.signal,
          }
        )
        const body: unknown = await response.json()

        if (!response.ok) {
          throw new Error(responseError(body))
        }
        if (!isTrain(body)) {
          throw new Error("The train service returned invalid train details.")
        }
        setPage({ status: "ready", train: body })
      } catch (error) {
        if (controller.signal.aborted) return

        setPage({
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not load the selected train. Try again.",
        })
      }
    }

    void loadBookingContext()
    return () => controller.abort()
  }, [bookingHref, retry, router, trainId])

  function changeQuantity(value: string) {
    const nextQuantity = value === "" ? 0 : Number(value)
    idempotencyKey.current = null
    setQuantity(nextQuantity)
    setPassengerNames(
      Number.isInteger(nextQuantity) && nextQuantity > 0 && nextQuantity <= 100
        ? (names) =>
            Array.from(
              { length: nextQuantity },
              (_, index) => names[index] ?? ""
            )
        : []
    )
    setFormError("")
  }

  function changePassengerName(index: number, value: string) {
    idempotencyKey.current = null
    setPassengerNames((names) =>
      names.map((name, currentIndex) => (currentIndex === index ? value : name))
    )
    setFormError("")
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")

    if (
      page.status !== "ready" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > page.train.remainingSeats
    ) {
      setFormError(
        page.status === "ready" && page.train.remainingSeats === 0
          ? "No remaining seats are currently displayed for this train."
          : `Choose a ticket quantity between 1 and ${page.status === "ready" ? page.train.remainingSeats : 0}.`
      )
      return
    }

    if (
      passengerNames.length !== quantity ||
      passengerNames.some((name) => name.trim().length === 0)
    ) {
      setFormError("Enter one passenger name for each ticket.")
      return
    }

    if (!trainId) {
      setFormError("No train is selected. Return to search and choose a train.")
      return
    }

    setSubmitting(true)
    try {
      const requestKey = idempotencyKey.current ?? window.crypto.randomUUID()
      idempotencyKey.current = requestKey

      const response = await fetch("/api/v1/bookings", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          "Idempotency-Key": requestKey,
        },
        body: JSON.stringify({
          trainId,
          quantity,
          passengerNames,
        }),
      })

      let body: unknown
      try {
        body = await response.json()
      } catch {
        throw new Error("The booking service returned an invalid response.")
      }

      if (!response.ok) {
        throw new Error(responseError(body))
      }
      if (!isBookingSubmission(body)) {
        throw new Error("The booking service returned invalid booking details.")
      }

      router.push(`/payment/${body.booking.id}`)
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Could not create the booking. Try again."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <Link
        href={returnHref}
        className="mb-6 inline-flex items-center gap-2 rounded-sm text-sm font-medium text-[#315d4a] outline-none hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b]"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to search results
      </Link>

      {page.status === "checking-access" || page.status === "loading-train" ? (
        <p
          role="status"
          className="border border-[#e0e5e2] bg-white p-6 text-sm text-[#66716a]"
        >
          {page.status === "checking-access"
            ? "Checking your account..."
            : "Loading train details..."}
        </p>
      ) : page.status === "forbidden" ? (
        <div
          role="alert"
          className="border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900"
        >
          Booking is available to Passenger accounts.
        </div>
      ) : page.status === "error" ? (
        <div
          role="alert"
          className="border border-red-200 bg-red-50 p-6 text-sm text-red-800"
        >
          <p>{page.message}</p>
          {trainId ? (
            <button
              type="button"
              onClick={() => {
                setPage({ status: "checking-access" })
                setRetry((value) => value + 1)
              }}
              className="mt-3 font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <header className="mb-6">
            <h1 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-[#18231e] sm:text-4xl">
              Passenger details
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#66716a]">
              Add one name for every ticket on the selected train.
            </p>
          </header>

          <section
            aria-label="Selected train"
            className="mb-6 border border-[#dce5df] bg-white"
          >
            <div className="flex items-start gap-3 border-b border-[#e7ece8] px-5 py-4 sm:px-7">
              <span className="flex size-9 shrink-0 items-center justify-center bg-[#e8f1ec] text-[#08704b]">
                <TrainFront aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="font-heading text-lg font-semibold text-[#18231e]">
                  {page.train.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#66716a]">
                  Train {page.train.number}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-5 px-5 py-4 text-sm sm:grid-cols-4 sm:px-7">
              <div>
                <p className="text-xs text-[#778397]">Route</p>
                <p className="mt-1 font-medium text-[#18231e]">
                  {page.train.origin} to {page.train.destination}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#778397]">Schedule</p>
                <p className="mt-1 font-medium tabular-nums text-[#18231e]">
                  {page.train.departureTime} – {page.train.arrivalTime}
                </p>
                <p className="mt-1 text-[11px] text-[#778397]">
                  Bangladesh time
                </p>
              </div>
              <div>
                <p className="text-xs text-[#778397]">Fare per passenger</p>
                <p className="mt-1 font-medium text-[#18231e]">
                  {fareFormatter.format(page.train.fare.amountMinor / 100)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#778397]">Remaining seats</p>
                <p className="mt-1 font-medium tabular-nums text-[#18231e]">
                  {page.train.remainingSeats}
                </p>
                <p className="mt-1 text-[11px] text-[#778397]">Advisory</p>
              </div>
            </div>
          </section>

          <form
            noValidate
            onSubmit={handleSubmit}
            aria-busy={submitting}
            className="border border-[#dce5df] bg-white px-5 py-6 sm:px-7 sm:py-8"
          >
            <div className="max-w-[360px]">
              <label
                htmlFor="ticket-quantity"
                className="mb-2 block text-sm font-medium text-[#27342d]"
              >
                Number of tickets
              </label>
              <input
                id="ticket-quantity"
                name="quantity"
                type="number"
                inputMode="numeric"
                min={1}
                max={page.train.remainingSeats}
                step={1}
                value={quantity || ""}
                onChange={(event) => changeQuantity(event.target.value)}
                disabled={page.train.remainingSeats === 0}
                required
                aria-describedby="seat-availability"
                className={bookingInputClass}
              />
              <p
                id="seat-availability"
                className="mt-2 text-xs leading-5 text-[#778397]"
              >
                {page.train.remainingSeats > 0
                  ? `Choose from 1 to ${page.train.remainingSeats} tickets. Remaining seats are advisory and are not reserved.`
                  : "No remaining seats are currently displayed for this train."}
              </p>
            </div>

            {quantity > 0 &&
            quantity <= 100 &&
            page.train.remainingSeats > 0 ? (
              <fieldset className="mt-7 border-t border-[#e7ece8] pt-6">
                <legend className="mb-4 text-sm font-semibold text-[#18231e]">
                  Passenger names
                </legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  {passengerNames.map((name, index) => (
                    <div key={index}>
                      <label
                        htmlFor={`passenger-name-${index + 1}`}
                        className="mb-2 block text-sm font-medium text-[#27342d]"
                      >
                        Passenger {index + 1}
                      </label>
                      <input
                        id={`passenger-name-${index + 1}`}
                        name={`passengerNames[${index}]`}
                        type="text"
                        autoComplete="off"
                        value={name}
                        onChange={(event) =>
                          changePassengerName(index, event.target.value)
                        }
                        required
                        className={bookingInputClass}
                      />
                    </div>
                  ))}
                </div>
              </fieldset>
            ) : null}

            {formError ? (
              <p
                role="alert"
                className="mt-6 border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
              >
                {formError}
              </p>
            ) : null}
            <div className="mt-7 border-t border-[#e7ece8] pt-5">
              <button
                type="submit"
                disabled={page.train.remainingSeats === 0 || submitting}
                className="inline-flex h-11 items-center justify-center rounded-sm bg-[#08704b] px-5 text-sm font-semibold text-white outline-none hover:bg-[#075c3f] focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Saving booking..." : "Create booking"}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  )
}
