/** Public API of `sim`: entities, fixed-step loop, systems and commands (doc 08). */
import type { BuildingSpec } from "../core";
import type { FloorModelCache } from "../world";
import { Simulation, type SimOptions } from "./simulation";
import { defaultSystems } from "./systems";

export { SIM_CONFIG, type SimConfig } from "./config";
export { CommandQueue, type Command } from "./commands";
export { circleOverlap, moveCircle, type MoveResult } from "./collision";
export { DOOR_CONFIG, DoorStates, routeCrosses, type DoorBlocker, type SimAccess } from "./doors";
export { EntityStore, type EntityId } from "./ecs";
export {
  connectorDistance,
  connectorUse,
  type ConnectorUse,
  type FloorOption,
} from "./interaction";
export { FixedStepLoop } from "./loop";
export { defaultSystems } from "./systems";
export {
  Simulation,
  type EntitySnapshot,
  type FloorChoice,
  type SimOptions,
  type SimSystem,
  type TimeScaleProvider,
  type TransitionState,
} from "./simulation";
export { snapshotHash } from "./hash";

/** Creates a simulation with the default systems of doc 08 §2. */
export function createSimulation(
  spec: BuildingSpec,
  models: FloorModelCache,
  options: Omit<SimOptions, "systems">,
): Simulation {
  return new Simulation(spec, models, { ...options, systems: defaultSystems() });
}
export {
  clockLabel,
  clockLabelSeconds,
  DAY_GAME_MINUTES,
  DAY_START_MINUTE,
  dayTime,
  type DayTime,
} from "./day-clock";
