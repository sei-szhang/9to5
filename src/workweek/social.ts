import type { Rng } from "../core";

/**
 * Social capital (round-3 item 37, SCR-090): four axes the player builds up in a run by talking
 * to coworkers. Each runs from -100 to +100 and starts at 0. An award moves every axis by -3..+3;
 * a coworker awards at most {@link SOCIAL_AWARD_CAP} times per run. With an LLM the award comes
 * from a scoring prompt on the player's last chat message; without one, from the coworker's three
 * preset ranges per axis ("Test social interaction" in the coworker panel). Pure: no DOM.
 */

export const SOCIAL_AXES = ["competence", "warmth", "assertiveness", "conventionality"] as const;
/** One of the four social capital axes. */
export type SocialAxis = (typeof SOCIAL_AXES)[number];

/** A value per axis (totals, or one award's deltas). */
export type SocialScores = Readonly<Record<SocialAxis, number>>;

/** An inclusive range of whole deltas, each end in -3..3. */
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
export const SOCIAL_DELTA_MAX = 3;
/** Awards a coworker gives per run (Shen's answer: per run, not per day). */
export const SOCIAL_AWARD_CAP = 3;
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

/** One whole delta per axis, uniformly from each range (ends included, clamped to -3..3). */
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
 * axes as whole numbers in -3..3. A reply wrapped in a code fence or with text around the object is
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
