import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import TrainForm from "@/components/dashboard/train-form"
import { requireDashboardRole } from "@/lib/dashboard-session"

export default async function NewTrainPage() {
  await requireDashboardRole(["OPERATOR", "ADMIN"])

  return (
    <div>
      <Link
        href="/dashboard/trains"
        className="mb-6 inline-flex items-center gap-2 rounded-sm text-sm font-medium text-[#526b8f] outline-none hover:text-[#294f7d] focus-visible:ring-2 focus-visible:ring-[#4b78aa]"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to trains
      </Link>
      <TrainForm />
    </div>
  )
}
