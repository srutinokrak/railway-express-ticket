import { isUserRole, type UserRole } from "../../modules/identity/role.ts"
import {
  toAdminUser,
  type AdminUser,
  type UserDocument,
} from "../../modules/identity/user.ts"

export interface UserRoleRepository {
  updateUserRole(userId: string, role: UserRole): Promise<UserDocument | null>
}

export type ChangeUserRoleResult =
  | { status: "updated"; user: AdminUser }
  | { status: "invalid_role" }
  | { status: "not_found" }

export function createChangeUserRoleService(repository: UserRoleRepository) {
  return async function changeUserRole(
    userId: string,
    requestedRole: unknown
  ): Promise<ChangeUserRoleResult> {
    if (!isUserRole(requestedRole)) {
      return { status: "invalid_role" }
    }

    const user = await repository.updateUserRole(userId, requestedRole)
    if (!user) {
      return { status: "not_found" }
    }

    return { status: "updated", user: toAdminUser(user) }
  }
}
