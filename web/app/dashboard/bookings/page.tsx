import ComingSoon from "@/components/dashboard/coming-soon"
import BookingDataLogger from "@/components/dashboard/booking-data-logger"
import { requireDashboardRole } from "@/lib/dashboard-session"
import { USER_ROLES } from "@/lib/roles"

export default async function BookingsPage() {
  const user = await requireDashboardRole(USER_ROLES)

  if (user.role !== "PASSENGER") {
    return (
      <ComingSoon
        title="Bookings"
        description="Reviewing all bookings will be implemented in a later step."
      />
    )
  }

  return (
    <section
      aria-labelledby="my-bookings-title"
      className="mx-auto max-w-3xl"
    >
      <h1
        id="my-bookings-title"
        className="font-heading text-3xl font-semibold tracking-[-0.03em] text-[#1b2a43] sm:text-4xl"
      >
        My bookings
      </h1>
      <p className="mt-3 text-sm leading-6 text-[#667389]">
        For now, your booking data is loaded for development debugging and
        logged to the browser console.
      </p>
      <BookingDataLogger />
    </section>
  )
}
