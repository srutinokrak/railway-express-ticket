import { ObjectId, type Document, type Filter } from "mongodb"

import { db } from "../../config/db.ts"
import type {
  NewTrain,
  Train,
  TrainChanges,
  TrainFare,
  TrainRepository,
  TrainRouteFilter,
} from "./train.model.ts"

interface TrainFareDocument {
  amountMinor?: unknown
  amountInMinor?: unknown
  currency?: unknown
}

interface TrainDocument extends Document {
  _id: ObjectId
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  timezone: "Asia/Dhaka"
  fare: TrainFareDocument
  capacity: 100
  confirmedCount: number
  createdAt: Date | string
  updatedAt: Date | string
}

const trainCollection = db.collection<TrainDocument>("trains")

function exactMatch(value: string) {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return { $regex: `^${escaped}$`, $options: "i" }
}

function toDate(value: Date | string): Date {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw new Error("Train record contains an invalid timestamp.")
  }
  return date
}

function toFare(fare: TrainFareDocument): TrainFare {
  const amountMinor = fare.amountMinor ?? fare.amountInMinor
  if (
    typeof amountMinor !== "number" ||
    !Number.isSafeInteger(amountMinor) ||
    amountMinor < 0 ||
    fare.currency !== "BDT"
  ) {
    throw new Error("Train record contains an invalid fare.")
  }

  return { amountMinor, currency: "BDT" }
}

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
    fare: toFare(document.fare),
    capacity: document.capacity,
    confirmedCount: document.confirmedCount,
    createdAt: toDate(document.createdAt),
    updatedAt: toDate(document.updatedAt),
  }
}

export const trainRepository: TrainRepository = {
  async listAllTrains(filter?: TrainRouteFilter) {
    const query: Filter<TrainDocument> = {}
    if (filter?.origin) {
      query.origin = exactMatch(filter.origin)
    }
    if (filter?.destination) {
      query.destination = exactMatch(filter.destination)
    }

    const documents = await trainCollection
      .find(query)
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
