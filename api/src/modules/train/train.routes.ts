import { Router } from "express";
import { auth } from "../../lib/auth.ts";
import { createRequireTrainStaff } from "../../middleware/require-train-staff.ts";
import trainController from "./train.controller.ts";

export const trainRouter = Router();

const requireTrainStaff = createRequireTrainStaff((headers) =>
  auth.api.getSession({ headers })
)

trainRouter.get("/", trainController.getAllTrains)
trainRouter.post("/", requireTrainStaff, trainController.createTrain)
trainRouter.get("/:trainId", trainController.getTrain)
trainRouter.patch("/:trainId", requireTrainStaff, trainController.updateTrain)