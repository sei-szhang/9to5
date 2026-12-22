import type { Rng } from "../core";

/**
 * Social capital (round-3 item 37, SCR-090): four axes the player builds up in a run by talking
 * to coworkers. Each runs from -100 to +100 and starts at 0. An award moves every axis by up to
 * {@link SOCIAL_DELTA_MAX} points. There are two sources. "Test social interaction" (SCR-160):
 * the coworker asks a question from the social question bank and the chosen answer rolls from one
 * of their three preset ranges per axis, at most {@link SOCIAL_AWARD_CAP} times per run. With an
 * LLM connected, one scored chat per coworker per day counts as well (SCR-671), at
 * {@link AI_CHAT_AWARD_FACTOR} of its points. Pure: no DOM.
 */

export const SOCIAL_AXES = ["competence", "warmth", "assertiveness", "conventionality"] as const;
/** One of the four social capital axes. */
export type SocialAxis = (typeof SOCIAL_AXES)[number];

/** A value per axis (totals, or one award's deltas). */
export type SocialScores = Readonly<Record<SocialAxis, number>>;

/** An inclusive range of whole deltas, each end within {@link SOCIAL_DELTA_MAX}. */
export interface SocialRange {
  readonly min: number;
  readonly max: number;
}

/** Three ranges per axis: award 1 rolls from the first, award 2 the second, award 3 the third. */
export type SocialRanges = Readonly<Record<SocialAxis, readonly SocialRange[]>>;

/** Lowest total of an axis. */
export const SOCIAL_MIN = -100;
/** Highest total of an axis. */
export const SOCIAL_MAX = 100;
/** Largest delta of one award on one axis. */
export const SOCIAL_DELTA_MAX = 10;
/** "Test social interaction" awards a coworker gives per run (per run, not per day). */
export const SOCIAL_AWARD_CAP = 3;
/**
 * Share of a scored AI chat's points that counts (SCR-671): about half an offline question, so
 * players without an AI model are not left behind. Change this one value to retune it.
 */
export const AI_CHAT_AWARD_FACTOR = 0.5;
/** Range used for a coworker the people bank gives no preset ranges. */
export const DEFAULT_SOCIAL_RANGE: SocialRange = { min: -1, max: 1 };

/** How each axis is shown: name, the poles, a short HUD label and its color. */
export const SOCIAL_AXIS_INFO: Readonly<
  Record<
    SocialAxis,
    {
      readonly label: string;
      readonly short: string;
      readonly theme: string;
      readonly low: string;
      readonly high: string;
      readonly color: string;
    }
  >
> = {
  competence: {
    label: "Competence",
    short: "Skill",
    theme: "skill",
    low: "clueless",
    high: "capable",
    color: "#3B82C4",
  },
  warmth: {
    label: "Warmth",
    short: "Vibe",
    theme: "vibe",
    low: "cold",
    high: "friendly",
    color: "#E07A3F",
  },
  assertiveness: {
    label: "Assertiveness",
    short: "Power",
    theme: "power",
    low: "deferential",
    high: "dominant",
    color: "#B5418A",
  },
  conventionality: {
    label: "Conventionality",
    short: "Rules",
    theme: "rules",
    low: "rebel",
    high: "corporate",
    color: "#4E9A5B",
  },
};

/** All axes at 0. */
export function zeroScores(): Record<SocialAxis, number> {
  return { competence: 0, warmth: 0, assertiveness: 0, conventionality: 0 };
}

