import { z } from "zod";
import { finite, idSchema, POI_KINDS, ROOM_TYPES } from "../core";

/** `format` value of a structured floorplan spec (SCR-028). */
export const FLOORPLAN_FORMAT = "9to5-floorplan";
/** Current `version` of the floor-plan format. */
export const FLOORPLAN_VERSION = 1;

const positive = finite.refine((v) => v > 0, { error: "must be > 0" });
/** `[x, y]` in meters, building frame: origin at a building corner, x right, y down. */
const point = z.tuple([finite, finite]);
const polygon = z.array(point).min(3);
const note = z.string().max(400).optional();
/** Plan element ID: `fb-` (building-wide) or `f<n>-` (owned by floor n), globally unique. */
const planId = idSchema.regex(/^(?:fb|f[0-9]+)-\S+$/);
/** A connection endpoint: a space ID on the same floor, or `outside`. */
const endpoint = idSchema.regex(/^(?:outside|(?:fb|f[0-9]+)-\S+)$/);

const wall = z.strictObject({
  id: planId,
  points: z.array(point).min(2),
  kind: z.enum(["exterior", "interior"]).default("interior"),
  thicknessM: positive.optional(),
  note,
});

const space = z.strictObject({
  id: planId,
  kind: z.enum(["room", "corridor", "lobby", "open"]),
  polygon,
  label: z.string().max(40).optional(),
  name: z.string().min(1).max(120).regex(/\S/),
  type: z.enum(ROOM_TYPES).optional(),
  restricted: z.boolean().default(false),
  note,
});

const connection = z.strictObject({
  id: planId,
  kind: z.enum(["door", "double-door", "elevator-door", "opening"]),
  at: point,
  width: positive.meta({ exclusiveMinimum: 0 }),
  connects: z
    .tuple([endpoint, endpoint])
    .refine(([a, b]) => a !== b, { error: "must name two different ends" })
    .meta({ uniqueItems: true }),
  note,
});

const obstacle = z.strictObject({
  id: planId,
  kind: z.enum(["column", "shaft", "fixture", "other"]),
  polygon,
  note,
});

const voidArea = z.strictObject({
  id: planId,
  polygon,
  label: z.string().max(80).optional(),
  note,
});

const poi = z.strictObject({
  id: planId,
  kind: z.enum(POI_KINDS),
  at: point,
  space: planId.optional(),
  note,
});

const floor = z.strictObject({
  id: planId,
  name: z.string().min(1).max(80),
  level: z.number().int(),
  elevationM: finite.optional(),
  wallHeightM: positive.optional(),
  walls: z.array(wall),
  spaces: z.array(space),
  connections: z.array(connection),
  obstacles: z.array(obstacle).default([]),
  voids: z.array(voidArea).default([]),
  pois: z.array(poi).default([]),
});

const connector = z.strictObject({
  id: planId,
  kind: z.enum(["stairs", "elevator"]),
  name: z.string().min(1).max(80),
  stops: z
    .array(z.strictObject({ floor: planId, at: point }))
    .min(2)
    .meta({ uniqueItems: true }),
  note,
});

const start = z.strictObject({
  floor: planId,
  at: point,
  name: z.string().max(80).optional(),
});

/** Schema of a `9to5-floorplan` v1 file. Strict: unknown fields are problems, not ignored. */
export const floorPlanSchema = z.strictObject({
  format: z.literal(FLOORPLAN_FORMAT),
  version: z.literal(FLOORPLAN_VERSION),
  building: z.strictObject({
    id: planId.optional(),
    name: z.string().min(1).max(120),
    units: z.literal("m").default("m"),
    scale: z.strictObject({
      method: z.enum(["dimension", "scale-bar", "cad", "known-measurement", "door-width"]),
      estimated: z.boolean(),
      notes: z.string().max(400).optional(),
    }),
    wallHeightM: positive.optional(),
    floorToFloorM: positive.optional(),
  }),
  floors: z.array(floor).min(1),
  connectors: z.array(connector).default([]),
  starts: z.array(start).min(1),
  uncertain: z.array(z.string().max(400)).default([]),
});

/** A parsed floorplan spec. */
export type FloorPlan = z.infer<typeof floorPlanSchema>;
/** One floor of a floorplan spec. */
export type PlanFloor = FloorPlan["floors"][number];
/** A walkable space (room, corridor, lobby, open area). */
export type PlanSpace = PlanFloor["spaces"][number];
/** A door or opening between two spaces. */
export type PlanConnection = PlanFloor["connections"][number];
/** `connects` value for a door to the outside of the building. */
export const OUTSIDE = "outside";
