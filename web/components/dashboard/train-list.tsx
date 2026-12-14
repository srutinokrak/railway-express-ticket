import Link from "next/link"
import { Plus } from "lucide-react"

type SampleTrain = {
  id: string
  name: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fare: number
}

const sampleTrains: SampleTrain[] = [
  {
    id: "RB-101",
    name: "Meghna Runner",
    origin: "Dhaka",
    destination: "Chattogram",
    departureTime: "06:15",
    arrivalTime: "12:20",
    fare: 720,
  },
  {
    id: "RB-102",
    name: "Padma Line",
    origin: "Dhaka",
    destination: "Rajshahi",
    departureTime: "07:00",
    arrivalTime: "12:40",
    fare: 580,
  },
  {
    id: "RB-103",
    name: "Surma Express",
    origin: "Dhaka",
    destination: "Sylhet",
    departureTime: "07:45",
    arrivalTime: "14:10",
    fare: 640,
  },
  {
    id: "RB-104",
    name: "Coastline Intercity",
    origin: "Chattogram",
    destination: "Cox's Bazar",
    departureTime: "08:10",
    arrivalTime: "11:35",
    fare: 490,
  },
  {
    id: "RB-105",
    name: "Northstar Express",
    origin: "Dhaka",
    destination: "Rangpur",
    departureTime: "08:30",
    arrivalTime: "16:15",
    fare: 810,
  },
  {
    id: "RB-106",
    name: "Riverbend Limited",
    origin: "Khulna",
    destination: "Dhaka",
    departureTime: "09:00",
    arrivalTime: "15:50",
    fare: 690,
  },
  {
    id: "RB-107",
    name: "Hillview Express",
    origin: "Dhaka",
    destination: "Mymensingh",
    departureTime: "09:25",
    arrivalTime: "12:30",
    fare: 420,
  },
  {
    id: "RB-108",
    name: "Eastern Link",
    origin: "Dhaka",
    destination: "Brahmanbaria",
    departureTime: "10:00",
    arrivalTime: "13:05",
    fare: 360,
  },
  {
    id: "RB-109",
    name: "Greenfield Intercity",
    origin: "Rajshahi",
    destination: "Khulna",
    departureTime: "10:40",
    arrivalTime: "15:25",
    fare: 550,
  },
  {
    id: "RB-110",
    name: "Bluewater Express",
    origin: "Dhaka",
    destination: "Noakhali",
    departureTime: "11:15",
    arrivalTime: "16:00",
    fare: 530,
  },
  {
    id: "RB-111",
    name: "Monsoon Line",
    origin: "Sylhet",
    destination: "Dhaka",
    departureTime: "12:05",
    arrivalTime: "18:30",
    fare: 650,
  },
  {
    id: "RB-112",
    name: "Orchid Express",
    origin: "Dhaka",
    destination: "Kishoreganj",
    departureTime: "12:40",
    arrivalTime: "16:10",
    fare: 390,
  },
  {
    id: "RB-113",
    name: "Western Link",
    origin: "Dhaka",
    destination: "Jessore",
    departureTime: "13:20",
    arrivalTime: "18:45",
    fare: 610,
  },
  {
    id: "RB-114",
    name: "Dawnline Intercity",
    origin: "Dinajpur",
    destination: "Dhaka",
    departureTime: "14:00",
    arrivalTime: "20:30",
    fare: 760,
  },
  {
    id: "RB-115",
    name: "Bayfront Express",
    origin: "Dhaka",
    destination: "Feni",
    departureTime: "14:35",
    arrivalTime: "19:10",
    fare: 510,
  },
  {
    id: "RB-116",
    name: "Meadow Runner",
    origin: "Mymensingh",
    destination: "Chattogram",
    departureTime: "15:10",
    arrivalTime: "22:15",
    fare: 780,
  },
  {
    id: "RB-117",
    name: "Sundial Limited",
    origin: "Dhaka",
    destination: "Bogura",
    departureTime: "16:00",
    arrivalTime: "20:35",
    fare: 470,
  },
  {
    id: "RB-118",
    name: "Teesta Express",
    origin: "Rangpur",
    destination: "Dhaka",
    departureTime: "16:45",
    arrivalTime: "23:55",
    fare: 820,
  },
  {
    id: "RB-119",
    name: "Orchard Line",
    origin: "Dhaka",
    destination: "Comilla",
    departureTime: "17:20",
    arrivalTime: "21:00",
    fare: 440,
  },
  {
    id: "RB-120",
    name: "Sunrise Intercity",
    origin: "Chattogram",
    destination: "Dhaka",
    departureTime: "18:10",
    arrivalTime: "00:20",
    fare: 730,
  },
]

const fareFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
})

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
            Sample data for layout review only. These trains are not saved.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left">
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
              {sampleTrains.map((train) => (
                <tr
                  key={train.id}
                  className="border-t border-[#e7eaf0] text-sm text-[#33445f]"
                >
                  <th scope="row" className="px-5 py-4 sm:px-6">
                    <span className="block font-medium text-[#1b2a43]">
                      {train.name}
                    </span>
                    <span className="mt-1 block text-xs text-[#778397]">
                      {train.id}
                    </span>
                  </th>
                  <td className="px-5 py-4">
                    {train.origin} <span aria-hidden="true">to</span>{" "}
                    {train.destination}
                  </td>
                  <td className="px-5 py-4 tabular-nums">
                    {train.departureTime}
                  </td>
                  <td className="px-5 py-4 tabular-nums">
                    {train.arrivalTime}
                  </td>
                  <td className="px-5 py-4 tabular-nums">
                    {fareFormatter.format(train.fare)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3 whitespace-nowrap">
                      <button
                        type="button"
                        disabled
                        aria-label={`View ${train.name} details`}
                        className="text-xs font-medium text-[#526b8f] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        disabled
                        aria-label={`Edit ${train.name}`}
                        className="text-xs font-medium text-[#526b8f] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled
                        aria-label={`Delete ${train.name}`}
                        className="text-xs font-medium text-[#9b4747] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
