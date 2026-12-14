"use client"

import TrainSearchBox from "@/components/train-search-box"

function PaymentMarks() {
  return (
    <div className="mt-5 flex flex-col items-center gap-2 text-[11px] text-white/90">
      <div className="flex items-center gap-2">
        <span>Pay with</span>
        <span className="rounded-sm bg-white px-1.5 py-0.5 font-bold text-[#d91b72]">
          bKash
        </span>
        <span className="rounded-sm bg-white px-1.5 py-0.5 font-bold text-[#ef5a24]">
          Nagad
        </span>
        <span className="rounded-sm bg-white px-1.5 py-0.5 font-bold italic text-[#1a1f71]">
          VISA
        </span>
        <span className="flex items-center rounded-sm bg-white px-1.5 py-1">
          <span className="size-2.5 rounded-full bg-[#eb001b]" />
          <span className="-ml-1 size-2.5 rounded-full bg-[#f79e1b]/90" />
        </span>
      </div>
      <div className="flex items-center gap-5 text-[10px] text-white/80">
        <span>No overbooking, ever</span>
        <span>Instant PNR on payment</span>
      </div>
    </div>
  )
}

export default function Hero() {
  return (
    <section
      id="search"
      className="relative isolate flex min-h-[760px] flex-col overflow-hidden bg-[#10251d] bg-cover bg-center sm:min-h-[760px] lg:min-h-[690px]"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(0, 0, 0, 0.30) 0%, rgba(0, 0, 0, 0.42) 48%, rgba(0, 0, 0, 0.58) 100%), url('/railbondhu-train-interior.jpg')",
      }}
    >
      <div className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col items-center px-5 pt-12 pb-8 sm:px-8 sm:pt-20 lg:px-12 lg:pt-[92px]">
        <div className="max-w-[760px] text-center text-white">
          <h1 className="text-balance text-[38px] leading-[1.08] font-medium tracking-[-0.035em] sm:text-5xl lg:text-[56px]">
            Book your Bangladesh
            <br className="hidden sm:block" /> train seat in minutes.
          </h1>
          <p className="mx-auto mt-4 max-w-[560px] text-sm leading-6 text-white/85 sm:text-[15px]">
            Compare intercity trains, check seat availability, and pay securely.
            No queues at the counter.
          </p>
          <PaymentMarks />
        </div>

        <TrainSearchBox searchHref="/search" className="mt-auto" />
      </div>
    </section>
  )
}
