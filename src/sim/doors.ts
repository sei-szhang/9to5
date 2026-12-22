import { distanceToSegment, type Vec2 } from "../core";
import type { FloorModel } from "../world";

/** Door behavior tunables (SCR-031). */
export const DOOR_CONFIG = {
  /** An ordinary door swings open when the player's body comes this close to its closed gap. */
  bumpM: 0.3,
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
 * back: walking coworkers have keys.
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
 * Ordinary doors open when the player bumps into them and close when the player walks away
 * ({@link DOOR_CONFIG.closeDistanceM}). Elevator doors are static (SCR-037), so they are not here.
 */
export class DoorStates {
  /** `floor/door` keys of the open doors. */
  private readonly open = new Set<string>();
  /** Open doors the player has not come near yet: they stay open until then. */
  private readonly held = new Set<string>();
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

  /** Opens a door until it is closed. */
  openDoor(floorId: string, door: DynamicDoor): void {
    const k = DoorStates.key(floorId, door.door.id);
    if (!this.open.has(k)) this.version += 1;
    this.open.add(k);
  }

  /** Leaves a door open from the start: it closes only after the player came by and left. */
  holdOpen(floorId: string, doorId: string): void {
    const k = DoorStates.key(floorId, doorId);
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

  clear(): void {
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

/** How deep a circle reaches into the blockers. */
export function blockerOverlap(blockers: readonly DoorBlocker[], p: Vec2, radius: number): number {
  let worst = 0;
  for (const b of blockers)
    worst = Math.max(worst, radius + b.half - distanceToSegment(p, b.a, b.b));
  return worst;
}
