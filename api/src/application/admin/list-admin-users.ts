import {
  toAdminUser,
  type AdminUser,
  type UserDocument,
} from "../../modules/identity/user.ts"

export interface UserListRepository {
  listUsers(): Promise<UserDocument[]>
}

export function createListAdminUsersService(repository: UserListRepository) {
  return async function listAdminUsers(): Promise<AdminUser[]> {
    const users = await repository.listUsers()
    return users.map(toAdminUser)
  }
}
