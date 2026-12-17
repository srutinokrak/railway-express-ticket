import Link from "next/link"
import { CircleAlert } from "lucide-react"

import Navbar from "@/components/navbar"

export default function PaymentFailurePage() {
  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      <Navbar />
      <main className="px-5 py-10 sm:px-8 sm:py-14">
        <section
          aria-labelledby="payment-status-title"
          className="mx-auto max-w-[640px] border border-[#dce5df] bg-white p-6 sm:p-9"
        >
          <span className="mb-5 flex size-12 items-center justify-center bg-amber-50 text-amber-700">
            <CircleAlert aria-hidden="true" className="size-6" />
          </span>
          <h1
            id="payment-status-title"
            className="font-heading text-2xl font-semibold tracking-[-0.03em] text-[#18231e] sm:text-3xl"
          >
            Payment not confirmed
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#66716a]">
            This return page does not determine your booking status. Check your
            booking before trying to pay again.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-11 items-center justify-center border border-[#d6ddd9] px-5 text-sm font-medium text-[#18231e] outline-none hover:border-[#08704b] hover:text-[#08704b] focus-visible:ring-2 focus-visible:ring-[#08704b] focus-visible:ring-offset-2"
          >
            Return to home
          </Link>
        </section>
      </main>
    </div>
  )
}
