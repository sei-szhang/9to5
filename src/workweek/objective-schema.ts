import { z } from "zod";
import { SOCIAL_AXES, SOCIAL_MAX, SOCIAL_MIN } from "./social";

/**
 * The daily objectives and starting values of a scenario (SCR-530, docs/spec/04-world-format.md), part
 * of the scenarios file. Every part is optional: a scenario without them plays as before.
 */

/** The authored difficulty ratings of a scenario. */
export const DIFFICULTIES = ["easy", "medium", "hard", "extreme"] as const;

const DAYS = ["mon", "tue", "wed", "thu", "fri"] as const;
const id = z.string().min(1);
const social = z.number().int().min(SOCIAL_MIN).max(SOCIAL_MAX);

/** The fields of each kind of goal. */
const KINDS = {
  /** PP earned on that day. */
  pp: { kind: z.literal("pp"), min: z.number().int().min(1) },
  /** A task finished by the end of that day (on that day or earlier). */
  task: { kind: z.literal("task"), taskId: id },
  /** Every task of an epic finished by the end of that day. */
  epic: { kind: z.literal("epic"), epicId: id },
  /** Reputation at the end of the day. */
  reputation: { kind: z.literal("reputation"), min: z.number().min(0) },
  /** Collectibles the run has picked up by the end of the day. */
  collectibles: { kind: z.literal("collectibles"), min: z.number().int().min(1) },
  /** Today's games of objects in rooms finished (practice does not count). */
  games: { kind: z.literal("games"), min: z.number().int().min(1) },
  /** One social capital axis at the end of the day. */
  social: { kind: z.literal("social"), axis: z.enum(SOCIAL_AXES), min: social },
  /** One social capital axis at the low end: at or below `max` at the end of the day. */
  socialLow: { kind: z.literal("social-low"), axis: z.enum(SOCIAL_AXES), max: social },
} as const;

const goal = z.discriminatedUnion("kind", [
  z.strictObject(KINDS.pp),
  z.strictObject(KINDS.task),
  z.strictObject(KINDS.epic),
  z.strictObject(KINDS.reputation),
  z.strictObject(KINDS.social),
  z.strictObject(KINDS.socialLow),
  z.strictObject(KINDS.collectibles),
  z.strictObject(KINDS.games),
]);

/** The EP a met bonus goal pays. */
const ep = z.number().int().min(1).max(100);
const bonusGoal = z.discriminatedUnion("kind", [
  z.strictObject({ ...KINDS.pp, ep }),
  z.strictObject({ ...KINDS.task, ep }),
  z.strictObject({ ...KINDS.epic, ep }),
  z.strictObject({ ...KINDS.reputation, ep }),
  z.strictObject({ ...KINDS.social, ep }),
  z.strictObject({ ...KINDS.socialLow, ep }),
  z.strictObject({ ...KINDS.collectibles, ep }),
  z.strictObject({ ...KINDS.games, ep }),
]);

/** A rule the whole day has to keep; breaking it fails the day. */
const limit = z.discriminatedUnion("kind", [
  /** Reputation never drops below `min` during the day. */
  z.strictObject({ kind: z.literal("reputation-floor"), min: z.number().min(0) }),
  /** Help is used at most `max` times that day (0 = no Help). */
  z.strictObject({ kind: z.literal("help"), max: z.number().int().min(0) }),
]);

const day = z
  .strictObject({
    day: z.enum(DAYS),
    /** What the day asks for. */
    goals: z.array(goal).max(6).default([]),
    /** "Choose your path": how many of `goals` must be met; all of them when left out. */
    pick: z.number().int().min(1).optional(),
    /** Optional, harder goals that pay extra EP. */
    bonus: z.array(bonusGoal).max(4).default([]),
    /** One line about the next day, shown with this day's results. */
    teaser: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .optional()
      .describe(
        "One short line about the next day, shown with this day's results once the day is passed, to make the player want to play on. Spoil nothing. Not shown after the last day.",
      ),
    /** Rules to keep all day. */
    limits: z.array(limit).max(4).default([]),
    /** A notice at this time of day when the player is behind. */
    checkIn: z
      .strictObject({
        at: z.string().regex(/^(09|1[0-6]):[0-5]\d$/, "must be a time from 09:00 to 16:59"),
      })
      .optional(),
    /**
     * Leaving work early (SCR-571): once the day's objectives are met and `tasks` are finished, the
     * starting point offers to end the day. With `auto` the day ends by itself instead, once the player
     * has closed what was open (SCR-1972).
     */
    goHome: z
      .strictObject({ tasks: z.array(id).min(1).optional(), auto: z.boolean().optional() })
      .optional(),
  })
  .refine((d) => d.goals.length + d.bonus.length + d.limits.length > 0, {
    error: "A day needs a goal, a bonus goal or a limit; leave the day out otherwise.",
  })
  .refine((d) => !d.goHome?.auto || d.goals.length + (d.goHome.tasks?.length ?? 0) > 0, {
    error: "A day that ends by itself needs a goal or a task to finish.",
    path: ["goHome"],
  })
  .refine((d) => d.pick === undefined || d.pick <= d.goals.length, {
    error: "pick is more than the number of goals.",
    path: ["pick"],
  });

/** `objectives` of a scenario: at most one entry per weekday. */
export const objectiveDays = z
  .array(day)
  .refine((days) => new Set(days.map((d) => d.day)).size === days.length, {
    error: "Each day may appear once.",
  });

/** `start` of a scenario: values the run starts with. */
export const startValues = z.strictObject({
  reputation: z.number().min(0).optional(),
  social: z
    .strictObject({
      skill: social.optional(),
      vibe: social.optional(),
      power: social.optional(),
      rules: social.optional(),
    })
    .optional(),
});

/** `carryOver` of a scenario: part of a day's PP above its goal comes off the next day's goal. */
export const carryOver = z.strictObject({
  /** The share of the extra PP that carries over. */
  percent: z.number().int().min(1).max(100),
  /** The most PP that can carry over. */
  max: z.number().int().min(1),
});

/** One day's objectives. */
export type ObjectiveDay = z.infer<typeof day>;
/** One goal of a day. */
export type Goal = z.infer<typeof goal>;
/** A goal that is optional and pays EP. */
export type BonusGoal = z.infer<typeof bonusGoal>;
/** A rule to keep all day. */
export type Limit = z.infer<typeof limit>;
/** Values a run starts with. */
export type StartValues = z.infer<typeof startValues>;
/** How PP carries over to the next day. */
export type CarryOver = z.infer<typeof carryOver>;
/** An authored difficulty rating. */
export type Difficulty = (typeof DIFFICULTIES)[number];
