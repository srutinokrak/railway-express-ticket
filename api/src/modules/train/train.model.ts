export interface TrainFare {
  amountMinor: number
  currency: "BDT"
}

export interface TrainFields {
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fare: TrainFare
}

export interface Train extends TrainFields {
  id: string
  timezone: "Asia/Dhaka"
  capacity: 100
  confirmedCount: number
  createdAt: Date
  updatedAt: Date
}

export type NewTrain = TrainFields & {
  timezone: "Asia/Dhaka"
  capacity: 100
  confirmedCount: 0
  createdAt: Date
  updatedAt: Date
}

export type TrainChanges = Partial<TrainFields>

export interface TrainRouteFilter {
  origin?: string
  destination?: string
}

export interface TrainRepository {
  listAllTrains(filter?: TrainRouteFilter): Promise<Train[]>
  findTrainById(id: string): Promise<Train | null>
  insertTrain(train: NewTrain): Promise<Train>
  updateTrain(
    id: string,
    changes: TrainChanges,
    updatedAt: Date
  ): Promise<Train | null>
}

export function createTrainRecord(
  fields: TrainFields,
  now: Date
): NewTrain {
  return {
    ...fields,
    timezone: "Asia/Dhaka",
    capacity: 100,
    confirmedCount: 0,
    createdAt: now,
    updatedAt: now,
  }
}
