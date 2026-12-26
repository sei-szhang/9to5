/** Public API of `sim`: entities, fixed-step loop, systems and commands (doc 08). */
import type { BuildingSpec } from "../core";
import type { FloorModelCache } from "../world";
import { Simulation, type SimOptions } from "./simulation";
import { defaultSystems } from "./systems";

export { SIM_CONFIG } from "./config";
export { CommandQueue, type Command } from "./commands";
export { circleOverlap } from "./collision";
export { DOOR_CONFIG, routeCrosses } from "./doors";

export { connectorUse, type FloorOption } from "./interaction";
export { FixedStepLoop } from "./loop";

export { Simulation, type FloorChoice, type SimOptions } from "./simulation";
export { snapshotHash } from "./hash";

/** Creates a simulation with the default systems of doc 08 §2. */
export function createSimulation(
  spec: BuildingSpec,
  models: FloorModelCache,
  options: Omit<SimOptions, "systems">,
): Simulation {
  return new Simulation(spec, models, { ...options, systems: defaultSystems() });
}
export { clockLabelSeconds, DAY_GAME_MINUTES, DAY_START_MINUTE, dayTime } from "./day-clock";
