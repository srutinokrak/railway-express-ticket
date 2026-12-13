import TrainList from "@/components/dashboard/train-list"
import { requireDashboardRole } from "@/lib/dashboard-session"

export default async function TrainsPage() {
  await requireDashboardRole(["OPERATOR", "ADMIN"])

  return <TrainList />
}
