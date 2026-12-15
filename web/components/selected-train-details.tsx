"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowLeft, ArrowRight, TrainFront } from "lucide-react"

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

type RequestState =
  | { status: "loading" }
  | { status: "success"; train: Train }
  | { status: "error"; message: string }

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

function getErrorMessage(value: unknown) {
  if (
    isRecord(value) &&
    isRecord(value.error) &&
    typeof value.error.message === "string"
  ) {
    return value.error.message
  }
  return "Could not load this train. Try again."
}

const fareFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
})

export default function SelectedTrainDetails({
  trainId,
  returnHref,
}: {
  trainId: string
  returnHref: string
}) {
  const [requestNumber, setRequestNumber] = useState(0)
  const [request, setRequest] = useState<RequestState>({ status: "loading" })
  const [bookingPending, setBookingPending] = useState(false)
  const [bookingError, setBookingError] = useState("")
  const router = useRouter()

  const bookingParams = new URLSearchParams(
    new URL(returnHref, "https://railbondhu.invalid").search
  )
  bookingParams.set("trainId", trainId)
  const bookingHref = `/booking?${bookingParams.toString()}`

  async function handleBooking() {
    setBookingError("")
    setBookingPending(true)

    try {
      const user = await getCurrentUser()

      if (!user) {
        router.push(`/signin?returnTo=${encodeURIComponent(bookingHref)}`)
        return
      }
      if (user.role !== "PASSENGER") {
        setBookingError("Booking is available to Passenger accounts.")
        return
      }

      router.push(bookingHref)
    } catch (error) {
      setBookingError(
        error instanceof Error
          ? error.message
          : "Could not check your account. Try again."
      )
    } finally {
      setBookingPending(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()

    async function loadTrain() {
      setRequest({ status: "loading" })

      try {
        const response = await fetch(
          `/api/v1/trains/${encodeURIComponent(trainId)}`,
          {
            cache: "no-store",
            headers: { accept: "application/json" },
            signal: controller.signal,
          }
        )
        const body: unknown = await response.json()

        if (!response.ok) {
          throw new Error(getErrorMessage(body))
        }
        if (!isTrain(body)) {
          throw new Error("The train service returned invalid train details.")
        }

        setRequest({ status: "success", train: body })
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }

        setRequest({
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not load this train. Try again.",
        })
      }
    }

    void loadTrain()
    return () => controller.abort()
  }, [trainId, requestNumber])

  return (
    <div>
      <Link
        href={returnHref}
        className="mb-6 inline-flex items-center gap-2 rounded-sm text-sm font-medium text-[#315d4a] outline-none hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b]"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to search results
      </Link>

      {request.status === "loading" ? (
        <p
          role="status"
          className="border border-[#e0e5e2] bg-white p-6 text-sm text-[#66716a]"
        >
          Loading selected train...
        </p>
      ) : request.status === "error" ? (
        <div
          role="alert"
          className="border border-red-200 bg-red-50 p-6 text-sm text-red-800"
        >
          <p>{request.message}</p>
          <button
            type="button"
            onClick={() => setRequestNumber((number) => number + 1)}
            className="mt-3 font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : (
        <article className="border border-[#dce5df] bg-white">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e7ece8] px-5 py-5 sm:px-8">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center bg-[#e8f1ec] text-[#08704b]">
                <TrainFront aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-sm font-medium text-[#08704b]">
                  Selected train
                </p>
                <h1 className="mt-1 font-heading text-2xl font-semibold tracking-[-0.03em] text-[#18231e] sm:text-3xl">
                  {request.train.name}
                </h1>
                <p className="mt-1 text-sm text-[#66716a]">
                  Train {request.train.number}
                </p>
              </div>
            </div>
            <p className="border border-[#dce5df] px-3 py-1.5 text-xs font-medium text-[#526078]">
              Schedule times: Bangladesh time
            </p>
          </header>

          <div className="grid gap-8 px-5 py-7 sm:px-8 sm:py-9 md:grid-cols-[1.4fr_1fr]">
            <section aria-label="Train route">
              <p className="text-xs font-medium text-[#66716a]">
                Route and schedule
              </p>
              <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <div>
                  <p className="font-heading text-xl font-semibold text-[#18231e]">
                    {request.train.origin}
                  </p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-[#315d4a]">
                    {request.train.departureTime}
                  </p>
                  <p className="mt-1 text-xs text-[#778397]">Departure</p>
                </div>
                <span
                  aria-hidden="true"
                  className="h-px w-12 bg-[#b7c8bd] sm:w-20"
                />
                <div className="text-right">
                  <p className="font-heading text-xl font-semibold text-[#18231e]">
                    {request.train.destination}
                  </p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-[#315d4a]">
                    {request.train.arrivalTime}
                  </p>
                  <p className="mt-1 text-xs text-[#778397]">Arrival</p>
                </div>
              </div>
            </section>

            <section
              aria-label="Fare and availability"
              className="border-t border-[#e7ece8] pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-8"
            >
              <p className="text-xs font-medium text-[#66716a]">
                Fare per passenger
              </p>
              <p className="mt-2 text-3xl font-semibold tabular-nums text-[#18231e]">
                {fareFormatter.format(request.train.fare.amountMinor / 100)}
              </p>
              <div className="mt-6 border-t border-[#e7ece8] pt-4">
                <p className="text-sm text-[#66716a]">Remaining seats</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#315d4a]">
                  {request.train.remainingSeats}
                </p>
                <p className="mt-2 text-xs leading-5 text-[#778397]">
                  Seat availability is advisory and is checked again when
                  payment succeeds.
                </p>
              </div>
            </section>
          </div>

          <footer className="flex flex-col gap-4 border-t border-[#e7ece8] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div className="min-h-5">
              {bookingError ? (
                <p role="alert" className="text-sm text-red-700">
                  {bookingError}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleBooking}
              disabled={bookingPending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-[#08704b] px-5 text-sm font-semibold text-white outline-none hover:bg-[#075c3f] focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
            >
              {bookingPending ? "Checking account..." : "Book this train"}
              {!bookingPending ? (
                <ArrowRight aria-hidden="true" className="size-4" />
              ) : null}
            </button>
          </footer>
        </article>
      )}
    </div>
  )
}
