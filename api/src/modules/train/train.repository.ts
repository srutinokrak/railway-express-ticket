import { ObjectId, type Document } from "mongodb"

import { db } from "../../config/db.ts"
import type {
  NewTrain,
  Train,
  TrainChanges,
  TrainRepository,
} from "./train.model.ts"

interface TrainDocument extends Document {
  _id: ObjectId
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  timezone: "Asia/Dhaka"
  fare: { amountMinor: number; currency: "BDT" }
  capacity: 100
  confirmedCount: number
  createdAt: Date
  updatedAt: Date
}

const trainCollection = db.collection<TrainDocument>("trains")

function toTrain(document: TrainDocument): Train {
  return {
    id: document._id.toHexString(),
    name: document.name,
    number: document.number,
    origin: document.origin,
    destination: document.destination,
    departureTime: document.departureTime,
    arrivalTime: document.arrivalTime,
    timezone: document.timezone,
    fare: document.fare,
    capacity: document.capacity,
    confirmedCount: document.confirmedCount,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  }
}

export const trainRepository: TrainRepository = {
  async listAllTrains() {
    const documents = await trainCollection
      .find({})
      .sort({ createdAt: -1 })
      .toArray()
    return documents.map(toTrain)
  },

  async findTrainById(id) {
    const document = await trainCollection.findOne({ _id: new ObjectId(id) })
    return document ? toTrain(document) : null
  },

  async insertTrain(train: NewTrain) {
    const _id = new ObjectId()
    const document: TrainDocument = { _id, ...train }
    await trainCollection.insertOne(document)
    return toTrain(document)
  },

  async updateTrain(id, changes: TrainChanges, updatedAt) {
    const document = await trainCollection.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...changes, updatedAt } },
      {
        returnDocument: "after",
        includeResultMetadata: false,
      }
    )

    return document ? toTrain(document) : null
  },
}
