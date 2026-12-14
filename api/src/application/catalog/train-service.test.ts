import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { createTrainApplicationService } from "../../modules/train/train.service.ts"
import type {
  NewTrain,
  TrainChanges,
  TrainFields,
  TrainRepository,
  TrainRouteFilter,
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
  listFilter: TrainRouteFilter | undefined
  updated: {
    id: string
    changes: TrainChanges
    updatedAt: Date
  } | null
} {
  return {
    created: null,
    listFilter: undefined,
    updated: null,
    async listAllTrains(filter) {
      this.listFilter = filter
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
  it("passes the selected route to the train repository", async () => {
    const repository = createRepository()
    const service = createTrainApplicationService(repository)
    const filter = { origin: "Dhaka", destination: "Sylhet" }

    await service.listPublicTrains(filter)

    assert.deepEqual(repository.listFilter, filter)
  })

  it("passes a single selected station as a partial route filter", async () => {
    for (const filter of [{ origin: "Dhaka" }, { destination: "Sylhet" }]) {
      const repository = createRepository()
      const service = createTrainApplicationService(repository)

      await service.listPublicTrains(filter)

      assert.deepEqual(repository.listFilter, filter)
    }
  })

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
