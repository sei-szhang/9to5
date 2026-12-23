import type { Vec2 } from "../core";
import type { Simulation } from "../sim";
import { connectorUse } from "../sim";
import type { BuildingSpec } from "../core";
import type { AccessState } from "../workweek";
import type { FloorModel } from "../world";
import type { Discovery, MapMarker } from "./discovery";

/**
 * Locks on the maps (SCR-204): the player learns of a locked door by coming near it, and of a
 * closed floor by standing at stairs or an elevator that lead there. From then on the maps show
 * its live state. Pure, so the Play screen and the headless playtest harness share it.
 */

/** How near (m) the player must be to a door, on either side of it, to notice its lock. */
export const ACCESS_SEE_M = 3.5;

/** Notes the doors and floors with a lock that the player encounters where they stand now. */
export function encounterAccess(discovery: Discovery, access: AccessState, sim: Simulation): void {
  const model = sim.model;
  const p = sim.playerTransform().pos;
  const room = sim.currentRoom()?.id;
  const met: string[] = [];
  for (const d of model.geometry.doors) {
    if (access.status(d.door.id) === undefined) continue;
    // Not through a wall from a room the door does not belong to.
    if (room !== undefined && !d.roomIds.includes(room)) continue;
    const c = d.door.center;
    if (Math.hypot(p[0] - c[0], p[1] - c[1]) <= ACCESS_SEE_M) met.push(d.door.id);
  }
  const zone = sim.nearbyConnector();
  const connector = zone && sim.spec.connectors.find((c) => c.id === zone.connectorId);
  if (connector) {
    const use = connectorUse(sim.spec, connector, model.floorId);
    const options = use.t === "choose" ? use.options : use.t === "go" ? [use.option] : [];
    met.push(...options.map((o) => o.floorId).filter((id) => access.status(id) !== undefined));
  }
  discovery.encounter(met);
}

/** Hover text of a known lock: why it is shut, or that it is open now. */
export function accessLabel(access: AccessState, id: string): string {
  return access.message(id) ?? `${access.nameOf(id)} is unlocked.`;
}

/** Padlock symbols of the known doors of a floor. */
export function accessMarkers(
  discovery: Discovery,
  access: AccessState | undefined,
  model: FloorModel,
): MapMarker[] {
  if (!access) return [];
  return model.geometry.doors.flatMap((d): MapMarker[] => {
    const id = d.door.id;
    const status = access.status(id);
    if (status === undefined || !discovery.hasEncountered(id)) return [];
    const position: Vec2 = d.door.center;
    return [
      {
        id: `access:${id}`,
        floorId: model.floorId,
        roomId: d.roomIds[0] ?? "",
        position,
        kind: status,
        label: accessLabel(access, id),
        always: true,
      },
    ];
  });
}

/** The state of a floor the player knows has (or had) a lock; undefined for any other floor. */
export function knownFloorAccess(
  discovery: Discovery,
  access: AccessState | undefined,
  floorId: string,
): { readonly locked: boolean; readonly text: string } | undefined {
  if (!access || !discovery.hasEncountered(floorId)) return undefined;
  const status = access.status(floorId);
  if (status === undefined) return undefined;
  return { locked: status === "locked", text: accessLabel(access, floorId) };
}

/** What the player knows of a floor (SCR-351): unknown until visited or found locked. */
export type FloorStatus = "unlocked" | "unknown" | "locked";

/** Unknown until visited or found locked; a lock that opened counts as known. */
export function floorStatus(
  discovery: Discovery,
  access: AccessState | undefined,
  floorId: string,
): FloorStatus {
  const lock = access?.status(floorId);
  // A lock that opened was announced ("Now unlocked"), so the player knows even from afar.
  if (lock === "unlocked") return "unlocked";
  if (lock === "locked") return discovery.hasEncountered(floorId) ? "locked" : "unknown";
  return discovery.visitedFloor(floorId) ? "unlocked" : "unknown";
}

/**
 * The colored frame each door on a floor shows (SCR-971): red while locked, green once unlocked,
 * only for locks the player has come across.
 */
export function doorFrames(
  discovery: Discovery,
  access: AccessState | undefined,
  model: FloorModel,
): Map<string, "locked" | "unlocked"> {
  const out = new Map<string, "locked" | "unlocked">();
  for (const m of accessMarkers(discovery, access, model))
    if (m.kind === "locked" || m.kind === "unlocked") out.set(m.id.slice("access:".length), m.kind);
  return out;
}

/** The key under which the player's visit to a landing is remembered. */
export const landingKey = (floorId: string, connectorId: string): string =>
  `landing:${floorId}/${connectorId}`;

/**
 * The ring color of each stairs and elevator icon on a floor (SCR-972): green when some floor it
 * reaches is open to the player, red when none is; only for landings the player has been to.
 */
export function connectorStates(
  discovery: Discovery,
  access: AccessState | undefined,
  spec: BuildingSpec,
  model: FloorModel,
): Map<string, "open" | "shut"> {
  const out = new Map<string, "open" | "shut">();
  for (const zone of model.connectors) {
    if (!discovery.hasEncountered(landingKey(model.floorId, zone.connectorId))) continue;
    const connector = spec.connectors.find((c) => c.id === zone.connectorId);
    if (!connector) continue;
    const use = connectorUse(spec, connector, model.floorId);
    const options = use.t === "choose" ? use.options : use.t === "go" ? [use.option] : [];
    const open = options.some((o) => !access?.isLocked(o.floorId));
    out.set(zone.connectorId, open ? "open" : "shut");
  }
  return out;
}

/** Rooms behind a door with a window: their contents always show (SCR-974). */
export function windowedRooms(model: FloorModel): Set<string> {
  return new Set(model.geometry.doors.filter((d) => d.door.glazed).flatMap((d) => d.roomIds));
}

/** Looking through a door's window from close by explores the room behind it, locked or not. */
export function lookThroughWindows(discovery: Discovery, sim: Simulation): void {
  const model = sim.model;
  const p = sim.playerTransform().pos;
  const room = sim.currentRoom()?.id;
  for (const d of model.geometry.doors) {
    if (!d.door.glazed) continue;
    if (room !== undefined && !d.roomIds.includes(room)) continue;
    const c = d.door.center;
    if (Math.hypot(p[0] - c[0], p[1] - c[1]) <= ACCESS_SEE_M)
      discovery.discover(model.floorId, d.roomIds);
  }
}
