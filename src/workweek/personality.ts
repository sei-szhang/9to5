import {
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  type CapitalLead,
  type SocialAxis,
  type SocialQuestion,
  type SocialRanges,
} from "./social";
import type { ColleaguePlacement, DialogueBank, DialoguePrompt, PeopleBank } from "./types";

/**
 * Personality types and what is tied to a person (SCR-670, SCR-750). A type stands for one social
 * capital, a pair of them or none, and may carry the point ranges; greetings, work talks and the AI
 * chat manner come from the personality unless the person has their own. Pure.
 */

/** One person of the people bank. */
export type Person = PeopleBank["people"][number];
/** One personality type of the people bank. */
export type Personality = PeopleBank["personalities"][number];

/** How a personality is shown: its label and the colors of its capitals' bars. */
export interface PersonalityLook {
  readonly label: string;
  readonly color: string;
  /** A pair type's second color. */
  readonly color2?: string;
  /** What the type stands for (empty: neutral); absent for a type from before capitals. */
  readonly capitals?: readonly SocialAxis[];
}

/** Grey of a neutral type, and of a type that says nothing about its color. */
export const NEUTRAL_COLOR = "#888888";

/**
 * The capitals a type stands for, in the order of the bars: one, two or none (neutral). Undefined
 * for a type from before capitals, which has its own color.
 */
export function capitalsOf(p: Personality | undefined): readonly SocialAxis[] | undefined {
  const named = p?.capital !== undefined ? [p.capital] : p?.capitals;
  return named && SOCIAL_AXES.filter((a) => named.includes(a));
}

/** The label and colors to draw for a type; grey and unnamed when unknown. */
export function personalityLook(p: Personality | undefined): PersonalityLook {
  const label = p?.label ?? "";
  const capitals = capitalsOf(p);
  if (!capitals) return { label, color: p?.color ?? NEUTRAL_COLOR };
  const [first, second] = capitals.map((a) => SOCIAL_AXIS_INFO[a].color);
  return {
    label,
    color: first ?? NEUTRAL_COLOR,
    ...(second ? { color2: second } : {}),
    capitals,
  };
}

/** A CSS background for a type's swatch: split in two for a pair. */
export function swatchBackground(look: PersonalityLook): string {
  return look.color2 ? `linear-gradient(90deg, ${look.color} 50%, ${look.color2} 50%)` : look.color;
}

/** Default range per capital of a single type, a pair type and (on all four) a neutral type. */
export const TYPE_RANGES = {
  single: { min: 6, max: 9 },
  pair: { min: 4, max: 6 },
  neutral: { min: 1, max: 3 },
} as const;

/** The same for questions whose answers name a result: the good, okay and poor range (SCR-800). */
export const RESULT_RANGES = {
  single: [
    { min: 7, max: 10 },
    { min: 2, max: 4 },
    { min: -6, max: -3 },
  ],
  pair: [
    { min: 5, max: 7 },
    { min: 1, max: 3 },
    { min: -4, max: -2 },
  ],
  neutral: [
    { min: 2, max: 4 },
    { min: 0, max: 1 },
    { min: -2, max: -1 },
  ],
} as const;

/**
 * A type's ranges: the ones it carries, else the defaults for its capitals. `byResult` takes the
 * defaults for a question whose answers name a result.
 */
export function typeRanges(
  p: Personality | undefined,
  byResult = false,
): Partial<SocialRanges> | undefined {
  if (p?.socialCapital) return p.socialCapital;
  const capitals = capitalsOf(p);
  if (!capitals) return undefined;
  const kind = capitals.length === 0 ? "neutral" : capitals.length === 1 ? "single" : "pair";
  const range = TYPE_RANGES[kind];
  const ranges = byResult ? RESULT_RANGES[kind] : [range, range, range];
  const axes = capitals.length === 0 ? SOCIAL_AXES : capitals;
  return Object.fromEntries(axes.map((a) => [a, ranges]));
}

/** The person's preset ranges per axis: their own where given, else their personality's. */
export function socialPreset(
  person: Person | undefined,
  personality: Personality | undefined,
  byResult = false,
): Partial<SocialRanges> {
  const out: Partial<Record<SocialAxis, SocialRanges[SocialAxis]>> = {};
  const type = typeRanges(personality, byResult);
  for (const a of SOCIAL_AXES) {
    const rs = person?.socialCapital?.[a] ?? type?.[a];
    if (rs) out[a] = rs;
  }
  return out;
}

/** The person's own entries when there are any, else the ones of their personality. */
function ownElseType<T extends { readonly personId?: string; readonly personalityId?: string }>(
  items: readonly T[],
  person: Person | undefined,
): T[] {
  if (!person) return [];
  const own = items.filter((x) => x.personId === person.id);
  return own.length > 0 ? own : items.filter((x) => x.personalityId === person.personalityId);
}

/** The greeting pools this person draws from. */
export function greetingPoolsFor(
  bank: DialogueBank,
  person: Person | undefined,
): DialogueBank["linePools"][number][] {
  return ownElseType(
    bank.linePools.filter((p) => p.use === "greeting"),
    person,
  );
}

/** The work-talk prompts this person draws from. */
export function workPromptsFor(
  prompts: readonly DialoguePrompt[],
  person: Person | undefined,
): DialoguePrompt[] {
  return ownElseType(prompts, person);
}

/** The social questions this person asks: their own, else their type's, else the ones for anyone. */
export function socialQuestionsFor(
  questions: readonly SocialQuestion[],
  person: Person | undefined,
): readonly SocialQuestion[] {
  const named = ownElseType(questions, person);
  if (named.length > 0) return named;
  return questions.filter((q) => q.personId === undefined && q.personalityId === undefined);
}

/** The prompts that a colleague's day names (`promptId`); no other day may draw them (SCR-710). */
export function pinnedPromptIds(placements: readonly ColleaguePlacement[]): ReadonlySet<string> {
  return new Set(
    placements.flatMap((c) =>
      c.days.flatMap((d) =>
        d.offer?.type === "conversation" && d.offer.promptId !== undefined
          ? [d.offer.promptId]
          : [],
      ),
    ),
  );
}

/** The player's color: the leading capital's, or a neutral type's grey (SCR-977). */
export function leadColor(lead: CapitalLead | undefined): string {
  return lead?.top ? SOCIAL_AXIS_INFO[lead.top].color : NEUTRAL_COLOR;
}
