import { z } from "zod";
import { poiSelectorSchema, roomSelectorSchema, sourceRefsSchema, text, timeSchema } from "./common";
import { conditionSchema } from "./conditions";
import { effectsSchema, rewardSchema } from "./effects";

/** Quest objective (doc 13 §7). */
export const objectiveSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("goTo"), room: roomSelectorSchema, label: z.string().optional() }),
  z.strictObject({ type: z.literal("talkTo"), npc: z.string(), dialogue: z.string() }),
  z.strictObject({
    type: z.literal("deliver"),
    item: text,
    from: z.union([poiSelectorSchema, roomSelectorSchema]),
    to: z.union([roomSelectorSchema, z.strictObject({ npc: z.string() })]),
  }),
  z.strictObject({ type: z.literal("useComputer"), dialogue: z.string() }),
  z.strictObject({ type: z.literal("challenge"), challenge: z.string(), at: z.enum(["computer", "anywhere"]) }),
  z.strictObject({ type: z.literal("training"), training: z.string() }),
  z.strictObject({ type: z.literal("wait"), at: roomSelectorSchema, from: timeSchema.optional(), until: timeSchema }),
]);

/** Chain of quests on one topic (doc 13 §7). */
export const chainSchema = z.strictObject({
  id: z.string(),
  title: text,
  topic: text,
  quests: z.array(z.string()),
});

/** Quest (doc 13 §7). */
export const questSchema = z.strictObject({
  id: z.string(),
  chain: z.string(),
  title: text,
  summary: text,
  giver: z.string(),
  objectives: z.array(objectiveSchema).min(1),
  deadline: z
    .strictObject({ day: z.union([z.number().int(), z.literal("same"), z.literal("next")]), time: timeSchema })
    .optional(),
  reward: rewardSchema,
  onComplete: effectsSchema.optional(),
  onFail: effectsSchema.optional(),
  next: z.union([z.string(), z.array(z.strictObject({ when: conditionSchema, quest: z.string() }))]).optional(),
  closes: z.array(z.string()).optional(),
  sourceRefs: sourceRefsSchema.optional(),
});

/** Quest objective. */
export type Objective = z.infer<typeof objectiveSchema>;
/** Chain. */
export type Chain = z.infer<typeof chainSchema>;
/** Quest. */
export type Quest = z.infer<typeof questSchema>;
