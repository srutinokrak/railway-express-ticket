import { z } from "zod"
import type { Request, Response } from "express"

import {
  changeUserRole,
  listAdminUsers,
} from "../../application/admin/index.ts"
import { USER_ROLES } from "../identity/role.ts"
import { sendData, sendError } from "../../platform/http-response.ts"

const userIdSchema = z.string().min(1)

const changeRoleSchema = z
  .object({
    role: z.enum(USER_ROLES),
  })
  .strict()

async function listUsers(_request: Request, response: Response) {
  try {
    const users = await listAdminUsers()
    sendData(response, 200, { data: users })
  } catch {
    const requestId = sendError(
      response,
      500,
      "INTERNAL_ERROR",
      "Could not load user accounts."
    )
    console.error(`Admin user list failed (${requestId}).`)
  }
}

async function changeRole(request: Request, response: Response) {
  const userId = userIdSchema.safeParse(request.params.userId)
  const body = changeRoleSchema.safeParse(request.body)

  if (!userId.success) {
    sendError(response, 400, "VALIDATION_ERROR", "Invalid user id.")
    return
  }

  if (!body.success) {
    sendError(
      response,
      400,
      "VALIDATION_ERROR",
      `Role must be ${USER_ROLES.join(", ")}.`
    )
    return
  }

  try {
    const result = await changeUserRole(userId.data, body.data.role)

    if (result.status === "not_found") {
      sendError(response, 404, "NOT_FOUND", "User not found.")
      return
    }

    if (result.status === "invalid_role") {
      sendError(
        response,
        400,
        "VALIDATION_ERROR",
        `Role must be ${USER_ROLES.join(", ")}.`
      )
      return
    }

    sendData(response, 200, { data: result.user })
  } catch {
    const requestId = sendError(
      response,
      500,
      "INTERNAL_ERROR",
      "Could not update the user's role."
    )
    console.error(`Admin role update failed (${requestId}).`)
  }
}

export default {
  listUsers,
  changeRole,
}
