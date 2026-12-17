import { Router } from "express"

import { auth } from "../../lib/auth.ts"
import {
  createRequireBookingReader,
  createRequirePassenger,
} from "./require-passenger.ts"
import bookingController from "./booking.controller.ts"

export const bookingRouter = Router()

const requirePassenger = createRequirePassenger((headers) =>
  auth.api.getSession({ headers })
)
const requireBookingReader = createRequireBookingReader((headers) =>
  auth.api.getSession({ headers })
)

bookingRouter.get("/", requireBookingReader, bookingController.listBookings)
bookingRouter.get(
  "/:bookingId",
  requireBookingReader,
  bookingController.getBooking
)
bookingRouter.post(
  "/:bookingId/checkout",
  requirePassenger,
  bookingController.startCheckout
)
bookingRouter.post("/", requirePassenger, bookingController.createBooking)