/** `v` rounded and clamped to `lo`..`hi`. */
function clampInt(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

/** The totals after adding `delta`, each axis clamped to -100..100. */
export function addScores(total: SocialScores, delta: SocialScores): Record<SocialAxis, number> {
  const out = zeroScores();
  for (const a of SOCIAL_AXES) out[a] = clampInt(total[a] + delta[a], SOCIAL_MIN, SOCIAL_MAX);
  return out;
}

/** The person's ranges, three per axis; missing ones take {@link DEFAULT_SOCIAL_RANGE}. */
export function presetRanges(preset: Partial<SocialRanges> | undefined): SocialRanges {
  const out = {} as Record<SocialAxis, SocialRange[]>;
  for (const a of SOCIAL_AXES) {
    const given = preset?.[a] ?? [];
    out[a] = Array.from({ length: SOCIAL_AWARD_CAP }, (_, i) => given[i] ?? DEFAULT_SOCIAL_RANGE);
  }
  return out;
}

/** The ranges award number `index` (0-based) rolls from, one per axis. */
export function rangesFor(ranges: SocialRanges, index: number): Record<SocialAxis, SocialRange> {
  const i = Math.max(0, Math.min(SOCIAL_AWARD_CAP - 1, index));
  const out = {} as Record<SocialAxis, SocialRange>;
  for (const a of SOCIAL_AXES) out[a] = ranges[a][i] ?? DEFAULT_SOCIAL_RANGE;
  return out;
}

/** One whole delta per axis, uniformly from each range (ends included, clamped to the largest delta). */
export function rollScores(
  ranges: Readonly<Record<SocialAxis, SocialRange>>,
  rng: Rng,
): SocialScores {
  const out = zeroScores();
  for (const a of SOCIAL_AXES) {
    const lo = clampInt(
      Math.min(ranges[a].min, ranges[a].max),
      -SOCIAL_DELTA_MAX,
      SOCIAL_DELTA_MAX,
    );
    const hi = clampInt(
      Math.max(ranges[a].min, ranges[a].max),
      -SOCIAL_DELTA_MAX,
      SOCIAL_DELTA_MAX,
    );
    out[a] = rng.int(lo, hi);
  }
  return out;
}

/** "+2" / "-1" / "0". */
export function signed(n: number): string {
  return n > 0 ? `+${String(n)}` : String(n);
}

/** "-1..+2" for a range. */
export function rangeText(r: SocialRange): string {
  return r.min === r.max ? signed(r.min) : `${signed(r.min)}..${signed(r.max)}`;
}

/**
 * The scorer's reply as deltas, or undefined when it is not a JSON object with exactly the four
 * axes as whole numbers within {@link SOCIAL_DELTA_MAX}. A reply wrapped in a code fence or with text around the object is
 * accepted (models add them); anything else, including extra keys, is rejected.
 */
export function parseScores(reply: string): SocialScores | undefined {
  const start = reply.indexOf("{");
  const end = reply.lastIndexOf("}");
  if (start < 0 || end <= start) return undefined;
  let doc: unknown;
  try {
    doc = JSON.parse(reply.slice(start, end + 1));
  } catch {
    return undefined;
  }
  if (typeof doc !== "object" || doc === null || Array.isArray(doc)) return undefined;
  const obj = doc as Record<string, unknown>;
  if (Object.keys(obj).length !== SOCIAL_AXES.length) return undefined;
  const out = zeroScores();
  for (const a of SOCIAL_AXES) {
    const v = obj[a];
    if (typeof v !== "number" || !Number.isInteger(v) || Math.abs(v) > SOCIAL_DELTA_MAX) {
      return undefined;
    }
    out[a] = v;
  }
  return out;
}

/** True when every axis is 0 (the scorer found nothing to judge). */
export function isNeutral(s: SocialScores): boolean {
  return SOCIAL_AXES.every((a) => s[a] === 0);
}

/** Lower-case words of a message, for the repeat check. */
function words(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9' ]+/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1),
  );
}

/** Word overlap (Jaccard) at or above which a message counts as a repeat. */
export const REPEAT_SIMILARITY = 0.6;

/**
 * True when `text` says nearly the same as one of `earlier` (word overlap at least
 * {@link REPEAT_SIMILARITY}): the anti-spam guard that runs before any LLM call, so pasting the
 * same compliment again scores nothing and uses no award.
 */
export function isRepeat(text: string, earlier: readonly string[]): boolean {
  const a = words(text);
  if (a.size === 0) return true;
  return earlier.some((e) => {
    const b = words(e);
    let both = 0;
    for (const w of a) if (b.has(w)) both += 1;
    const union = a.size + b.size - both;
    return union > 0 && both / union >= REPEAT_SIMILARITY;
  });
}

/**
 * Anti-halo guard on an LLM award: when every axis came out positive, the smallest one is cut to
 * 0, so a single pleasant message never lifts all four (prompts alone did not stop it reliably).
 */
export function dampenHalo(s: SocialScores): SocialScores {
  if (!SOCIAL_AXES.every((a) => s[a] > 0)) return s;
  const lowest = SOCIAL_AXES.reduce((m, a) => (s[a] < s[m] ? a : m), SOCIAL_AXES[0]);
  return { ...s, [lowest]: 0 };
}

/**
 * The scorer's points held within a type's ranges: no gain above an axis's highest preset and no
 * loss below its lowest. An axis scored 0 stays 0, and one without ranges is left as it is.
 */
export function boundScores(s: SocialScores, preset: Partial<SocialRanges>): SocialScores {
  const out = zeroScores();
  for (const a of SOCIAL_AXES) {
    const rs = preset[a];
    out[a] = rs?.length
      ? clampInt(s[a], Math.min(0, ...rs.map((r) => r.min)), Math.max(0, ...rs.map((r) => r.max)))
      : s[a];
  }
  return out;
}

/** An AI chat's points scaled by {@link AI_CHAT_AWARD_FACTOR}, halves rounded away from zero. */
export function scaleChatScores(s: SocialScores): SocialScores {
  const out = zeroScores();
  for (const a of SOCIAL_AXES)
    out[a] = Math.sign(s[a]) * Math.round(Math.abs(s[a]) * AI_CHAT_AWARD_FACTOR);
  return out;
}

