import { z } from "zod";
import { finite, idSchema, isoDateTime, vec2Schema } from "./primitives";

/** Current `SaveGame` schema version (doc 03 §5a). */
export const SAVE_SCHEMA_VERSION = 1;

/** Save slots: one autosave and six manual slots. */
export const SAVE_SLOTS = ["auto", "m1", "m2", "m3", "m4", "m5", "m6"] as const;

/** Save slot name. */
export type SaveSlot = (typeof SAVE_SLOTS)[number];

const meter = z.enum(["thirst", "hunger", "bladder", "happiness"]);

/** Complete run state for Phase 2 (`SaveGame`). Validated in Phase 1 so storage is ready. */
export const saveGameSchema = z.strictObject({
  schemaVersion: z.literal(SAVE_SCHEMA_VERSION),
  slot: z.enum(SAVE_SLOTS),
  savedAt: isoDateTime,
  label: z.string().max(120),
  buildingId: idSchema,
  buildingUpdatedAt: isoDateTime,
  pack: z.strictObject({ id: idSchema, version: z.string().min(1) }),
  seed: z.number().int(),
  rngState: z.array(z.number().int()),
  day: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  gameMinute: finite,
  player: z.strictObject({
    floorId: idSchema,
    pos: vec2Schema,
    facing: finite,
    startDeskIndex: z.number().int().nonnegative(),
  }),
  meters: z.record(meter, finite),
  ep: finite,
  pp: finite,
  skills: z.array(idSchema),
  items: z.record(z.string(), z.number().int().nonnegative()),
  buffs: z.array(
    z.strictObject({ effect: z.unknown(), untilMinute: finite, day: z.number().int() }),
  ),
  talkingPoints: z.array(idSchema),
  quests: z.record(
    z.string(),
    z.strictObject({
      state: z.string(),
      objectiveIndex: z.number().int().nonnegative(),
      boundRooms: z.record(z.string(), z.string()),
      startedAt: finite.optional(),
    }),
  ),
  flags: z.array(z.string()),
  trainings: z.record(
    z.string(),
    z.strictObject({ state: z.enum(["notTaken", "passed", "failed"]), score: finite.optional() }),
  ),
  inbox: z.array(
    z.strictObject({
      emailId: idSchema,
      arrivedAt: finite,
      read: z.boolean(),
      actedOn: z.string().optional(),
    }),
  ),
  npcs: z.record(
    z.string(),
    z.strictObject({
      floorId: idSchema,
      pos: vec2Schema,
      state: z.string(),
      cooldownUntil: finite.optional(),
    }),
  ),
  history: z.array(
    z.strictObject({
      day: z.number().int(),
      minute: finite,
      event: z.string(),
      ep: finite.optional(),
      pp: finite.optional(),
    }),
  ),
  dailyOffers: z.record(z.string(), z.array(idSchema)),
});

/** Saved run. */
export type SaveGame = z.infer<typeof saveGameSchema>;

/** Short description of a save shown in the slot list. */
export interface SaveSummary {
  readonly slot: SaveSlot;
  readonly label: string;
  readonly savedAt: string;
  readonly buildingId: string;
}
