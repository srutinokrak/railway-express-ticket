import {
  createTrainRecord,
  type NewTrain,
  type Train,
  type TrainChanges,
  type TrainFields,
  type TrainRepository,
  type TrainRouteFilter,
} from "./train.model.ts"

export function createTrainApplicationService(
  repository: TrainRepository,
  now: () => Date = () => new Date()
) {
  return {
    listPublicTrains(filter?: TrainRouteFilter): Promise<Train[]> {
      return repository.listAllTrains(filter)
    },

    readTrain(id: string): Promise<Train | null> {
      return repository.findTrainById(id)
    },

    createTrain(fields: TrainFields): Promise<Train> {
      const record: NewTrain = createTrainRecord(fields, now())
      return repository.insertTrain(record)
    },

    updateTrain(
      id: string,
      changes: TrainChanges
    ): Promise<Train | null> {
      return repository.updateTrain(id, changes, now())
    },
  }
}

