import { trainRepository } from "../../modules/train/train.repository.ts"
import { createTrainApplicationService } from "../../modules/train/train.service.ts"

export const trainService = createTrainApplicationService(trainRepository)
