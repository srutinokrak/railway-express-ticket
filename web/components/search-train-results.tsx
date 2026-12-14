"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, RefreshCw, TrainFront } from "lucide-react"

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
  | { status: "success"; trains: Train[] }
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

function parseTrains(value: unknown): Train[] {
  if (!isRecord(value) || !Array.isArray(value.data)) {
    throw new Error("The train service returned an unexpected response.")
  }

  if (!value.data.every(isTrain)) {
    throw new Error("The train service returned invalid train details.")
  }

  return value.data
}

function errorMessage(value: unknown) {
  if (
    isRecord(value) &&
    isRecord(value.error) &&
    typeof value.error.message === "string"
  ) {
    return value.error.message
  }
  return "Could not load trains. Try again."
}

const fareFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
})

export default function SearchTrainResults({
  origin,
  destination,
  journeyDate,
  passengers,
}: {
  origin: string
  destination: string
  journeyDate?: string
  passengers?: string
}) {
  const [requestNumber, setRequestNumber] = useState(0)
  const [request, setRequest] = useState<RequestState>({ status: "loading" })

  useEffect(() => {
    const controller = new AbortController()

    async function loadTrains() {
      setRequest({ status: "loading" })

      try {
        const query = new URLSearchParams()
        if (origin) query.set("origin", origin)
        if (destination) query.set("destination", destination)
        const queryString = query.toString()
        const response = await fetch(
          `/api/v1/trains${queryString ? `?${queryString}` : ""}`,
          {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            headers: { accept: "application/json" },
            signal: controller.signal,
          }
        )
        const body: unknown = await response.json()

        if (!response.ok) {
          throw new Error(errorMessage(body))
        }

        setRequest({ status: "success", trains: parseTrains(body) })
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }

        setRequest({
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not load trains. Try again.",
        })
      }
    }

    void loadTrains()
    return () => controller.abort()
  }, [requestNumber, origin, destination])

  const routeDescription =
    origin && destination
      ? `from ${origin} to ${destination}`
      : origin
        ? `from ${origin} to any station`
        : destination
          ? `from any station to ${destination}`
          : "across all routes"

  function detailHref(trainId: string) {
    const params = new URLSearchParams()
    if (origin) params.set("from", origin)
    if (destination) params.set("to", destination)
    if (journeyDate) params.set("journeyDate", journeyDate)
    if (passengers) params.set("passengers", passengers)
    const queryString = params.toString()
    return `/search/${encodeURIComponent(trainId)}${queryString ? `?${queryString}` : ""}`
  }

  return (
    <section
      aria-labelledby="available-trains-heading"
      aria-live="polite"
      className="mt-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="available-trains-heading"
            className="font-heading text-xl font-semibold text-[#18231e]"
          >
            Available trains
          </h2>
          <p className="mt-1 text-sm text-[#66716a]">
            {request.status === "loading"
              ? "Loading trains..."
              : request.status === "success"
                ? `${request.trains.length} trains ${routeDescription}`
                : "Train count unavailable"}
          </p>
        </div>
        {request.status === "error" ? (
          <button
            type="button"
            onClick={() => setRequestNumber((number) => number + 1)}
            className="inline-flex h-9 items-center gap-2 rounded-sm border border-[#d6ddd9] px-3 text-sm font-medium text-[#315d4a] outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-[#08704b]"
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            Retry
          </button>
        ) : null}
      </div>

      {request.status === "loading" ? (
        <p role="status" className="mt-4 border border-[#e0e5e2] bg-white p-5 text-sm text-[#66716a]">
          Loading train data...
        </p>
      ) : request.status === "error" ? (
        <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          {request.message}
        </p>
      ) : request.trains.length === 0 ? (
        <div className="mt-4 border border-[#e0e5e2] bg-white px-5 py-10 text-center">
          <TrainFront
            aria-hidden="true"
            className="mx-auto size-8 text-[#8b98aa]"
          />
          <p className="mt-3 font-medium text-[#33445f]">No trains available</p>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto border border-[#e0e5e2] bg-white">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <caption className="sr-only">Available trains</caption>
            <thead>
              <tr className="bg-[#f8faf8] text-sm text-[#526078]">
                <th scope="col" className="px-5 py-3 font-medium">
                  Train
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Route
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Departure
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Arrival
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Fare
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Seats left
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Select
                </th>
              </tr>
            </thead>
            <tbody>
              {request.trains.map((train) => (
                <tr
                  key={train.id}
                  className="border-t border-[#e7eae8] text-sm text-[#33445f]"
                >
                  <th scope="row" className="px-5 py-4">
                    <span className="block font-medium text-[#18231e]">
                      {train.name}
                    </span>
                    <span className="mt-1 block text-xs text-[#778397]">
                      {train.number}
                    </span>
                  </th>
                  <td className="px-5 py-4">
                    {train.origin} <span aria-hidden="true">to</span>{" "}
                    {train.destination}
                  </td>
                  <td className="px-5 py-4 tabular-nums">
                    {train.departureTime}
                  </td>
                  <td className="px-5 py-4 tabular-nums">
                    {train.arrivalTime}
                  </td>
                  <td className="px-5 py-4 tabular-nums">
                    {fareFormatter.format(train.fare.amountMinor / 100)}
                  </td>
                  <td className="px-5 py-4 tabular-nums">
                    {train.remainingSeats}
                  </td>
                  <td className="px-5 py-4">
                    <Link
                      href={detailHref(train.id)}
                      className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-sm bg-[#08704b] px-3 text-xs font-semibold text-white outline-none hover:bg-[#075c3f] focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-2"
                    >
                      Select train
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
