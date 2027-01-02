/** What a built office holds. */
import type { Furnishing } from "../furnish";
import type { Vec2, BuildingSpec } from "../../core";
import type { NpcPlacement, WorldProblem } from "../types";
import type { FloorModelCache } from "../../world";

/** Half the side of the square a standing NPC blocks. */
export const NPC_HALF_M = 0.25;

/** How far from an NPC the player may stand to talk. */
export const NPC_REACH_M = 1.4;

/** A furnishing in game meters (after the world scale; footprints keep their native size). */
export interface PlacedFurnishing extends Furnishing {
  /** Footprint center, game meters. */
  readonly position: Vec2;
  /** Approach point, game meters, if the furnishing has one. */
  readonly approach: Vec2 | undefined;
}

/** An NPC in game meters. */
export interface PlacedNpc {
  readonly placement: NpcPlacement;
  readonly position: Vec2;
  /** Facing (radians, plan angle) toward the room's middle. */
  readonly facing: number;
  /** A standable point next to them, if any. */
  readonly approach: Vec2 | undefined;
}

/** The building to play: the compiled plan with furnishing and NPC footprints added. */
export interface BuiltOffice {
  readonly spec: BuildingSpec;
  readonly furnishings: readonly PlacedFurnishing[];
  readonly npcs: readonly PlacedNpc[];
  /** Eligible start computers (canStart workstations with a standable approach). */
  readonly starts: readonly PlacedFurnishing[];
  readonly problems: readonly WorldProblem[];
  /** Floor models the checks built, for the play session to reuse (SCR-040). */
  readonly models: FloorModelCache;
  /** Floors not checked yet (a lazy load checks only the start computers' floors). */
  readonly deferred: readonly string[];
  /** Runs (once) and returns the checks of a floor, e.g. on its first visit. */
  readonly checkFloor: (floorId: string) => readonly WorldProblem[];
}
