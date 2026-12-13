import Link from "next/link"
import { Plus, TrainFront } from "lucide-react"

export default function TrainList() {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-[-0.03em] text-[#1b2a43] sm:text-4xl">
            Trains
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#667389]">
            Review train schedules and fares.
          </p>
        </div>
        <Link
          href="/dashboard/trains/new"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-sm bg-[#17243c] px-4 text-sm font-medium text-white outline-none hover:bg-[#263753] focus-visible:ring-2 focus-visible:ring-[#4b78aa] focus-visible:ring-offset-2"
        >
          <Plus aria-hidden="true" className="size-4" />
          New train
        </Link>
      </div>

      <section
        aria-labelledby="train-list-heading"
        className="mt-8 border border-[#e0e4ea] bg-white"
      >
        <div className="flex flex-col gap-1 border-b border-[#e0e4ea] px-5 py-4 sm:px-6">
          <h2
            id="train-list-heading"
            className="font-heading text-lg font-semibold text-[#1b2a43]"
          >
            Train list
          </h2>
          <p className="text-sm text-[#667389]">
            Train details, editing, and deletion are not connected yet.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <caption className="sr-only">Train schedules and fares</caption>
            <thead>
              <tr className="bg-[#f8f9fb] text-sm text-[#526078]">
                <th scope="col" className="px-5 py-3 font-medium sm:px-6">
                  Train
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Route
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Departure
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Arrival
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Fare
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={6} className="px-6 py-14 text-center">
                  <TrainFront
                    aria-hidden="true"
                    className="mx-auto size-8 text-[#8b98aa]"
                  />
                  <p className="mt-3 font-medium text-[#33445f]">
                    Train list data is not connected yet
                  </p>
                  <p className="mt-1 text-sm text-[#667389]">
                    You can add a train now. Viewing, editing, and deleting
                    trains will be added later.
                  </p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
