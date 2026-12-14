import { z } from "zod";
import { sourceRefsSchema, text } from "./common";
import { conditionSchema } from "./conditions";
import { effectsSchema } from "./effects";

const branch = z.strictObject({ next: z.string(), effects: effectsSchema.optional() });

/** Choice option (doc 13 §6). */
export const choiceOptionSchema = z.strictObject({
  text,
  when: conditionSchema.optional(),
  effects: effectsSchema.optional(),
  next: z.string(),
  hiddenIfUnmet: z.boolean().optional(),
});

/** Dialogue node (doc 13 §6). */
export const dialogueNodeSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("line"), speaker: z.string(), text, next: z.string() }),
  z.strictObject({ type: z.literal("choice"), prompt: z.string().optional(), options: z.array(choiceOptionSchema) }),
  z.strictObject({
    type: z.literal("open"),
    speaker: z.string(),
    prompt: text,
    rubric: z.string(),
    bands: z.array(z.strictObject({ min: z.number().min(0).max(5), next: z.string(), effects: effectsSchema.optional() })).min(1),
    fallbackChoices: z
      .array(z.strictObject({ text, quality: z.number().min(0).max(5), next: z.string().optional() }))
      .optional(),
  }),
  z.strictObject({
    type: z.literal("challenge"),
    challenge: z.string(),
    passThreshold: z.number().min(0).max(1).optional(),
    onPass: branch,
    onFail: branch,
  }),
  z.strictObject({ type: z.literal("effect"), effects: effectsSchema, next: z.string() }),
  z.strictObject({ type: z.literal("end"), outcome: z.enum(["success", "failure", "neutral"]).optional() }),
]);

/** Dialogue graph (doc 13 §6). */
export const dialogueSchema = z.strictObject({
  id: z.string(),
  start: z.string(),
  nodes: z.record(z.string(), dialogueNodeSchema),
  sourceRefs: sourceRefsSchema.optional(),
});

/** A dialogue node. */
export type DialogueNode = z.infer<typeof dialogueNodeSchema>;
/** A dialogue. */
export type Dialogue = z.infer<typeof dialogueSchema>;
