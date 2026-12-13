import { Router } from "express"

import { auth } from "../../lib/auth.ts"
import { createRequireAdmin } from "../../middleware/require-admin.ts"
import adminController from "./admin.controller.ts"

export const adminUserRouter = Router()

adminUserRouter.use(
  createRequireAdmin((headers) => auth.api.getSession({ headers }))
)
adminUserRouter.get("/", adminController.listUsers)
adminUserRouter.patch("/:userId/role", adminController.changeRole)
