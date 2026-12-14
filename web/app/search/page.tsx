import Navbar from "@/components/navbar"
import SearchTrainResults from "@/components/search-train-results"
import TrainSearchBox from "@/components/train-search-box"

type SearchParams = {
  from?: string | string[]
  to?: string | string[]
  journeyDate?: string | string[]
  passengers?: string | string[]
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const origin = firstValue(params.from) ?? "Dhaka"
  const destination = firstValue(params.to) ?? "Sylhet"
  const journeyDate = firstValue(params.journeyDate)
  const passengers = firstValue(params.passengers)

  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-68px)] bg-[#f5f7f5] px-5 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-[1320px]">
          <h1 className="mb-6 font-heading text-3xl font-semibold tracking-[-0.03em] text-[#18231e] sm:text-4xl">
            Search trains
          </h1>
          <TrainSearchBox
            className="mx-auto shadow-[0_8px_28px_rgba(24,35,30,0.08)]"
            initialSearch={{
              from: origin,
              to: destination,
              journeyDate:
                journeyDate && /^\d{4}-\d{2}-\d{2}$/.test(journeyDate)
                  ? journeyDate
                  : undefined,
              passengers,
            }}
          />
          <SearchTrainResults
            origin={origin}
            destination={destination}
            journeyDate={journeyDate}
            passengers={passengers}
          />
        </div>
      </main>
    </>
  )
}
