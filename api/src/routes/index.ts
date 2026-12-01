import { Router } from "express";
import { trainRouter } from "../modules/train/train.routes.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";

const router = Router()
router.use('/train', trainRouter)
router.use('/availability', availabilityRouter)

export default router