import { z } from "zod";
import { timeSchema } from "./common";

/** Condition vocabulary (doc 13 §3). Recursive through all/any/not. */
export const conditionSchema = z.union([
  z.strictObject({
    get all() {
      return z.array(conditionSchema);
    },
  }),
  z.strictObject({
    get any() {
      return z.array(conditionSchema);
    },
  }),
  z.strictObject({
    get not() {
      return conditionSchema;
    },
  }),
  z.strictObject({ flag: z.string().min(1) }),
  z.strictObject({ quest: z.string(), state: z.enum(["notStarted", "active", "completed", "failed", "closed"]) }),
  z.strictObject({ dayAtLeast: z.number().int() }),
  z.strictObject({ dayAtMost: z.number().int() }),
  z.strictObject({ timeAfter: timeSchema }),
  z.strictObject({ timeBefore: timeSchema }),
  z.strictObject({ epAtLeast: z.number() }),
  z.strictObject({ skill: z.string() }),
  z.strictObject({ item: z.string() }),
  z.strictObject({ talkingPoint: z.string() }),
  z.strictObject({ training: z.string(), state: z.enum(["notTaken", "passed", "failed"]) }),
]);

/** A condition. */
export type Condition = z.infer<typeof conditionSchema>;
