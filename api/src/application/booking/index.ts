import { bookingRepository } from "../../modules/booking/booking.repository.ts"
import { createBookingApplicationService } from "../../modules/booking/booking.service.ts"
import { trainRepository } from "../../modules/train/train.repository.ts"
import { sslCommerzCheckoutAdapter } from "../../modules/payment/sslcommerz-checkout.adapter.ts"

export const bookingService = createBookingApplicationService(
  bookingRepository,
  trainRepository,
  sslCommerzCheckoutAdapter
)
