import type { BuildingSpec } from "../core";
import { WORLD_CONFIG, type WorldConfig } from "./config";
import { buildFloorModel, type FloorModel } from "./floor-model";

/** Session cache of floor models, least recently used first out (doc 08 §6: 3 floors). */
export class FloorModelCache {
  private readonly models = new Map<string, FloorModel>();

  constructor(
    private readonly spec: BuildingSpec,
    private readonly capacity = 3,
    private readonly config: WorldConfig = WORLD_CONFIG,
  ) {}

  /** Returns the floor's model, building it on first use. */
  get(floorId: string): FloorModel {
    const cached = this.models.get(floorId);
    if (cached) {
      this.models.delete(floorId);
      this.models.set(floorId, cached);
      return cached;
    }
    const model = buildFloorModel(this.spec, floorId, this.config);
    this.models.set(floorId, model);
    while (this.models.size > this.capacity) {
      const oldest = this.models.keys().next().value;
      if (oldest === undefined) break;
      this.models.delete(oldest);
    }
    return model;
  }

  /** Number of cached floors. */
  get size(): number {
    return this.models.size;
  }
}
