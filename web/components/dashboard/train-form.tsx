"use client"

import { useState, type FormEvent } from "react"
import { TrainFront } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const inputClassName =
  "h-11 rounded-sm border-[#cfd5df] bg-white text-[#24334b] focus-visible:border-[#4b78aa] focus-visible:ring-[#4b78aa]/30"

export default function TrainForm() {
  const [notice, setNotice] = useState("")

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice("All required details are filled. No train has been saved.")
  }

  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-sm font-medium text-[#526b8f]">Operations</p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.03em] text-[#1b2a43] sm:text-4xl">
        Add a train
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#667389]">
        Enter the train, route, schedule, and fare details.
      </p>

      <form
        onSubmit={handleSubmit}
        onChange={() => setNotice("")}
        className="mt-8 border border-[#e0e4ea] bg-white"
      >
        <section
          aria-labelledby="train-details-heading"
          className="p-5 sm:p-7"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center bg-[#edf4fc] text-[#294f7d]">
              <TrainFront aria-hidden="true" className="size-5" />
            </span>
            <div>
              <h2
                id="train-details-heading"
                className="font-heading text-lg font-semibold text-[#1b2a43]"
              >
                Train and route
              </h2>
              <p className="mt-1 text-sm text-[#667389]">
                Use the train name or number passengers will recognize.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="train-name" className="mb-2 text-[#33445f]">
                Train name or number
              </Label>
              <Input
                id="train-name"
                name="trainName"
                autoComplete="off"
                placeholder="e.g. Subarna Express 701"
                required
                className={inputClassName}
              />
            </div>
            <div>
              <Label htmlFor="origin" className="mb-2 text-[#33445f]">
                Origin
              </Label>
              <Input
                id="origin"
                name="origin"
                autoComplete="off"
                placeholder="Departure station"
                required
                className={inputClassName}
              />
            </div>
            <div>
              <Label htmlFor="destination" className="mb-2 text-[#33445f]">
                Destination
              </Label>
              <Input
                id="destination"
                name="destination"
                autoComplete="off"
                placeholder="Arrival station"
                required
                className={inputClassName}
              />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="schedule-heading"
          className="border-t border-[#e0e4ea] p-5 sm:p-7"
        >
          <h2
            id="schedule-heading"
            className="font-heading text-lg font-semibold text-[#1b2a43]"
          >
            Schedule and fare
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="departure-time" className="mb-2 text-[#33445f]">
                Departure time
              </Label>
              <Input
                id="departure-time"
                name="departureTime"
                type="time"
                required
                className={inputClassName}
              />
            </div>
            <div>
              <Label htmlFor="arrival-time" className="mb-2 text-[#33445f]">
                Arrival time
              </Label>
              <Input
                id="arrival-time"
                name="arrivalTime"
                type="time"
                required
                className={inputClassName}
              />
            </div>
            <div>
              <Label htmlFor="fare" className="mb-2 text-[#33445f]">
                Fare (BDT)
              </Label>
              <Input
                id="fare"
                name="fare"
                type="number"
                step="any"
                inputMode="decimal"
                placeholder="0.00"
                required
                className={inputClassName}
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4 border-t border-[#e0e4ea] bg-[#f8f9fb] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-sm text-[#526078]">
            Capacity is fixed at 100 tickets per train.
          </p>
          <Button
            type="submit"
            className="h-10 rounded-sm bg-[#17243c] px-5 text-white hover:bg-[#263753]"
          >
            Check required fields
          </Button>
        </div>
      </form>

      {notice ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-4 border border-[#d4dfa4] bg-[#f7f9ed] px-4 py-3 text-sm text-[#435322]"
        >
          {notice} Database saving is not connected yet.
        </p>
      ) : null}
    </div>
  )
}
