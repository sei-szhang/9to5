import { SOCIAL_AXES, SOCIAL_AXIS_INFO, type SocialAxis, type SocialRanges } from "./social";
import type { CoworkerPlacement, DialogueBank, DialoguePrompt, PeopleBank } from "./types";

/**
 * Personality types and what is tied to a person (SCR-670). A personality may name one social
 * capital and carry the point ranges; greetings, work talks and the AI chat manner come from the
 * personality unless the person has their own. Pure.
 */

/** One person of the people bank. */
export type Person = PeopleBank["people"][number];
/** One personality type of the people bank. */
export type Personality = PeopleBank["personalities"][number];

/** How a personality is shown: its label, and the color of its capital's bar when it has one. */
export interface PersonalityLook {
  readonly label: string;
  readonly color: string;
}

/** The label and color to draw for a type; grey and unnamed when unknown. */
export function personalityLook(p: Personality | undefined): PersonalityLook {
  return {
    label: p?.label ?? "",
    color: (p?.capital ? SOCIAL_AXIS_INFO[p.capital].color : p?.color) ?? "#888888",
  };
}

/** The person's preset ranges per axis: their own where given, else their personality's. */
export function socialPreset(
  person: Person | undefined,
  personality: Personality | undefined,
): Partial<SocialRanges> {
  const out: Partial<Record<SocialAxis, SocialRanges[SocialAxis]>> = {};
  for (const a of SOCIAL_AXES) {
    const rs = person?.socialCapital?.[a] ?? personality?.socialCapital?.[a];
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

/** The prompts that a coworker's day names (`promptId`); no other day may draw them (SCR-710). */
export function pinnedPromptIds(placements: readonly CoworkerPlacement[]): ReadonlySet<string> {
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
