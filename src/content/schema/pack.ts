import { z } from "zod";
import { roomSelectorSchema, sourceRefsSchema, sourceSchema, text, timeSchema } from "./common";
import { conditionSchema } from "./conditions";
import { dialogueSchema } from "./dialogue";
import { effectsSchema, rewardSchema, skillEffectSchema } from "./effects";
import { chainSchema, questSchema } from "./quests";

/** `format` of a content pack (doc 13 §1). */
export const CONTENT_PACK_FORMAT = "9to5-content-pack";

/** NPC (doc 13 §5). */
export const npcSchema = z.strictObject({
  id: z.string(),
  name: text,
  title: text,
  archetypes: z.array(z.enum(["quest-giver", "delayer", "vendor", "trainer", "lore"])).min(1),
  machine: z.boolean().optional(),
  appearance: z.strictObject({ bodyColor: z.string().optional(), accentColor: z.string().optional() }).optional(),
  home: z.union([
    z.strictObject({ marker: z.string().optional() }),
    z.strictObject({ auto: z.enum(["office", "workstation", "kitchen", "conference"]) }),
  ]),
  schedule: z
    .array(
      z.strictObject({
        from: timeSchema,
        to: timeSchema,
        state: z.enum(["home", "wander", "visit"]),
        route: z.enum(["corridors", "kitchens", "floor"]).optional(),
        poiKind: z.string().optional(),
      }),
    )
    .optional(),
  dialogue: z.strictObject({
    default: z.string(),
    variants: z.array(z.strictObject({ when: conditionSchema, dialogue: z.string() })).optional(),
  }),
  delayer: z
    .strictObject({ timeCostMinutes: z.number().nonnegative(), cooldownMinutes: z.number().nonnegative(), dialogue: z.string() })
    .optional(),
  shop: z
    .strictObject({
      items: z.array(z.strictObject({ item: z.string(), priceEP: z.number().nonnegative() })).optional(),
      skills: z.array(z.strictObject({ skill: z.string(), priceEP: z.number().nonnegative() })).optional(),
    })
    .optional(),
  trainer: z.strictObject({ trainings: z.array(z.string()) }).optional(),
  bio: z.string().optional(),
});

/** Email (doc 13 §8). */
export const emailSchema = z.strictObject({
  id: z.string(),
  from: text,
  subject: text,
  body: text,
  trigger: z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("briefing"), day: z.number().int() }),
    z.strictObject({ type: z.literal("scheduled"), day: z.number().int(), time: timeSchema }),
    z.strictObject({ type: z.literal("random"), weight: z.number(), when: conditionSchema.optional() }),
    z.strictObject({ type: z.literal("effect") }),
  ]),
  expiresAfterMinutes: z.number().positive().optional(),
  onArrive: effectsSchema.optional(),
  actions: z
    .array(z.strictObject({ label: text, effects: effectsSchema.optional(), dialogue: z.string().optional() }))
    .optional(),
  sourceRefs: sourceRefsSchema.optional(),
});

const testCase = z.strictObject({ args: z.array(z.unknown()), expected: z.unknown() });

/** Coding challenge (doc 13 §9). Format-specific fields are checked by the validator. */
export const challengeSchema = z.strictObject({
  id: z.string(),
  title: text,
  format: z.enum(["write", "predict", "bug"]),
  difficulty: z.enum(["easy", "medium"]),
  topics: z.array(z.string()),
  prompt: text,
  language: z.literal("javascript"),
  functionName: z.string().optional(),
  starterCode: z.string().optional(),
  tests: z.array(testCase).optional(),
  hiddenTests: z.array(testCase).optional(),
  solution: z.string().optional(),
  snippet: z.string().optional(),
  expectedOutput: z.string().optional(),
  choices: z.array(z.string()).optional(),
  bugLine: z.number().int().optional(),
  fixChoices: z.array(z.strictObject({ text, correct: z.boolean() })).optional(),
  hints: z.array(z.string()).optional(),
  explanation: text,
  sourceRefs: sourceRefsSchema,
});

/** Rubric for open answers (doc 13 §10). */
export const rubricSchema = z.strictObject({
  id: z.string(),
  question: text,
  criteria: z.array(z.strictObject({ id: text, description: text, weight: z.number().nonnegative() })),
  referenceAnswer: text,
  keyPoints: z.array(z.string()),
  calibration: z.array(z.strictObject({ answer: z.string(), expectedOverall: z.number().min(0).max(5) })).optional(),
  sourceRefs: sourceRefsSchema,
});

