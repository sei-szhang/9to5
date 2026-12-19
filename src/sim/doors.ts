import { distanceToSegment, type Vec2 } from "../core";
import type { FloorModel } from "../world";

/** Door behavior tunables (SCR-031). */
export const DOOR_CONFIG = {
  /** An ordinary door swings open when the player's body comes this close to its closed gap. */
  bumpM: 0.3,
  /** An open ordinary door closes once the player is farther than this from its center. */
  closeDistanceM: 3,
  /** Seconds an elevator car door stays open after a call or an arrival. */
  elevatorOpenS: 4,
  /** Half thickness of the blocker across a closed door gap. */
  blockerHalfM: 0.06,
} as const;

/** A closed door gap as a collision capsule. */
export interface DoorBlocker {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly half: number;
}

type DynamicDoor = FloorModel["geometry"]["doors"][number];

/**
 * Open/closed state of the doors the player passes (SCR-031, SCR-034). Every door starts closed.
 * Ordinary doors open when the player bumps into them and close when the player walks away
 * ({@link DOOR_CONFIG.closeDistanceM}); elevator car doors close by themselves after
 * {@link DOOR_CONFIG.elevatorOpenS}. Secure doors are not here: they never open.
 */
export class DoorStates {
  /** `floor/door` → seconds left open (Infinity: until closed). */
  private readonly open = new Map<string, number>();
  private version = 0;

  private static key(floorId: string, doorId: string): string {
    return `${floorId}/${doorId}`;
  }

  /** Bumped on every change, so callers can cache derived data. */
  get revision(): number {
    return this.version;
  }

  isOpen(floorId: string, doorId: string): boolean {
    return this.open.has(DoorStates.key(floorId, doorId));
  }

  /** Opens a door; elevator doors get a timer. */
  openDoor(floorId: string, door: DynamicDoor): void {
    const seconds = door.kind === "elevator" ? DOOR_CONFIG.elevatorOpenS : Infinity;
    const k = DoorStates.key(floorId, door.door.id);
    if (!this.open.has(k)) this.version += 1;
    this.open.set(k, seconds);
  }

  closeDoor(floorId: string, doorId: string): void {
    if (this.open.delete(DoorStates.key(floorId, doorId))) this.version += 1;
  }

  /** Ids of the open doors on a floor. */
  openOn(floorId: string): Set<string> {
    const prefix = `${floorId}/`;
    const out = new Set<string>();
    for (const k of this.open.keys()) if (k.startsWith(prefix)) out.add(k.slice(prefix.length));
    return out;
  }

  /** Counts elevator timers down; a door closes only when `canClose` allows (nobody in it). */
  tick(dt: number, canClose: (floorId: string, doorId: string) => boolean): void {
    for (const [k, left] of this.open) {
      if (left === Infinity) continue;
      const next = left - dt;
      const slash = k.indexOf("/");
      if (next > 0) this.open.set(k, next);
      else if (canClose(k.slice(0, slash), k.slice(slash + 1))) {
        this.open.delete(k);
        this.version += 1;
      }
    }
  }

  clear(): void {
    if (this.open.size > 0) this.version += 1;
    this.open.clear();
  }
}

/** Capsule across a door's gap. */
export function doorBlocker(d: DynamicDoor): DoorBlocker {
  const { center: c, dir, width } = d.door;
  const h = width / 2 + 0.02;
  return {
    a: [c[0] - dir[0] * h, c[1] - dir[1] * h],
    b: [c[0] + dir[0] * h, c[1] + dir[1] * h],
    half: DOOR_CONFIG.blockerHalfM,
  };
}

/** How deep a circle reaches into the blockers. */
export function blockerOverlap(blockers: readonly DoorBlocker[], p: Vec2, radius: number): number {
  let worst = 0;
  for (const b of blockers)
    worst = Math.max(worst, radius + b.half - distanceToSegment(p, b.a, b.b));
  return worst;
}
