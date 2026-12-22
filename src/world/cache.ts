import type { BuildingSpec } from "../core";
import { WORLD_CONFIG, type WorldConfig } from "./config";
import { buildFloorModel, type FloorModel } from "./floor-model";

/**
 * Session cache of floor models. It holds every floor of the building by default, because the
 * full-floor map reads any of them at any time; a smaller capacity drops the least recently used.
 */
export class FloorModelCache {
  private readonly models = new Map<string, FloorModel>();

  constructor(
    private readonly spec: BuildingSpec,
    private readonly capacity = spec.floors.length,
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
    this.put(model);
    return model;
  }

  /** True when the floor's model is built and cached (no build happens). */
  has(floorId: string): boolean {
    return this.models.has(floorId);
  }

  /** Caches a model built elsewhere (it must come from this cache's building). */
  put(model: FloorModel): void {
    this.models.delete(model.floorId);
    this.models.set(model.floorId, model);
    while (this.models.size > this.capacity) {
      const oldest = this.models.keys().next().value;
      if (oldest === undefined) break;
      this.models.delete(oldest);
    }
  }

  /** The building this cache builds floors of. */
  get building(): BuildingSpec {
    return this.spec;
  }

  /** Number of cached floors. */
  get size(): number {
    return this.models.size;
  }
}
