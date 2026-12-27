/**
 * Thought bubbles (SCR-854): what the player thinks when Reputation or social capital reaches a
 * mark, or when a minigame is left midway. The lines are in the characters file. Pure: no DOM.
 */
import type { SocialAxis } from "./social";

/** Reputation marks that set off a thought. */
export const REPUTATION_MARKS = [0, 25, 40, 60, 75, 100] as const;
/** Social capital marks that set off a thought. */
export const SOCIAL_MARKS = [-100, -75, -50, -25, -10, 10, 25, 50, 75, 100] as const;
/** Said after leaving a minigame when the file has no line for it. */
export const BREAK_THOUGHT = "Whew, I need a break.";

/** What the player thinks now and then on auto play; built in, so every world has them. */
export const AUTOPLAY_THOUGHTS: readonly string[] = [
  "Look at me, being productive on purpose.",
  "My legs seem to know where we're going.",
  "I've never been this organized. It's unsettling.",
  "Is this what a morning person feels like?",
  "I'd like to thank my autopilot for this promotion.",
  "Walking briskly, so nobody asks me anything.",
  "Note to self: I did not decide any of this.",
  "If anyone asks, this was all my idea.",
  "{inbox} zero. Who am I?",
  "I could get used to being carried by destiny.",
  "My calendar and I are finally on speaking terms.",
  "Somewhere, a coffee machine misses me.",
];

/** Lines by mark, as the file writes them ("-25": [...]). */
export type MarkLines = Readonly<Partial<Record<string, readonly string[] | undefined>>>;

/** The thoughts of a characters file, for everyone or for one character. */
export interface Thoughts {
  readonly break?: readonly string[] | undefined;
  readonly reputation?: MarkLines | undefined;
  readonly skill?: MarkLines | undefined;
  readonly vibe?: MarkLines | undefined;
  readonly power?: MarkLines | undefined;
  readonly rules?: MarkLines | undefined;
}

/** What a thought is about. */
export type ThoughtTopic = "reputation" | SocialAxis;

/** A mark a value has just reached or passed. */
export interface Mark {
  readonly topic: ThoughtTopic;
  readonly mark: number;
}

/**
 * The mark a move from `before` to `after` reaches or passes, the last one on the way; undefined
 * when there is none.
 */
export function markPassed(
  marks: readonly number[],
  before: number,
  after: number,
): number | undefined {
  if (after > before) return marks.filter((m) => m > before && m <= after).at(-1);
  if (after < before) return marks.find((m) => m < before && m >= after);
  return undefined;
}

/** How far a mark is from the middle of its scale, 0..100: the most extreme one is said. */
const intensity = ({ topic, mark }: Mark): number =>
  topic === "reputation" ? Math.abs(mark - 50) * 2 : Math.abs(mark);

/** The most intense of several marks. */
export function strongest(marks: readonly Mark[]): Mark | undefined {
  return [...marks].sort((a, b) => intensity(b) - intensity(a))[0];
}

/** Everyone's thoughts with a character's own in their place, mark by mark. */
export function mergeThoughts(all: Thoughts | undefined, own: Thoughts | undefined): Thoughts {
  const topic = (t: ThoughtTopic): MarkLines => ({ ...all?.[t], ...own?.[t] });
  return {
    break: own?.break ?? all?.break,
    reputation: topic("reputation"),
    skill: topic("skill"),
    vibe: topic("vibe"),
    power: topic("power"),
    rules: topic("rules"),
  };
}
