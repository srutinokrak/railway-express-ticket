import { isUserRole, type UserRole } from "@/lib/roles"

export type AdminUser = {
  id: string
  name: string
  email: string
  role: UserRole
  image: string | null
}

export function parseAdminUser(value: unknown): AdminUser {
  if (typeof value !== "object" || value === null) {
    throw new Error("The server returned an invalid user.")
  }

  const user = value as Record<string, unknown>
  if (
    typeof user.id !== "string" ||
    typeof user.name !== "string" ||
    typeof user.email !== "string" ||
    !isUserRole(user.role) ||
    (user.image !== null &&
      user.image !== undefined &&
      typeof user.image !== "string")
  ) {
    throw new Error("The server returned an invalid user.")
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    image: typeof user.image === "string" ? user.image : null,
  }
}

export function parseAdminUsers(value: unknown): AdminUser[] {
  if (typeof value !== "object" || value === null) {
    throw new Error("The server returned an invalid user list.")
  }

  const result = value as Record<string, unknown>
  if (!Array.isArray(result.data)) {
    throw new Error("The server returned an invalid user list.")
  }

  return result.data.map(parseAdminUser)
}
