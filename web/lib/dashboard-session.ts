import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { isUserRole, type UserRole } from "@/lib/roles"

const apiUrl = process.env.API_URL ?? "http://localhost:5000"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

export async function fetchDashboardApi(path: string) {
  const cookie = (await cookies()).toString()

  return fetch(`${apiUrl}${path}`, {
    headers: cookie ? { cookie } : {},
    cache: "no-store",
  })
}

export async function getDashboardUser() {
  const response = await fetchDashboardApi("/api/auth/get-session")

  if (!response.ok) {
    throw new Error("Could not verify the current account session.")
  }

  const body: unknown = await response.json()
  const user = isRecord(body) && isRecord(body.user) ? body.user : null

  if (!user) {
    redirect("/signin")
  }

  if (
    typeof user.id !== "string" ||
    typeof user.name !== "string" ||
    typeof user.email !== "string" ||
    !isUserRole(user.role)
  ) {
    throw new Error("The authentication server returned an invalid session.")
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: typeof user.image === "string" ? user.image : null,
    role: user.role,
  }
}

export async function requireDashboardRole(allowedRoles: readonly UserRole[]) {
  const user = await getDashboardUser()

  if (!allowedRoles.includes(user.role)) {
    redirect("/dashboard")
  }

  return user
}
