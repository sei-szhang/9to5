import { z } from "zod";
import { POI_KINDS, ROOM_TYPES } from "../../core";

/** "HH:MM" game time. The 09:00–17:00 range is checked by the validator, like the reference. */
export const timeSchema = z.string().regex(/^\d{2}:\d{2}$/, { error: "time must be HH:MM" });

/** Need meters (doc 09 §5). */
export const METERS = ["thirst", "hunger", "bladder", "happiness"] as const;
/** Meter name. */
export type Meter = (typeof METERS)[number];
/** Zod enum of meters. */
export const meterSchema = z.enum(METERS);

/** Non-empty string. */
export const text = z.string().min(1);

/** Room selector resolved against the building at run time (doc 13 §7). */
export const roomSelectorSchema = z.strictObject({
  roomType: z.array(z.enum(ROOM_TYPES)).optional(),
  bookable: z.boolean().optional(),
  minAreaM2: z.number().nonnegative().optional(),
  marker: z.string().optional(),
  prefer: z.enum(["near", "far", "random"]).optional(),
  bind: z.string().optional(),
});

/** POI selector (doc 13 §7). */
export const poiSelectorSchema = z.strictObject({
  poiKind: z.array(z.enum(POI_KINDS)).min(1),
  prefer: z.enum(["near", "far", "random"]).optional(),
});

/** Room selector. */
export type RoomSelector = z.infer<typeof roomSelectorSchema>;
/** POI selector. */
export type PoiSelector = z.infer<typeof poiSelectorSchema>;

/** Source citation (doc 13 §1). */
export const sourceSchema = z.strictObject({
  id: text,
  title: text,
  kind: z.enum(["generic", "document"]),
  reference: z.string().optional(),
});

/** References to sources; required non-empty on learning items (checked by the validator). */
export const sourceRefsSchema = z.array(z.string());
