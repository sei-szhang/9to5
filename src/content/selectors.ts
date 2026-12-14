import type { Rng, RoomType } from "../core";
import type { RoomSelector } from "./schema";

/** A room the game could bind to a selector, with its distance from the player. */
export interface RoomCandidate {
  readonly id: string;
  readonly type: RoomType;
  readonly bookable: boolean;
  readonly restricted: boolean;
  readonly areaM2: number;
  /** `markers.extra` keys that point at this room. */
  readonly markers: readonly string[];
  /** Walking distance from the player in meters (Infinity when unreachable). */
  readonly distanceM: number;
}

/** True when the room satisfies every constraint of the selector (doc 13 §7). Restricted rooms never match. */
export function matchesRoomSelector(selector: RoomSelector, room: RoomCandidate): boolean {
  if (room.restricted || !Number.isFinite(room.distanceM)) return false;
  if (selector.roomType && !selector.roomType.includes(room.type)) return false;
  if (selector.bookable !== undefined && selector.bookable !== room.bookable) return false;
  if (selector.minAreaM2 !== undefined && room.areaM2 < selector.minAreaM2) return false;
  return selector.marker === undefined || room.markers.includes(selector.marker);
}

/**
 * Picks a room for a selector: nearest, farthest or seeded random (default). Candidates are
 * sorted by ID first so the result does not depend on input order (NFR-DET-01).
 */
export function selectRoom(
  selector: RoomSelector,
  candidates: readonly RoomCandidate[],
  rng: Rng,
): RoomCandidate | undefined {
  const matching = candidates
    .filter((c) => matchesRoomSelector(selector, c))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (matching.length === 0) return undefined;
  const prefer = selector.prefer ?? "random";
  if (prefer === "random") return rng.pick(matching);
  const sorted = [...matching].sort((a, b) => a.distanceM - b.distanceM);
  return prefer === "near" ? sorted[0] : sorted[sorted.length - 1];
}
