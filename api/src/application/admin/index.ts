import {
  createChangeUserRoleService,
} from "./change-user-role.ts"
import { createListAdminUsersService } from "./list-admin-users.ts"
import * as userRepository from "../../modules/identity/user.repository.ts"

export const listAdminUsers = createListAdminUsersService(userRepository)
export const changeUserRole = createChangeUserRoleService(userRepository)
