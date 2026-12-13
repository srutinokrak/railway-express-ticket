import ComingSoon from "@/components/dashboard/coming-soon"
import { requireDashboardRole } from "@/lib/dashboard-session"
import { USER_ROLES } from "@/lib/roles"

export default async function BookingsPage() {
  const user = await requireDashboardRole(USER_ROLES)
  const isPassenger = user.role === "PASSENGER"

  return (
    <ComingSoon
      title={isPassenger ? "My bookings" : "Bookings"}
      description={
        isPassenger
          ? "Your booking history will be implemented in a later step."
          : "Reviewing all bookings will be implemented in a later step."
      }
    />
  )
}
