import type { Vec2 } from "../core";

/** An entity is a number (doc 08 §1). */
export type EntityId = number;

/** Position on a floor (plan meters) and facing (radians, plan: 0 = +x, π/2 = +z). */
export interface Transform {
  floorId: string;
  pos: Vec2;
  facing: number;
}

/** Velocity and limits. */
export interface Motion {
  vel: Vec2;
  maxSpeed: number;
  accel: number;
}

/** Collision circle. */
export interface Collider {
  radius: number;
}

/** A path being followed; `interact` names a connector to use on arrival. */
export interface PathFollower {
  waypoints: Vec2[];
  index: number;
  target: Vec2;
  interact: string | undefined;
  /** Ticks without getting closer to the current waypoint. */
  stuck: number;
  best: number;
  /** The way leads through a locked door: the walk ends in front of it (SCR-201). */
  toLock?: boolean;
  /** Re-paths done for this target; the path is dropped after a few. */
  repaths: number;
}

/** Keyboard intent. */
export interface Intent {
  moveDir: Vec2;
  hurry: boolean;
}

/** Something the player can use (open registry of kinds, FR-EXT-03). */
export interface Interactable {
  kind: string;
  ref: string;
  radius: number;
  label: string;
}

/** Animation state; `phase` advances with distance walked. */
export interface Animation {
  state: "idle" | "walk" | "hurry";
  phase: number;
}

/** Colors and size of a character. */
export interface Appearance {
  bodyColor: string;
  accentColor: string;
  scale: number;
}

/**
 * Small typed component store (doc 08 §1). Phase 2 adds components by adding maps, never by
 * changing these.
 */
export class EntityStore {
  private next = 1;
  readonly transform = new Map<EntityId, Transform>();
  readonly motion = new Map<EntityId, Motion>();
  readonly collider = new Map<EntityId, Collider>();
  readonly path = new Map<EntityId, PathFollower>();
  readonly intent = new Map<EntityId, Intent>();
  readonly player = new Set<EntityId>();
  readonly interactable = new Map<EntityId, Interactable>();
  readonly animation = new Map<EntityId, Animation>();
  readonly appearance = new Map<EntityId, Appearance>();
  readonly stats = new Map<EntityId, Record<string, number>>();
  readonly inventory = new Map<EntityId, { slots: string[] }>();

  /** Allocates a new entity id. */
  create(): EntityId {
    const id = this.next;
    this.next += 1;
    return id;
  }

  /** Removes an entity from every store. */
  destroy(id: EntityId): void {
    for (const store of [
      this.transform,
      this.motion,
      this.collider,
      this.path,
      this.intent,
      this.interactable,
      this.animation,
      this.appearance,
      this.stats,
      this.inventory,
    ])
      store.delete(id);
    this.player.delete(id);
  }
}
