import { Router } from "express";
import { adminUserRouter } from "../modules/admin/admin.routes.ts";
import { trainRouter } from "../modules/train/train.routes.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { bookingRouter } from "../modules/booking/booking.routes.ts";
import { paymentRouter } from "../modules/payment/payment.routes.ts";

const router = Router()
router.use('/admin/users', adminUserRouter)
router.use('/trains', trainRouter)
router.use('/payment', paymentRouter)
router.use('/availability', availabilityRouter)
router.use('/bookings', bookingRouter)

export default router