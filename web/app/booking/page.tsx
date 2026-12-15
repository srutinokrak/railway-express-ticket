import BookingForm from "@/components/booking-form"
import Navbar from "@/components/navbar"

type SearchParams = {
  trainId?: string | string[]
  from?: string | string[]
  to?: string | string[]
  journeyDate?: string | string[]
  passengers?: string | string[]
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function initialQuantity(value: string | undefined) {
  if (!value || !/^[1-9]\d*$/.test(value)) {
    return 1
  }
  const quantity = Number(value)
  return Number.isSafeInteger(quantity) && quantity <= 100 ? quantity : 1
}

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const trainId = firstValue(params.trainId)
  const from = firstValue(params.from)
  const to = firstValue(params.to)
  const journeyDate = firstValue(params.journeyDate)
  const passengers = firstValue(params.passengers)
  const bookingParams = new URLSearchParams()
  const searchParamsForReturn = new URLSearchParams()

  if (trainId) bookingParams.set("trainId", trainId)
  if (from) {
    bookingParams.set("from", from)
    searchParamsForReturn.set("from", from)
  }
  if (to) {
    bookingParams.set("to", to)
    searchParamsForReturn.set("to", to)
  }
  if (journeyDate) {
    bookingParams.set("journeyDate", journeyDate)
    searchParamsForReturn.set("journeyDate", journeyDate)
  }
  if (passengers) {
    bookingParams.set("passengers", passengers)
    searchParamsForReturn.set("passengers", passengers)
  }

  const bookingQuery = bookingParams.toString()
  const bookingHref = `/booking${bookingQuery ? `?${bookingQuery}` : ""}`
  const searchQuery = searchParamsForReturn.toString()
  const returnHref = `/search${searchQuery ? `?${searchQuery}` : ""}`

  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      <Navbar />
      <main className="px-5 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-[960px]">
          <BookingForm
            trainId={trainId}
            initialQuantity={initialQuantity(passengers)}
            bookingHref={bookingHref}
            returnHref={returnHref}
          />
        </div>
      </main>
    </div>
  )
}
