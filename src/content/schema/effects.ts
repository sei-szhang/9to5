import { z } from "zod";
import { meterSchema } from "./common";

/** Effect vocabulary (doc 13 §4). */
export const effectSchema = z.union([
  z.strictObject({ ep: z.number() }),
  z.strictObject({ pp: z.number() }),
  z.strictObject({ meter: meterSchema, delta: z.number() }),
  z.strictObject({ setFlag: z.string().min(1) }),
  z.strictObject({ clearFlag: z.string().min(1) }),
  z.strictObject({ startQuest: z.string() }),
  z.strictObject({ failQuest: z.string() }),
  z.strictObject({ closeQuest: z.string() }),
  z.strictObject({ grantTalkingPoint: z.string() }),
  z.strictObject({ giveItem: z.string(), count: z.number().int().positive().optional() }),
  z.strictObject({ takeItem: z.string(), count: z.number().int().positive().optional() }),
  z.strictObject({ timeCost: z.number().nonnegative() }),
  z.strictObject({ sendEmail: z.string(), delayMinutes: z.number().nonnegative().optional() }),
]);

/** An effect. */
export type Effect = z.infer<typeof effectSchema>;

/** Effect list. */
export const effectsSchema = z.array(effectSchema);

/** Quest or training reward (doc 13 §4). */
export const rewardSchema = z.strictObject({
  ep: z.number().optional(),
  pp: z.number().optional(),
  choice: z.array(z.strictObject({ label: z.string().min(1), ep: z.number().optional(), pp: z.number().optional() })).optional(),
  tags: z.array(z.enum(["focus", "people"])).optional(),
  useQuality: z.boolean().optional(),
});

/** A reward. */
export type Reward = z.infer<typeof rewardSchema>;

const activity = z.enum(["water", "kitchen", "outToEat", "restroom", "training", "sitDown"]);

/** Skill and buff effects (doc 13 §12). */
export const skillEffectSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("moveSpeed"), multiplier: z.number().positive() }),
  z.strictObject({ type: z.literal("needDecay"), meter: meterSchema, multiplier: z.number().nonnegative() }),
  z.strictObject({ type: z.literal("activityDuration"), activity, multiplier: z.number().nonnegative() }),
  z.strictObject({ type: z.literal("delayerTimeCost"), multiplier: z.number().nonnegative() }),
  z.strictObject({ type: z.literal("delayerReward"), multiplier: z.number().nonnegative() }),
  z.strictObject({
    type: z.literal("rewardMultiplier"),
    tag: z.enum(["focus", "people", "any"]),
    currency: z.enum(["ep", "pp", "both"]),
    multiplier: z.number().nonnegative(),
  }),
  z.strictObject({ type: z.literal("challengeHints"), count: z.number().int().positive() }),
  z.strictObject({ type: z.literal("openAnswerFloor"), minOverall: z.number().min(0).max(5) }),
  z.strictObject({ type: z.literal("extraDeckSlot"), count: z.number().int().positive() }),
  z.strictObject({ type: z.literal("emailRate"), multiplier: z.number().nonnegative() }),
]);

/** A skill effect. */
export type SkillEffect = z.infer<typeof skillEffectSchema>;