/** One award, as the run keeps it. */
export interface SocialAward {
  readonly coworkerId: string;
  /** 0-based weekday and week minute it was earned. */
  readonly day: number;
  readonly minute: number;
  /** "llm": scored chat message; "test": rolled by "Test social interaction". */
  readonly source: "llm" | "test";
  readonly scores: SocialScores;
  /** For a test roll, the ranges it rolled from. */
  readonly ranges?: Readonly<Record<SocialAxis, SocialRange>>;
  /** For a test roll, the question asked and the answer chosen (SCR-160). */
  readonly question?: { readonly id: string; readonly answerId: string };
  /** For an LLM award, the player's message it scored. */
  readonly text?: string;
}

/**
 * The span of each axis the people bank gives ranges for ("0..+3"), for the LLM scorer: what this
 * person tends to reward or punish. Axes without preset ranges are left out.
 */
export function leaningsOf(
  preset: Partial<SocialRanges> | undefined,
): Partial<Record<SocialAxis, string>> {
  const out: Partial<Record<SocialAxis, string>> = {};
  for (const a of SOCIAL_AXES) {
    const rs = preset?.[a];
    if (!rs?.length) continue;
    out[a] = rangeText({
      min: Math.min(...rs.map((r) => r.min)),
      max: Math.max(...rs.map((r) => r.max)),
    });
  }
  return out;
}

/** How well an answer lands, in the order of the three preset ranges it rolls from (SCR-800). */
export const SOCIAL_RESULTS = ["good", "okay", "poor"] as const;
/** One of {@link SOCIAL_RESULTS}. */
export type SocialResult = (typeof SOCIAL_RESULTS)[number];

/** One answer of a social question. */
export interface SocialAnswer {
  readonly id: string;
  readonly text: string;
  /** How it lands: rolls from the first, second or third preset range. Without it, by chance. */
  readonly result?: SocialResult;
  /** What the coworker says back. */
  readonly reply?: string;
}

/** A question of the social question bank: exactly three answers. */
export interface SocialQuestion {
  readonly id: string;
  /** Asked only by this person or, instead, by everyone of this type; without either by anyone. */
  readonly personId?: string;
  readonly personalityId?: string;
  readonly question: string;
  readonly answers: readonly SocialAnswer[];
}

/** `9to5-social-question-bank` (SCR-160). */
export interface SocialQuestionBank {
  readonly format: "9to5-social-question-bank";
  readonly questions: readonly SocialQuestion[];
}

/** Used when a scenario has no social question bank. */
export const DEFAULT_SOCIAL_QUESTION: SocialQuestion = {
  id: "default",
  question: "How do you answer?",
  answers: [
    { id: "a", text: "Politely, with a short answer." },
    { id: "b", text: "Say what you really think." },
    { id: "c", text: "Change the subject." },
  ],
};

/** A question as asked: its three answers in order, each tied to one of the preset ranges. */
export interface AskedSocialQuestion {
  readonly question: SocialQuestion;
  /** `rangeOf[i]` = which of the three preset ranges (0-based) answer `i` rolls from. */
  readonly rangeOf: readonly number[];
}

/** True when the question's answers say how they land. */
export function hasResults(q: SocialQuestion): boolean {
  return q.answers.some((a) => a.result !== undefined);
}

/** Fisher-Yates with `rng`: a new array. */
function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * The question for award number `index` (0-based) of one coworker, and which preset range each of
 * its answers rolls from: the one its `result` names, else a random mapping on the run seed. `order` and `mapping` are streams of
 * that coworker and run. Questions come from `pool` in a seeded shuffle, so a coworker's three
 * questions differ while the pool has three or more; a smaller pool repeats (index wraps).
 */
export function askSocialQuestion(
  pool: readonly SocialQuestion[],
  index: number,
  order: Rng,
  mapping: Rng,
): AskedSocialQuestion {
  const sequence = shuffled(pool.length > 0 ? pool : [DEFAULT_SOCIAL_QUESTION], order);
  const question = sequence[Math.max(0, index) % sequence.length] ?? DEFAULT_SOCIAL_QUESTION;
  const chance = shuffled([0, 1, 2], mapping);
  const rangeOf = question.answers.map((a, i) =>
    a.result ? SOCIAL_RESULTS.indexOf(a.result) : (chance[i] ?? 0),
  );
  return { question, rangeOf };
}

/** All awards added up per coworker, the most recently awarded first (SCR-791). */
export function awardTotals(
  awards: readonly SocialAward[],
): readonly { readonly coworkerId: string; readonly scores: SocialScores }[] {
  const totals = new Map<string, SocialScores>();
  for (const { coworkerId, scores } of awards) {
    const before = totals.get(coworkerId);
    // Re-inserted, so the map's order is by each coworker's latest award.
    totals.delete(coworkerId);
    totals.set(
      coworkerId,
      before
        ? (Object.fromEntries(SOCIAL_AXES.map((a) => [a, before[a] + scores[a]])) as SocialScores)
        : scores,
    );
  }
  return [...totals].map(([coworkerId, scores]) => ({ coworkerId, scores })).reverse();
}
