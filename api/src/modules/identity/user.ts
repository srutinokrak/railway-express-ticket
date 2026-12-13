import type { Document } from "mongodb"

import { isUserRole, type UserRole } from "./role.ts"

export interface UserDocument extends Document {
  _id: string
  name: string
  email: string
  role: unknown
  image?: string | null
  createdAt: Date
  updatedAt: Date
}

export interface AdminUser {
  id: string
  name: string
  email: string
  role: UserRole
  image: string | null
}

export function toAdminUser(user: UserDocument): AdminUser {
  if (
    typeof user._id !== "string" ||
    typeof user.name !== "string" ||
    typeof user.email !== "string" ||
    !isUserRole(user.role) ||
    (user.image !== undefined &&
      user.image !== null &&
      typeof user.image !== "string")
  ) {
    throw new Error("Stored user record has invalid account fields.")
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    image: user.image ?? null,
  }
}
