import Link from "next/link"
import { Clock3 } from "lucide-react"

import Navbar from "@/components/navbar"

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      <Navbar />
      <main className="px-5 py-10 sm:px-8 sm:py-14">
        <section
          aria-labelledby="payment-status-title"
          className="mx-auto max-w-[640px] border border-[#dce5df] bg-white p-6 sm:p-9"
        >
          <span className="mb-5 flex size-12 items-center justify-center bg-[#e8f1ec] text-[#08704b]">
            <Clock3 aria-hidden="true" className="size-6" />
          </span>
          <h1
            id="payment-status-title"
            className="font-heading text-2xl font-semibold tracking-[-0.03em] text-[#18231e] sm:text-3xl"
          >
            Payment response received
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#66716a]">
            Your booking is confirmed only after the server verifies payment
            and ticket availability. Check your booking status before making
            another payment.
          </p>
          <Link
            href="/dashboard/bookings"
            className="mt-6 inline-flex min-h-11 items-center justify-center bg-[#08704b] px-5 text-sm font-medium text-white outline-none hover:bg-[#075c3f] focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-2"
          >
            View my bookings
          </Link>
        </section>
      </main>
    </div>
  )
}
