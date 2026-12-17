"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowLeft, TrainFront } from "lucide-react"

import { getCurrentUser } from "@/lib/auth-request"

type Booking = {
  id: string
  trainId: string
  status: "PENDING_PAYMENT" | "CONFIRMED" | "PAID_UNCONFIRMED"
  quantity: number
  tickets: Array<{ passengerName: string }>
  amountDue: { amountMinor: number; currency: "BDT" }
  createdAt: string
  refundNotice?: { code: "REFUND_48H"; message: string }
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

type CustomerDetails = {
  phone: string
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  postalCode: string
  country: string
}

type PageState =
  | { status: "loading" }
  | { status: "forbidden" }
  | { status: "error"; message: string }
  | { status: "ready"; booking: Booking; train: Train }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isBooking(value: unknown): value is Booking {
  if (!isRecord(value) || !isRecord(value.amountDue)) return false

  const isRefundNoticeValid =
    value.status !== "PAID_UNCONFIRMED" ||
    (isRecord(value.refundNotice) &&
      value.refundNotice.code === "REFUND_48H" &&
      typeof value.refundNotice.message === "string")

  return (
    isRefundNoticeValid &&
    typeof value.id === "string" &&
    typeof value.trainId === "string" &&
    (value.status === "PENDING_PAYMENT" ||
      value.status === "CONFIRMED" ||
      value.status === "PAID_UNCONFIRMED") &&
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
    Number.isSafeInteger(value.amountDue.amountMinor) &&
    Number(value.amountDue.amountMinor) >= 0 &&
    value.amountDue.currency === "BDT" &&
    typeof value.createdAt === "string"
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

function isCheckoutResponse(value: unknown): value is {
  checkout: { provider: "SSLCOMMERZ"; redirectUrl: string }
} {
  if (!isRecord(value) || !isRecord(value.checkout)) return false

  const { provider, redirectUrl } = value.checkout
  if (provider !== "SSLCOMMERZ" || typeof redirectUrl !== "string") {
    return false
  }

  try {
    const url = new URL(redirectUrl)
    return (
      url.protocol === "https:" &&
      (url.hostname === "sslcommerz.com" ||
        url.hostname.endsWith(".sslcommerz.com"))
    )
  } catch {
    return false
  }
}

const moneyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 2,
})

const inputClass =
  "h-11 w-full rounded-sm border border-[#d6ddd9] bg-white px-3 text-sm text-[#18231e] outline-none focus:border-[#08704b] focus:ring-2 focus:ring-[#08704b]/15"

export default function PaymentReview({ bookingId }: { bookingId: string }) {
  const router = useRouter()
  const [page, setPage] = useState<PageState>({ status: "loading" })
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails>({
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
  })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState("")

  useEffect(() => {
    const controller = new AbortController()

    async function loadBooking() {
      try {
        const user = await getCurrentUser()
        if (controller.signal.aborted) return

        if (!user) {
          router.replace(
            `/signin?returnTo=${encodeURIComponent(`/payment/${bookingId}`)}`
          )
          return
        }
        if (user.role !== "PASSENGER") {
          setPage({ status: "forbidden" })
          return
        }
        if (!/^[a-f\d]{24}$/i.test(bookingId)) {
          throw new Error("This booking link is invalid.")
        }

        const bookingResponse = await fetch(
          `/api/v1/bookings/${encodeURIComponent(bookingId)}`,
          {
            cache: "no-store",
            headers: { accept: "application/json" },
            signal: controller.signal,
          }
        )
        let bookingBody: unknown
        try {
          bookingBody = await bookingResponse.json()
        } catch {
          throw new Error("The booking service returned an invalid response.")
        }
        if (!bookingResponse.ok) {
          throw new Error(responseError(bookingBody))
        }
        if (!isBooking(bookingBody) || bookingBody.id !== bookingId) {
          throw new Error(
            "The booking service returned invalid booking details."
          )
        }

        const trainResponse = await fetch(
          `/api/v1/trains/${encodeURIComponent(bookingBody.trainId)}`,
          {
            cache: "no-store",
            headers: { accept: "application/json" },
            signal: controller.signal,
          }
        )
        let trainBody: unknown
        try {
          trainBody = await trainResponse.json()
        } catch {
          throw new Error("The train service returned an invalid response.")
        }
        if (!trainResponse.ok) {
          throw new Error(responseError(trainBody))
        }
        if (!isTrain(trainBody) || trainBody.id !== bookingBody.trainId) {
          throw new Error("The train service returned invalid train details.")
        }

        setPage({ status: "ready", booking: bookingBody, train: trainBody })
      } catch (error) {
        if (controller.signal.aborted) return
        setPage({
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not load this booking. Try again.",
        })
      }
    }

    void loadBooking()
    return () => controller.abort()
  }, [bookingId, router])

  function changeCustomerDetails(field: keyof CustomerDetails, value: string) {
    setCustomerDetails((details) => ({ ...details, [field]: value }))
    setFormError("")
  }

  async function handlePayNow(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError("")

    if (page.status !== "ready" || page.booking.status !== "PENDING_PAYMENT") {
      setFormError("This booking is not awaiting payment.")
      return
    }

    const requiredFields: Array<keyof CustomerDetails> = [
      "phone",
      "addressLine1",
      "city",
      "postalCode",
      "country",
    ]
    if (
      requiredFields.some((field) => customerDetails[field].trim().length === 0)
    ) {
      setFormError("Enter the phone number and billing address details.")
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(
        `/api/v1/bookings/${encodeURIComponent(page.booking.id)}/checkout`,
        {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            accept: "application/json",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            customerDetails: {
              phone: customerDetails.phone,
              addressLine1: customerDetails.addressLine1,
              ...(customerDetails.addressLine2
                ? { addressLine2: customerDetails.addressLine2 }
                : {}),
              city: customerDetails.city,
              ...(customerDetails.state
                ? { state: customerDetails.state }
                : {}),
              postalCode: customerDetails.postalCode,
              country: customerDetails.country,
            },
          }),
        }
      )

      let body: unknown
      try {
        body = await response.json()
      } catch {
        throw new Error("The payment service returned an invalid response.")
      }
      if (!response.ok) {
        throw new Error(responseError(body))
      }
      if (!isCheckoutResponse(body)) {
        throw new Error(
          "The payment service returned an invalid checkout link."
        )
      }

      window.location.assign(body.checkout.redirectUrl)
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Could not start payment. Try again."
      )
      setSubmitting(false)
    }
  }

  return (
    <div>
      <Link
        href="/search"
        className="mb-6 inline-flex items-center gap-2 rounded-sm text-sm font-medium text-[#315d4a] outline-none hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b]"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to search
      </Link>

      {page.status === "loading" ? (
        <p
          role="status"
          className="border border-[#e0e5e2] bg-white p-6 text-sm text-[#66716a]"
        >
          Loading your saved booking...
        </p>
      ) : page.status === "forbidden" ? (
        <div
          role="alert"
          className="border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900"
        >
          Booking payment is available to Passenger accounts.
        </div>
      ) : page.status === "error" ? (
        <div
          role="alert"
          className="border border-red-200 bg-red-50 p-6 text-sm text-red-800"
        >
          {page.message}
        </div>
      ) : (
        <>
          <header className="mb-6">
            <h1 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-[#18231e] sm:text-4xl">
              Review your booking
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#66716a]">
              Check the train and passenger names before continuing to payment.
            </p>
          </header>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.85fr)]">
            <div className="space-y-6">
              <section
                aria-labelledby="review-train-heading"
                className="border border-[#dce5df] bg-white"
              >
                <div className="flex items-start gap-3 border-b border-[#e7ece8] px-5 py-4 sm:px-7">
                  <span className="flex size-9 shrink-0 items-center justify-center bg-[#e8f1ec] text-[#08704b]">
                    <TrainFront aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <h2
                      id="review-train-heading"
                      className="font-heading text-lg font-semibold text-[#18231e]"
                    >
                      {page.train.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#66716a]">
                      Train {page.train.number}
                    </p>
                  </div>
                </div>
                <dl className="grid gap-5 px-5 py-5 text-sm sm:grid-cols-2 sm:px-7">
                  <div>
                    <dt className="text-xs text-[#778397]">Route</dt>
                    <dd className="mt-1 font-medium text-[#18231e]">
                      {page.train.origin} to {page.train.destination}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#778397]">Schedule</dt>
                    <dd className="mt-1 font-medium tabular-nums text-[#18231e]">
                      {page.train.departureTime} – {page.train.arrivalTime}
                    </dd>
                    <dd className="mt-1 text-[11px] text-[#778397]">
                      Bangladesh time
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#778397]">Booking ID</dt>
                    <dd className="mt-1 break-all font-mono text-xs text-[#18231e]">
                      {page.booking.id}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#778397]">Status</dt>
                    <dd className="mt-1 font-medium text-[#8a5a08]">
                      {page.booking.status === "PENDING_PAYMENT"
                        ? "Pending payment"
                        : page.booking.status === "CONFIRMED"
                          ? "Confirmed"
                          : "Payment received"}
                    </dd>
                  </div>
                </dl>
              </section>

              <section
                aria-labelledby="review-passengers-heading"
                className="border border-[#dce5df] bg-white px-5 py-5 sm:px-7"
              >
                <div className="flex items-baseline justify-between gap-4 border-b border-[#e7ece8] pb-4">
                  <h2
                    id="review-passengers-heading"
                    className="font-heading text-lg font-semibold text-[#18231e]"
                  >
                    Passengers
                  </h2>
                  <p className="text-sm text-[#66716a]">
                    {page.booking.quantity}{" "}
                    {page.booking.quantity === 1 ? "ticket" : "tickets"}
                  </p>
                </div>
                <ul className="divide-y divide-[#e7ece8]">
                  {page.booking.tickets.map((ticket, index) => (
                    <li
                      key={`${ticket.passengerName}-${index}`}
                      className="py-3 text-sm text-[#27342d]"
                    >
                      <span className="mr-3 text-xs text-[#778397]">
                        Passenger {index + 1}
                      </span>
                      <span className="font-medium">
                        {ticket.passengerName}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <aside
              aria-labelledby="payment-heading"
              className="border border-[#dce5df] bg-white px-5 py-5 sm:px-7"
            >
              <h2
                id="payment-heading"
                className="font-heading text-lg font-semibold text-[#18231e]"
              >
                Payment
              </h2>
              <div className="mt-4 flex items-baseline justify-between gap-4 border-y border-[#e7ece8] py-4">
                <span className="text-sm text-[#66716a]">Total to pay</span>
                <span className="text-xl font-semibold tabular-nums text-[#18231e]">
                  {moneyFormatter.format(
                    page.booking.amountDue.amountMinor / 100
                  )}
                </span>
              </div>
              <p className="mt-4 text-xs leading-5 text-[#66716a]">
                No seats are held. Availability is checked if payment succeeds.
                Payment is handled securely by SSLCommerz.
              </p>
              {page.booking.refundNotice ? (
                <p
                  role="alert"
                  className="mt-4 border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
                >
                  {page.booking.refundNotice.message}
                </p>
              ) : null}

              {page.booking.status === "PENDING_PAYMENT" ? (
                <form
                  onSubmit={handlePayNow}
                  aria-busy={submitting}
                  className="mt-6 border-t border-[#e7ece8] pt-5"
                >
                  <fieldset>
                    <legend className="text-sm font-semibold text-[#18231e]">
                      Checkout contact and billing address
                    </legend>
                    <p className="mt-2 text-xs leading-5 text-[#778397]">
                      These details go to SSLCommerz and are not saved with your
                      booking.
                    </p>
                    <div className="mt-4 space-y-4">
                      <label className="block text-sm font-medium text-[#27342d]">
                        Phone
                        <input
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          value={customerDetails.phone}
                          onChange={(event) =>
                            changeCustomerDetails("phone", event.target.value)
                          }
                          required
                          className={`${inputClass} mt-2`}
                        />
                      </label>
                      <label className="block text-sm font-medium text-[#27342d]">
                        Address line 1
                        <input
                          name="addressLine1"
                          type="text"
                          autoComplete="address-line1"
                          value={customerDetails.addressLine1}
                          onChange={(event) =>
                            changeCustomerDetails(
                              "addressLine1",
                              event.target.value
                            )
                          }
                          required
                          className={`${inputClass} mt-2`}
                        />
                      </label>
                      <label className="block text-sm font-medium text-[#27342d]">
                        Address line 2
                        <span className="ml-1 font-normal text-[#778397]">
                          (optional)
                        </span>
                        <input
                          name="addressLine2"
                          type="text"
                          autoComplete="address-line2"
                          value={customerDetails.addressLine2}
                          onChange={(event) =>
                            changeCustomerDetails(
                              "addressLine2",
                              event.target.value
                            )
                          }
                          className={`${inputClass} mt-2`}
                        />
                      </label>
                      <label className="block text-sm font-medium text-[#27342d]">
                        City
                        <input
                          name="city"
                          type="text"
                          autoComplete="address-level2"
                          value={customerDetails.city}
                          onChange={(event) =>
                            changeCustomerDetails("city", event.target.value)
                          }
                          required
                          className={`${inputClass} mt-2`}
                        />
                      </label>
                      <label className="block text-sm font-medium text-[#27342d]">
                        State or division
                        <span className="ml-1 font-normal text-[#778397]">
                          (optional)
                        </span>
                        <input
                          name="state"
                          type="text"
                          autoComplete="address-level1"
                          value={customerDetails.state}
                          onChange={(event) =>
                            changeCustomerDetails("state", event.target.value)
                          }
                          className={`${inputClass} mt-2`}
                        />
                      </label>
                      <label className="block text-sm font-medium text-[#27342d]">
                        Postal code
                        <input
                          name="postalCode"
                          type="text"
                          autoComplete="postal-code"
                          value={customerDetails.postalCode}
                          onChange={(event) =>
                            changeCustomerDetails(
                              "postalCode",
                              event.target.value
                            )
                          }
                          required
                          className={`${inputClass} mt-2`}
                        />
                      </label>
                      <label className="block text-sm font-medium text-[#27342d]">
                        Country
                        <input
                          name="country"
                          type="text"
                          autoComplete="country-name"
                          value={customerDetails.country}
                          onChange={(event) =>
                            changeCustomerDetails("country", event.target.value)
                          }
                          required
                          className={`${inputClass} mt-2`}
                        />
                      </label>
                    </div>
                  </fieldset>

                  {formError ? (
                    <p
                      role="alert"
                      className="mt-5 border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
                    >
                      {formError}
                    </p>
                  ) : null}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-sm bg-[#08704b] px-5 text-sm font-semibold text-white outline-none hover:bg-[#075c3f] focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? "Starting payment..." : "Pay now"}
                  </button>
                </form>
              ) : null}
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
