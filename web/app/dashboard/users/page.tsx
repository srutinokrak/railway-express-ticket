import type { Metadata } from "next"

import UsersRolesPanel from "@/components/dashboard/users-roles-panel"
import {
  parseAdminUsers,
  type AdminUser,
} from "@/lib/admin-users"
import {
  fetchDashboardApi,
  requireDashboardRole,
} from "@/lib/dashboard-session"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Users & roles",
}

async function loadUsers(): Promise<{
  users: AdminUser[]
  error: string | null
}> {
  try {
    const response = await fetchDashboardApi("/api/v1/admin/users")

    if (!response.ok) {
      return { users: [], error: "Could not load user accounts." }
    }

    const body: unknown = await response.json()
    return { users: parseAdminUsers(body), error: null }
  } catch (error) {
    return {
      users: [],
      error:
        error instanceof Error
          ? error.message
          : "Could not load user accounts.",
    }
  }
}

export default async function UsersPage() {
  const admin = await requireDashboardRole(["ADMIN"])
  const { users, error } = await loadUsers()

  return (
    <div className="mx-auto max-w-6xl">
      <p className="text-xs font-semibold tracking-[0.16em] text-[#526b8f] uppercase">
        Administration
      </p>
      <h1 className="mt-2 font-heading text-3xl font-semibold tracking-[-0.03em] text-[#1b2a43] sm:text-4xl">
        Users &amp; roles
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#667389]">
        Every Railway Express account appears here. Change a user between
        Passenger, Operator, and Admin; the server validates and saves the role.
      </p>
      <UsersRolesPanel
        initialUsers={users}
        initialError={error}
        currentUserEmail={admin.email}
      />
    </div>
  )
}
