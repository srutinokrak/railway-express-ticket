"use client"

import { useRef, useState } from "react"
import { ArrowLeftRight, CalendarDays, ChevronDown } from "lucide-react"

const STATIONS = [
  { name: "Dhaka", detail: "Kamalapur" },
  { name: "Chattogram", detail: "Chattogram" },
  { name: "Cumilla", detail: "Cumilla" },
  { name: "Feni", detail: "Feni" },
  { name: "Sylhet", detail: "সিলেট" },
  { name: "Rajshahi", detail: "Rajshahi" },
]

const selectClass =
  "h-7 w-full min-w-0 appearance-none bg-transparent pr-6 text-[15px] font-semibold text-[#18231e] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#08704b]"

function StationField({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const station = STATIONS.find((item) => item.name === value)

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[11px] text-[#727b76]">
        {label}
      </label>
      <div className="relative mt-0.5">
        <select
          id={id}
          name={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={selectClass}
        >
          <option value="">Any station</option>
          {STATIONS.map((item) => (
            <option key={item.name} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-1 size-3.5 -translate-y-1/2 text-[#727b76]"
        />
      </div>
      <span className="block text-[10px] leading-4 text-[#7b847f]">
        {station?.detail ?? "Any station"}
      </span>
    </div>
  )
}

export default function TrainSearchBox({
  searchHref,
  className = "",
  initialSearch = {},
}: {
  searchHref?: string
  className?: string
  initialSearch?: {
    from?: string
    to?: string
    journeyDate?: string
    passengers?: string
  }
}) {
  const [from, setFrom] = useState(
    initialSearch.from === ""
      ? ""
      : (STATIONS.find((station) => station.name === initialSearch.from)?.name ??
          "Dhaka")
  )
  const [to, setTo] = useState(
    initialSearch.to === ""
      ? ""
      : (STATIONS.find((station) => station.name === initialSearch.to)?.name ??
          "Sylhet")
  )
  const journeyDateRef = useRef<HTMLInputElement>(null)
  const passengers = ["1", "2", "3", "4"].includes(
    initialSearch.passengers ?? ""
  )
    ? initialSearch.passengers
    : "1"

  function swapStations() {
    setFrom(to)
    setTo(from)
  }

  function openDatePicker() {
    const input = journeyDateRef.current
    if (!input) return

    if (typeof input.showPicker === "function") {
      input.showPicker()
    } else {
      input.focus()
    }
  }

  return (
    <form
      aria-label="Search train tickets"
      action={searchHref}
      method="get"
      className={`w-full max-w-[1200px] rounded-[10px] bg-white px-4 pt-3 pb-4 text-left shadow-[0_12px_42px_rgba(0,0,0,0.2)] sm:px-6 sm:pt-4 sm:pb-5 ${className}`}
    >
      <div className="mb-3 flex items-center justify-between border-b border-[#edf0ee] pb-2.5">
        <div className="flex items-center gap-5 text-xs">
          <span className="relative pb-2 font-semibold text-[#18231e] after:absolute after:right-0 after:bottom-[-11px] after:left-0 after:h-0.5 after:bg-[#08704b]">
            Book a seat
          </span>
          <button
            type="button"
            disabled
            className="pb-2 text-[#78817c] disabled:cursor-not-allowed"
          >
            Find my booking
          </button>
        </div>
        <span className="hidden text-[10px] text-[#7b847f] sm:block">
          One-way / up to 4 passengers per booking
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_1.1fr_1fr_auto] lg:items-center lg:gap-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 lg:contents">
          <StationField
            id="from"
            label="From"
            value={from}
            onChange={setFrom}
          />
          <button
            type="button"
            onClick={swapStations}
            aria-label="Swap origin and destination"
            className="mt-3 flex size-8 items-center justify-center rounded-full border border-[#e0e5e2] text-[#5d6761] outline-none transition-colors hover:border-[#08704b] hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b] lg:mt-0"
          >
            <ArrowLeftRight aria-hidden="true" className="size-3.5" />
          </button>
          <StationField id="to" label="To" value={to} onChange={setTo} />
        </div>

        <div className="min-w-0 border-t border-[#edf0ee] pt-2 sm:border-t-0 sm:pt-0 lg:border-l lg:border-t-0 lg:pl-4">
          <label
            htmlFor="journey-date"
            className="block text-[11px] text-[#727b76]"
          >
            Journey date
          </label>
          <div className="relative mt-0.5">
            <input
              ref={journeyDateRef}
              id="journey-date"
              name="journeyDate"
              type="date"
              defaultValue={initialSearch.journeyDate}
              className="h-7 w-full min-w-0 bg-transparent pr-8 text-[13px] font-semibold text-[#18231e] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#08704b]"
            />
            <button
              type="button"
              onClick={openDatePicker}
              aria-label="Open calendar"
              className="absolute top-1/2 right-0 flex size-7 -translate-y-1/2 items-center justify-center rounded-sm text-[#526b8f] outline-none hover:bg-[#edf4fc] focus-visible:ring-2 focus-visible:ring-[#08704b]"
            >
              <CalendarDays aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>

        <div className="min-w-0 border-t border-[#edf0ee] pt-2 sm:border-t-0 sm:pt-0 lg:border-l lg:border-t-0 lg:pl-4">
          <label
            htmlFor="passengers"
            className="block text-[11px] text-[#727b76]"
          >
            Passengers
          </label>
          <div className="relative mt-0.5">
            <select
              id="passengers"
              name="passengers"
              defaultValue={passengers}
              className={selectClass}
            >
              <option value="1">1 passenger</option>
              <option value="2">2 passengers</option>
              <option value="3">3 passengers</option>
              <option value="4">4 passengers</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-1 size-3.5 -translate-y-1/2 text-[#727b76]"
            />
          </div>
          <span className="block text-[10px] leading-4 text-[#7b847f]">
            Up to 4
          </span>
        </div>

        <button
          type="submit"
          className="mt-1 flex h-11 items-center justify-center gap-2 rounded-md bg-[#08704b] px-5 text-[13px] font-semibold text-white outline-none transition-colors hover:bg-[#075c3f] focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-2 sm:col-span-2 lg:col-span-1 lg:mt-0"
        >
          Search trains
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </form>
  )
}
