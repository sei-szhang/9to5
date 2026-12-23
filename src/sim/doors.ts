import { distanceToSegment, segmentsIntersect, type Vec2 } from "../core";
import type { FloorModel } from "../world";

/** Door behavior tunables (SCR-031). */
export const DOOR_CONFIG = {
  /**
   * An ordinary door swings open when the player, heading through it, comes this close to its
   * closed gap with their body (SCR-830).
   */
  bumpM: 0.3,
  /** How far ahead along a walk (or the held direction) the door counts as headed through. */
  lookAheadM: 1.5,
  /** Held direction: smallest cosine to the door's normal that counts as pushing at it (60°). */
  pushCos: 0.5,
  /** Held direction: how far past the gap's ends the body still pushes on the door. */
  pushSlackM: 0.2,
  /** An open ordinary door closes once the player is farther than this from its center. */
  closeDistanceM: 3,
  /** Half thickness of the blocker across a closed door gap. */
  blockerHalfM: 0.06,
} as const;

/** A closed door gap as a collision capsule. */
export interface DoorBlocker {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly half: number;
}

/**
 * Locks and starting door positions (SCR-201), kept by the Work Week run. Only the player is held
 * back: walking colleagues have keys.
 */
export interface SimAccess {
  /** Changes whenever a lock opens. */
  readonly revision: number;
  /** Why door or floor `id` cannot be used, for the player; undefined when it can. */
  message(id: string): string | undefined;
  /** Doors that stand open at the start of a day. */
  openAtStart(): ReadonlySet<string>;
}

type DynamicDoor = FloorModel["geometry"]["doors"][number];

/**
 * Open/closed state of the doors the player passes (SCR-031, SCR-034). A door starts closed,
 * unless the Access config has it open (SCR-201).
 * Ordinary doors open when the player heads through them and close when the player walks away
 * ({@link DOOR_CONFIG.closeDistanceM}). Elevator doors are static (SCR-037), so they are not here.
 */
export class DoorStates {
  /** `floor/door` keys of the open doors. */
  private readonly open = new Set<string>();
  /** Open doors the player has not come near yet: they stay open until then. */
  private readonly held = new Set<string>();
  private version = 0;
  /** Hold the door (SCR-1300): a door that opened stays open, also over a respawn. */
  keep = false;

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

  /** Opens a door until it is closed. */
  openDoor(floorId: string, door: DynamicDoor): void {
    const k = DoorStates.key(floorId, door.door.id);
    if (!this.open.has(k)) this.version += 1;
    this.open.add(k);
  }

  /** Leaves a door open from the start: it closes only after the player came by and left. */
  holdOpen(floorId: string, doorId: string): void {
    const k = DoorStates.key(floorId, doorId);
    if (this.keep && this.open.has(k)) return;
    this.open.add(k);
    this.held.add(k);
    this.version += 1;
  }

  isHeld(floorId: string, doorId: string): boolean {
    return this.held.has(DoorStates.key(floorId, doorId));
  }

  /** The player came near a held door: from now on it closes like any other. */
  release(floorId: string, doorId: string): void {
    if (this.held.delete(DoorStates.key(floorId, doorId))) this.version += 1;
  }

  closeDoor(floorId: string, doorId: string): void {
    if (this.keep) return;
    if (this.open.delete(DoorStates.key(floorId, doorId))) this.version += 1;
  }

  /** Ids of the open doors on a floor. */
  openOn(floorId: string): Set<string> {
    const prefix = `${floorId}/`;
    const out = new Set<string>();
    for (const k of this.open) if (k.startsWith(prefix)) out.add(k.slice(prefix.length));
    return out;
  }

  /** The open doors the player has been near: these explore the rooms behind them. */
  metOn(floorId: string): Set<string> {
    const out = this.openOn(floorId);
    for (const id of out) if (this.isHeld(floorId, id)) out.delete(id);
    return out;
  }

  /** The doors Hold the door has open for good, to keep in a save. */
  kept(): string[] {
    return this.keep ? [...this.open].filter((k) => !this.held.has(k)) : [];
  }

  /** Back to the start of a saved morning: only the doors the save kept are open. */
  reset(kept: readonly string[]): void {
    this.open.clear();
    this.held.clear();
    for (const k of kept) this.open.add(k);
    this.version += 1;
  }

  clear(): void {
    if (this.keep) return;
    if (this.open.size > 0) this.version += 1;
    this.open.clear();
    this.held.clear();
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

/** Whether the walk `from` → `points` goes through the door's gap within `maxM` (SCR-830). */
export function routeCrosses(
  d: DynamicDoor,
  from: Vec2,
  points: readonly Vec2[],
  maxM: number,
): boolean {
  const { a, b } = doorBlocker(d);
  let p = from;
  let left = maxM;
  for (const q of points) {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const k = len > left ? left / len : 1;
    const end: Vec2 = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    if (segmentsIntersect(p, end, a, b)) return true;
    left -= len;
    if (left <= 0) return false;
    p = q;
  }
  return false;
}

/**
 * Whether holding the unit direction `dir` at `from` pushes on the door (SCR-830): mostly toward
 * it, not along the wall it is in.
 */
export function pushesOn(d: DynamicDoor, from: Vec2, dir: Vec2): boolean {
  const { center: c, dir: along, width } = d.door;
  const across = dir[0] * -along[1] + dir[1] * along[0];
  if (Math.abs(across) < DOOR_CONFIG.pushCos) return false;
  const h = width / 2 + DOOR_CONFIG.pushSlackM;
  return segmentsIntersect(
    from,
    [from[0] + dir[0] * DOOR_CONFIG.lookAheadM, from[1] + dir[1] * DOOR_CONFIG.lookAheadM],
    [c[0] - along[0] * h, c[1] - along[1] * h],
    [c[0] + along[0] * h, c[1] + along[1] * h],
  );
}

/** How deep a circle reaches into the blockers. */
export function blockerOverlap(blockers: readonly DoorBlocker[], p: Vec2, radius: number): number {
  let worst = 0;
  for (const b of blockers)
    worst = Math.max(worst, radius + b.half - distanceToSegment(p, b.a, b.b));
  return worst;
}