/** Training (doc 13 §11). */
export const trainingSchema = z.strictObject({
  id: z.string(),
  title: text,
  trainer: z.string(),
  room: roomSelectorSchema.optional(),
  durationMinutes: z.number().positive(),
  deadline: z.strictObject({ day: z.number().int(), time: timeSchema }),
  summary: text,
  quiz: z.array(
    z.strictObject({ question: text, options: z.array(text).min(2), correct: z.number().int(), explanation: text }),
  ),
  passPercent: z.number().min(0).max(100),
  reward: rewardSchema,
  onPass: effectsSchema.optional(),
  sourceRefs: sourceRefsSchema,
});

/** Skill (doc 13 §12). */
export const skillSchema = z.strictObject({
  id: z.string(),
  name: text,
  branch: z.enum(["efficiency", "craft", "people", "wellbeing"]),
  costEP: z.number(),
  description: text,
  effects: z.array(skillEffectSchema),
  excludes: z.array(z.string()).optional(),
  requires: z.array(z.string()).optional(),
  offerWeight: z.number().nonnegative().optional(),
});

/** Item (doc 13 §12). */
export const itemSchema = z.strictObject({
  id: z.string(),
  name: text,
  description: text,
  consumable: z.boolean(),
  effects: effectsSchema.optional(),
  buff: z.strictObject({ effect: skillEffectSchema, durationMinutes: z.number().positive() }).optional(),
  activity: z.enum(["water", "snack"]).optional(),
});

/** Talking point (doc 13 §12). */
export const talkingPointSchema = z.strictObject({
  id: z.string(),
  title: text,
  topics: z.array(z.string()),
  strength: z.number().int(),
  questions: z.array(
    z.discriminatedUnion("type", [
      z.strictObject({
        type: z.literal("choice"),
        asker: z.string().optional(),
        question: text,
        options: z.array(text).min(2),
        correct: z.number().int(),
        explanation: text,
      }),
      z.strictObject({ type: z.literal("open"), asker: z.string().optional(), question: text, rubric: z.string() }),
    ]),
  ),
  sourceRefs: sourceRefsSchema,
});

/** Presentation (doc 13 §12). */
export const presentationSchema = z.strictObject({
  day: z.number().int().min(1).max(5),
  time: timeSchema,
  room: roomSelectorSchema,
  slots: z.number().int().positive(),
  panel: z.array(z.string()).min(1),
  agendaTopics: z.array(z.string()),
  intro: text,
  missedPenaltyPP: z.number().nonnegative().optional(),
  latePenalty: z.strictObject({ minutesPerSlide: z.number().positive() }).optional(),
});

/**
 * Complete content pack (doc 13 §1). Strict at every level: unknown fields are rejected.
 * `balance` overrides doc 09 numbers by name (`GameBalance` is defined with `rules` in Phase 2; D-025).
 */
export const contentPackSchema = z.strictObject({
  format: z.literal(CONTENT_PACK_FORMAT),
  formatVersion: z.literal(1),
  id: z.string().regex(/^[a-z0-9-]+$/, { error: "pack id must be kebab-case" }),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, { error: "version must be semver" }),
  title: text,
  description: text,
  locale: z.literal("en-US"),
  company: z.strictObject({ name: text, tagline: z.string(), playerRole: text, playerTitle: text }),
  grades: z.array(z.strictObject({ grade: text, minPP: z.number() })).min(1),
  sources: z.array(sourceSchema).min(1),
  balance: z.record(z.string(), z.number()).optional(),
  npcs: z.array(npcSchema),
  dialogues: z.array(dialogueSchema),
  chains: z.array(chainSchema),
  quests: z.array(questSchema),
  emails: z.array(emailSchema),
  challenges: z.array(challengeSchema),
  rubrics: z.array(rubricSchema),
  trainings: z.array(trainingSchema),
  skills: z.array(skillSchema),
  items: z.array(itemSchema),
  talkingPoints: z.array(talkingPointSchema),
  presentations: z.strictObject({ statusReview: presentationSchema, final: presentationSchema }),
});

/** A content pack. */
export type ContentPack = z.infer<typeof contentPackSchema>;
/** NPC. */
export type Npc = z.infer<typeof npcSchema>;
/** Email. */
export type Email = z.infer<typeof emailSchema>;
/** Challenge. */
export type Challenge = z.infer<typeof challengeSchema>;
/** Rubric. */
export type Rubric = z.infer<typeof rubricSchema>;
/** Training. */
export type Training = z.infer<typeof trainingSchema>;
/** Skill. */
export type Skill = z.infer<typeof skillSchema>;
/** Item. */
export type Item = z.infer<typeof itemSchema>;
/** Talking point. */
export type TalkingPoint = z.infer<typeof talkingPointSchema>;
/** Presentation. */
export type Presentation = z.infer<typeof presentationSchema>;
/** Source. */
export type Source = z.infer<typeof sourceSchema>;
