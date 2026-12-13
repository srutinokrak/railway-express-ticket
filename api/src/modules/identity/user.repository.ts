import { db } from "../../config/db.ts"
import type { UserRole } from "./role.ts"
import type { UserDocument } from "./user.ts"

const userCollection = db.collection<UserDocument>("user")

const publicFields = {
  _id: 1,
  name: 1,
  email: 1,
  role: 1,
  image: 1,
} as const

export async function listUsers(): Promise<UserDocument[]> {
  return userCollection
    .find({}, { projection: publicFields })
    .toArray()
}

export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<UserDocument | null> {
  return userCollection.findOneAndUpdate(
    { _id: userId },
    { $set: { role, updatedAt: new Date() } },
    {
      returnDocument: "after",
      includeResultMetadata: false,
      projection: publicFields,
    }
  )
}
