"use client"

import { useState, type FormEvent } from "react"
import { TrainFront } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const inputClassName =
  "h-11 rounded-sm border-[#cfd5df] bg-white text-[#24334b] focus-visible:border-[#4b78aa] focus-visible:ring-[#4b78aa]/30"

export default function TrainForm() {
  const [feedback, setFeedback] = useState<{
    type: "error" | "success"
    message: string
  } | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback(null)

    const form = event.currentTarget
    const values = new FormData(form)
    const amountMinor = toMinorUnits(values.get("fare"))

    if (amountMinor === null) {
      setFeedback({
        type: "error",
        message: "Enter a fare with no more than two decimal places.",
      })
      return
    }

    const train = {
      name: String(values.get("name") ?? ""),
      number: String(values.get("number") ?? ""),
      origin: String(values.get("origin") ?? ""),
      destination: String(values.get("destination") ?? ""),
      departureTime: String(values.get("departureTime") ?? ""),
      arrivalTime: String(values.get("arrivalTime") ?? ""),
      fare: { amountMinor, currency: "BDT" },
    }

    setSaving(true)

    try {
      const response = await fetch("/api/v1/trains", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify(train),
      })
      const body: unknown = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          apiErrorMessage(body) ?? "Could not save this train."
        )
      }

      if (!isRecord(body) || typeof body.id !== "string") {
        throw new Error("The server returned an invalid train.")
      }

      setFeedback({
        type: "success",
        message: "Train saved.",
      })
      form.reset()
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Could not save this train.",
      })
    } finally {
      setSaving(false)
    }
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
        onChange={() => setFeedback(null)}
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
            <div>
              <Label htmlFor="train-name" className="mb-2 text-[#33445f]">
                Train name
              </Label>
              <Input
                id="train-name"
                name="name"
                autoComplete="off"
                placeholder="e.g. Subarna Express"
                required
                className={inputClassName}
              />
            </div>
            <div>
              <Label htmlFor="train-number" className="mb-2 text-[#33445f]">
                Train number
              </Label>
              <Input
                id="train-number"
                name="number"
                autoComplete="off"
                placeholder="e.g. 701"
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
                min="0"
                step="0.01"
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
            disabled={saving}
            className="h-10 rounded-sm bg-[#17243c] px-5 text-white hover:bg-[#263753]"
          >
            {saving ? "Saving..." : "Save train"}
          </Button>
        </div>
      </form>

      {feedback ? (
        <p
          role={feedback.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`mt-4 border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-[#d4dfa4] bg-[#f7f9ed] text-[#435322]"
          }`}
        >
          {feedback.message}
        </p>
      ) : null}
    </div>
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function apiErrorMessage(body: unknown) {
  if (!isRecord(body) || !isRecord(body.error)) {
    return null
  }

  return typeof body.error.message === "string" ? body.error.message : null
}

function toMinorUnits(value: FormDataEntryValue | null) {
  if (typeof value !== "string") {
    return null
  }

  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim())
  if (!match) {
    return null
  }

  const amountMinor = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"))
  return Number.isSafeInteger(amountMinor) ? amountMinor : null
}
