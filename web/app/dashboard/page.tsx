import Link from "next/link"

import { requireDashboardRole } from "@/lib/dashboard-session"
import { USER_ROLES } from "@/lib/roles"

export default async function DashboardPage() {
  const user = await requireDashboardRole(USER_ROLES)
  const description = {
    PASSENGER:
      "Your booking history will appear in My bookings once booking data is connected.",
    OPERATOR:
      "Train management and all-bookings tools are reserved for staff and are coming later.",
    ADMIN:
      "Users & roles is available now. Train management and booking tools are coming later.",
  }[user.role]

  return (
    <div className="mx-auto max-w-3xl">
      <div>
        <p className="text-sm font-medium text-[#526b8f]">
          RailBondhu workspace
        </p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.03em] text-[#1b2a43] sm:text-4xl">
          Dashboard
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#667389]">
          Welcome, {user.name}. These sections are available to your account.
        </p>
      </div>

      <section
        aria-labelledby="dashboard-ready-title"
        className="mt-8 border border-[#e0e4ea] bg-white p-6 sm:p-8"
      >
        <h2
          id="dashboard-ready-title"
          className="mt-5 font-heading text-xl font-semibold text-[#1b2a43]"
        >
          Your workspace
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-[#667389]">
          {description}
        </p>
        {user.role === "PASSENGER" ? (
          <Link
            href="/dashboard/bookings"
            className="mt-5 inline-flex min-h-10 items-center text-sm font-medium text-[#315d91] underline underline-offset-4 outline-none hover:text-[#193d69] focus-visible:ring-2 focus-visible:ring-[#4b78aa]"
          >
            My bookings
          </Link>
        ) : null}
      </section>

      {user.role !== "ADMIN" ? (
        <p className="mt-5 border border-[#d4dfa4] bg-[#f7f9ed] px-4 py-3 text-sm leading-6 text-[#435322]">
          User and role management is available to Admins only.
        </p>
      ) : null}
    </div>
  )
}
