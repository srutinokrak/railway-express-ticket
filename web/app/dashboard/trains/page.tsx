import TrainForm from "@/components/dashboard/train-form"
import { requireDashboardRole } from "@/lib/dashboard-session"

export default async function TrainsPage() {
  await requireDashboardRole(["OPERATOR", "ADMIN"])

  return <TrainForm />
}
