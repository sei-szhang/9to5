import type { BuildingSpec, Vec2 } from "../core";
import type { Simulation } from "../sim";
import type { MapSymbol } from "../ui";
import type { AccessState, PerkId, WorkWeekRun } from "../workweek";
import { Navigator, type FloorModelCache, type SpawnPoint } from "../world";
import type { Discovery, DiscoveryState, MapMarker } from "./discovery";
import type { MapCommand, SessionPerks } from "./map-info";
import { COMPUTER_TELEPORTS } from "./computer-teleport";

/** The map's legend with the run's perks: what teleports, and the mark Treasure Sense adds. */
export function mapLegend(
  symbols: readonly MapSymbol[],
  perks: SessionPerks | undefined,
): { symbols: readonly MapSymbol[]; notes: Partial<Record<MapSymbol, string>> } {
  const teleport = "(Teleport)";
  const stairs = perks?.hasPerk("express-pass") === true;
  return {
    symbols: perks?.hasPerk("treasure-sense") === true ? [...symbols, "treasure"] : symbols,
    notes: {
      ...(COMPUTER_TELEPORTS.some((id) => perks?.hasPerk(id) === true)
        ? { computer: teleport }
        : {}),
      ...(stairs ? { stairs: teleport, elevator: teleport } : {}),
    },
  };
}

/**
 * Sets up a run's perks in its office: the walking pace and, with Insider's Map, every floor and lock known from the start.
 */
export function applyPerks(
  office: {
    readonly sim: Simulation;
    readonly spec: BuildingSpec;
    readonly discovery: Discovery;
    readonly access: AccessState | undefined;
  },
  perks: SessionPerks | undefined,
): void {
  const { sim, spec, discovery, access } = office;
  sim.pace = () => perks?.walkPace() ?? 1;
  if (perks?.hasPerk("insiders-map") !== true) return;
  for (const floor of spec.floors) {
    discovery.visitFloor(floor.id);
    const ids = [floor.id, ...floor.doors.map((d) => d.id)];
    discovery.encounter(ids.filter((id) => access?.status(id) !== undefined));
  }
}

/**
 * Puts the office back to a saved morning: exactly the save's explored rooms, known locks and held
 * doors, plus what the perks give from the start.
 */
export function restoreWorld(
  office: Parameters<typeof applyPerks>[0],
  save: {
    readonly discovery?: DiscoveryState | undefined;
  },
  startFloorId: string,
  perks: SessionPerks | undefined,
): void {
  if (save.discovery) office.discovery.restore(save.discovery);
  office.discovery.visitFloor(startFloorId);
  office.sim.doors.clear();
  applyPerks(office, perks);
}

/** Treasure Sense: a mark in each room that still holds a collectible. */
export function treasureMarkers(
  perks: SessionPerks | undefined,
  lying: readonly { readonly floorId: string; readonly roomId: string; readonly position: Vec2 }[],
): MapMarker[] {
  if (perks?.hasPerk("treasure-sense") !== true) return [];
  const rooms = new Map(lying.map((c) => [`${c.floorId}/${c.roomId}`, c]));
  return [...rooms].map(([room, c]) => ({
    id: `treasure:${room}`,
    floorId: c.floorId,
    roomId: c.roomId,
    position: c.position,
    kind: "treasure",
    label: "Something to find here",
    always: true,
  }));
}

/**
 * Where a teleport command lands: the player's start spot for Back to Work, else the free spot
 * nearest the target. Starts the cooldown; undefined when the perk cannot be used now.
 */
export function useTeleportCommand(
  command: Pick<MapCommand, "floorId" | "target"> & { readonly teleport: PerkId },
  from: {
    readonly perks: SessionPerks | undefined;
    readonly models: FloorModelCache;
    readonly radius: number;
    readonly start: SpawnPoint;
    readonly facing: number;
  },
): SpawnPoint | undefined {
  const { perks, models, radius, start, facing } = from;
  if (command.teleport === "back-to-work")
    return perks?.useTeleport(command.teleport) === true ? start : undefined;
  const spot = jumpSpot(command, models, radius, facing);
  if (!spot || perks?.useTeleport(command.teleport) !== true) return undefined;
  return spot;
}

/** Where a teleport to `command`'s point lands: there, or the nearest place to stand. */
export function jumpSpot(
  command: Pick<MapCommand, "floorId" | "target">,
  models: FloorModelCache,
  radius: number,
  facing: number,
): SpawnPoint | undefined {
  const { floorId, target } = command;
  const nav = new Navigator(models.get(floorId), radius);
  const position = nav.canStand(target) ? target : nav.nearestStandable(target, 4);
  return position && { floorId, position, facing, source: "room", startDeskIndex: undefined };
}

/** The bonus time of Extra Seconds, on a minigame with a countdown. */
export function bonusSeconds(perks: Pick<WorkWeekRun, "hasPerk">): number {
  return perks.hasPerk("extra-seconds") ? 5 : 0;
}
