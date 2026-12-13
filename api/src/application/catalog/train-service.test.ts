import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { createTrainApplicationService } from "../../modules/train/train.service.ts"
import type {
  NewTrain,
  TrainChanges,
  TrainFields,
  TrainRepository,
} from "../../modules/train/train.model.ts"

const fields: TrainFields = {
  name: "Subarna Express",
  number: "701",
  origin: "Dhaka",
  destination: "Chattogram",
  departureTime: "07:00",
  arrivalTime: "13:00",
  fare: { amountMinor: 85000, currency: "BDT" },
}

function createRepository(): TrainRepository & {
  created: NewTrain | null
  updated: {
    id: string
    changes: TrainChanges
    updatedAt: Date
  } | null
} {
  return {
    created: null,
    updated: null,
    async listAllTrains() {
      return []
    },
    async findTrainById() {
      return null
    },
    async insertTrain(train) {
      this.created = train
      return { id: "train-1", ...train }
    },
    async updateTrain(id, changes, updatedAt) {
      this.updated = { id, changes, updatedAt }
      return null
    },
  }
}

describe("train application service", () => {
  it("creates trains with fixed capacity and server-owned defaults", async () => {
    const repository = createRepository()
    const now = new Date("2026-12-13T00:00:00.000Z")
    const service = createTrainApplicationService(repository, () => now)

    await service.createTrain(fields)

    assert.deepEqual(repository.created, {
      ...fields,
      timezone: "Asia/Dhaka",
      capacity: 100,
      confirmedCount: 0,
      createdAt: now,
      updatedAt: now,
    })
  })

  it("delegates train changes and updates the timestamp", async () => {
    const repository = createRepository()
    const now = new Date("2026-12-13T00:00:00.000Z")
    const service = createTrainApplicationService(repository, () => now)
    const changes: TrainChanges = {
      fare: { amountMinor: 90000, currency: "BDT" },
    }

    await service.updateTrain("train-1", changes)

    assert.deepEqual(repository.updated, {
      id: "train-1",
      changes,
      updatedAt: now,
    })
  })
})
