import { z } from "zod"
import type { Request, Response } from "express"

import { trainService } from "../../application/catalog/index.ts"
import type { Train } from "./train.model.ts"
import { sendData, sendError } from "../../platform/http-response.ts"

const timeSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
const moneySchema = z
  .object({
    amountMinor: z.number().int().min(0),
    currency: z.literal("BDT"),
  })
  .strict()

const trainFieldsSchema = z.object({
  name: z.string().min(1),
  number: z.string().min(1),
  origin: z.string().min(1),
  destination: z.string().min(1),
  departureTime: timeSchema,
  arrivalTime: timeSchema,
  fare: moneySchema,
})

const createTrainSchema = trainFieldsSchema.strict()
const updateTrainSchema = trainFieldsSchema
  .partial()
  .strict()
  .refine((fields) => Object.keys(fields).length > 0)

const trainIdSchema = z.string().regex(/^[a-f\d]{24}$/i)
const optionalStationQuerySchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined)
const trainSearchQuerySchema = z.object({
  origin: optionalStationQuerySchema,
  destination: optionalStationQuerySchema,
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function hasCapacityMutation(value: unknown) {
  return (
    isRecord(value) &&
    ("capacity" in value || "confirmedCount" in value)
  )
}

function requestIssues(error: z.ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    code: issue.code,
    message: issue.message,
  }))
}

function trainResponse(train: Train) {
  return {
    id: train.id,
    name: train.name,
    number: train.number,
    origin: train.origin,
    destination: train.destination,
    departureTime: train.departureTime,
    arrivalTime: train.arrivalTime,
    fare: train.fare,
    capacity: train.capacity,
    remainingSeats: train.capacity - train.confirmedCount,
    createdAt: train.createdAt.toISOString(),
    updatedAt: train.updatedAt.toISOString(),
    advisory: true,
  }
}

function sendInternalError(
  response: Response,
  message: string,
  operation: string,
  error: unknown
) {
  const requestId = sendError(response, 500, "INTERNAL_ERROR", message)
  console.error(`Train ${operation} failed (${requestId}).`, error)
}

async function getAllTrains(request: Request, response: Response) {
  const query = trainSearchQuerySchema.safeParse(request.query)
  if (!query.success) {
    sendError(
      response,
      400,
      "VALIDATION_ERROR",
      "Origin and destination must be non-empty strings.",
      requestIssues(query.error)
    )
    return
  }

  const { origin, destination } = query.data
  try {
    const trains = await trainService.listPublicTrains(
      origin || destination
        ? {
            ...(origin ? { origin } : {}),
            ...(destination ? { destination } : {}),
          }
        : undefined
    )
    sendData(response, 200, { data: trains.map(trainResponse) })
  } catch (error) {
    sendInternalError(response, "Could not load trains.", "list", error)
  }
}

async function getTrain(request: Request, response: Response) {
  const trainId = trainIdSchema.safeParse(request.params.trainId)

  if (!trainId.success) {
    sendError(response, 400, "VALIDATION_ERROR", "Invalid train id.")
    return
  }

  try {
    const train = await trainService.readTrain(trainId.data)
    if (!train) {
      sendError(response, 404, "NOT_FOUND", "Train not found.")
      return
    }

    sendData(response, 200, trainResponse(train))
  } catch (error) {
    sendInternalError(response, "Could not load this train.", "read", error)
  }
}

async function createTrain(request: Request, response: Response) {
  if (hasCapacityMutation(request.body)) {
    sendError(
      response,
      403,
      "CAPACITY_CHANGE_FORBIDDEN",
      "Train capacity and confirmed count are server-owned."
    )
    return
  }

  const body = createTrainSchema.safeParse(request.body)
  if (!body.success) {
    sendError(
      response,
      400,
      "VALIDATION_ERROR",
      "Train details are invalid.",
      requestIssues(body.error)
    )
    return
  }

  try {
    const train = await trainService.createTrain(body.data)
    sendData(response, 201, trainResponse(train))
  } catch (error) {
    sendInternalError(response, "Could not create this train.", "create", error)
  }
}

async function updateTrain(request: Request, response: Response) {
  const trainId = trainIdSchema.safeParse(request.params.trainId)
  if (!trainId.success) {
    sendError(response, 400, "VALIDATION_ERROR", "Invalid train id.")
    return
  }

  if (hasCapacityMutation(request.body)) {
    sendError(
      response,
      403,
      "CAPACITY_CHANGE_FORBIDDEN",
      "Train capacity and confirmed count are server-owned."
    )
    return
  }

  const body = updateTrainSchema.safeParse(request.body)
  if (!body.success) {
    sendError(
      response,
      400,
      "VALIDATION_ERROR",
      "Train update is invalid.",
      requestIssues(body.error)
    )
    return
  }

  try {
    const train = await trainService.updateTrain(trainId.data, body.data)
    if (!train) {
      sendError(response, 404, "NOT_FOUND", "Train not found.")
      return
    }

    sendData(response, 200, trainResponse(train))
  } catch (error) {
    sendInternalError(response, "Could not update this train.", "update", error)
  }
}

export default {
  getAllTrains,
  getTrain,
  createTrain,
  updateTrain,
}
