import Navbar from "@/components/navbar"
import SelectedTrainDetails from "@/components/selected-train-details"

type SearchParams = {
  from?: string | string[]
  to?: string | string[]
  journeyDate?: string | string[]
  passengers?: string | string[]
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function SelectedTrainPage({
  params,
  searchParams,
}: {
  params: Promise<{ trainId: string }>
  searchParams: Promise<SearchParams>
}) {
  const [{ trainId }, query] = await Promise.all([params, searchParams])
  const returnParams = new URLSearchParams()
  const from = firstValue(query.from)
  const to = firstValue(query.to)
  const journeyDate = firstValue(query.journeyDate)
  const passengers = firstValue(query.passengers)

  if (from) returnParams.set("from", from)
  if (to) returnParams.set("to", to)
  if (journeyDate) returnParams.set("journeyDate", journeyDate)
  if (passengers) returnParams.set("passengers", passengers)

  const returnQuery = returnParams.toString()
  const returnHref = `/search${returnQuery ? `?${returnQuery}` : ""}`

  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-68px)] bg-[#f5f7f5] px-5 py-10 sm:px-8 sm:py-14">
        <div className="mx-auto max-w-[960px]">
          <SelectedTrainDetails
            trainId={trainId}
            returnHref={returnHref}
          />
        </div>
      </main>
    </>
  )
}
