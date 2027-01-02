/** The shapes a built floor is described in. */
import type { Vec2 } from "../../core";

/** Floor slab materials (doc 07 §4). */
export type FloorMaterial = "base" | "office" | "conference" | "kitchen" | "restroom";

/** Box batches drawn with instancing. */
export type BoxKind =
  | "lintel"
  | "elevator-frame"
  | "elevator-panel"
  | "column"
  | "shaft"
  | "stair"
  /** Treads that descend from the landing (stairs down, D-106). */
  | "stair-down";

/** Procedural prop kinds (doc 07 §3). */
export type PropKind =
  | "desk"
  /** The player's computer station (issue #40), drawn apart from ordinary desks. */
  | "computer"
  | "printer"
  | "water"
  | "counter"
  | "fridge"
  | "restroom-sign"
  | "mail"
  | "recycling"
  | "sofa"
  | "elevator-doors"
  | "stairs-arrow"
  | "exit-sign"
  | "vending"
  | "cafe"
  /** Generic sign post for POI kinds without their own prop (issue #20). */
  | "marker";

/** A 3D position: plan x, height y, plan z. */
export type Vec3 = readonly [number, number, number];

/**
 * An oriented box: `position` is the center of its base, `size` is (length along its own x,
 * height, depth), `rotationY` turns its x axis onto the plan direction (Three.js convention).
 */
export interface BoxInstance {
  readonly position: Vec3;
  readonly size: Vec3;
  readonly rotationY: number;
}

/** One wall piece between door gaps; also the input of the cutaway (doc 07 §6). */
export interface WallPiece {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly thickness: number;
  readonly height: number;
  readonly exterior: boolean;
  /**
   * Whether each end is drawn extended by half the thickness so pieces meet at corners. Ends at a
   * door gap are not, or they would overlap the lintel and z-fight (SCR-031).
   */
  readonly extendA: boolean;
  readonly extendB: boolean;
  /**
   * Rooms the two faces look into: `[0]` on the left of a → b (the box's local +z face), `[1]` on
   * the right. Undefined for outside or unknown. Work Week finishes color each face (SCR-033).
   */
  readonly sides: readonly [string | undefined, string | undefined];
}

/** Triangulated plan polygon (x, z pairs) with triangle indices. */
export interface PlanMesh {
  readonly positions: Float32Array;
  readonly indices: Uint32Array;
}

/**
 * A door that opens and closes by itself (SCR-031, SCR-034): ordinary hinged doors. Elevator doors
 * are static open assemblies (SCR-037).
 */
export interface DynamicDoor {
  readonly door: PlanDoor;
  readonly kind: "hinged";
  /** Rooms on either side (ids), for hiding the contents of closed rooms. */
  readonly roomIds: readonly string[];
}

/** Size of a room sign (m). */
export const PLAQUE_SIZE_M = { width: 0.64, height: 0.36 } as const;

/** A room in one line: "101 · West Office", or just "Kitchen". */
export function roomLine(label: string | undefined, name: string | undefined): string {
  return [label, name].filter(Boolean).join(" · ");
}

/** Plain-data description of a floor's static geometry (doc 07 §2). No Three.js types. */
export interface GeometryDescription {
  readonly slabs: readonly (PlanMesh & {
    readonly material: FloorMaterial;
    readonly roomId: string;
    /** A closed room (not a corridor, lobby or open area): its contents hide while it is shut. */
    readonly enclosed: boolean;
    /** The floor seen through the room's window doors while it is shut (SCR-1131). */
    readonly views: readonly (readonly Vec2[])[];
  })[];
  readonly walls: readonly WallPiece[];
  readonly boxes: readonly { readonly kind: BoxKind; readonly instances: readonly BoxInstance[] }[];
  readonly props: readonly {
    readonly kind: PropKind;
    readonly position: Vec2;
    readonly rotationY: number;
    readonly roomId: string | undefined;
  }[];
  readonly doors: readonly DynamicDoor[];
  readonly plaques: readonly {
    readonly text: string;
    readonly subtext: string | undefined;
    readonly position: Vec3;
    readonly rotationY: number;
  }[];
  readonly decals: readonly PlanMesh[];
}

/** A door in plan meters. */
export interface PlanDoor {
  readonly id: string;
  readonly kind: "single" | "double" | "opening";
  readonly center: Vec2;
  readonly dir: Vec2;
  readonly normal: Vec2;
  readonly width: number;
  readonly leafLength: number;
  readonly swingSide: number;
  readonly hinge: "start" | "end" | undefined;
  readonly hostWallIds: readonly string[];
  /** Elevator connector of the car this door opens into (SCR-030). */
  readonly elevatorId: string | undefined;
  /** Has a window in its leaf (SCR-974). */
  readonly glazed: boolean;
  /** A door in the building's outer wall: the way out, open only for leaving work (SCR-2591). */
  readonly exterior: boolean;
}
