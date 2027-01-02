import type { BuildingSpec } from "../core";
import { WORLD_CONFIG, type WorldConfig } from "./config";
import { buildFloorModel, type FloorModel } from "./floor-model";
import { toGameSpec } from "./scale";

/**
 * Floors built lately, for every cache on the page: loading a world again (another scenario, a
 * replay, the next test) meets mostly the same floors, and building one is the slowest part of a
 * load. The oldest is dropped past the limit, so the editor and a phone do not pile them up.
 */
const SHARED_FLOORS = 12;
const shared = new Map<string, FloorModel>();

/**
 * Everything {@link buildFloorModel} reads: the floor in game meters, the building without its
 * other floors, and their levels (which way the stairs lead). Two equal keys build equal floors.
 */
function floorKey(spec: BuildingSpec, floorId: string, config: WorldConfig): string {
  const { floors, ...building } = toGameSpec(spec, config);
  return JSON.stringify([
    floors.find((f) => f.id === floorId),
    floors.map((f) => [f.id, f.level]),
    building,
    config,
  ]);
}

/** The floor's model, built only when no floor with the same data was built lately. */
function sharedFloorModel(spec: BuildingSpec, floorId: string, config: WorldConfig): FloorModel {
  const key = floorKey(spec, floorId, config);
  const model = shared.get(key) ?? buildFloorModel(spec, floorId, config);
  shared.delete(key);
  shared.set(key, model);
  const oldest = shared.size > SHARED_FLOORS ? shared.keys().next().value : undefined;
  if (oldest !== undefined) shared.delete(oldest);
  return model;
}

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
    const model = sharedFloorModel(this.spec, floorId, this.config);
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
