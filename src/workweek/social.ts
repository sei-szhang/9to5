import type { Rng } from "../core";

/**
 * Social capital (round-3 item 37, SCR-090): four axes the player builds up in a run by talking
 * to NPCs. Each runs from -100 to +100 and starts at 0. An award moves every axis by up to
 * {@link SOCIAL_DELTA_MAX} points. There are two sources. "Test social interaction" (SCR-160):
 * the NPC asks a question from the social question bank; each answer shows its odds of landing on
 * each color and a gain or loss; one color is rolled and it alone moves by that much (SCR-1830,
 * SCR-1940), at most {@link SOCIAL_AWARD_CAP}
 * times per run. With an LLM connected, one scored chat per NPC per day counts as well (SCR-671),
 * within the span of that NPC's type (SCR-873). Pure: no DOM.
 */

export const SOCIAL_AXES = ["skill", "vibe", "power", "rules"] as const;
/** One of the four social capital axes. */
export type SocialAxis = (typeof SOCIAL_AXES)[number];

/** A value per axis (totals, or one award's deltas). */
export type SocialScores = Readonly<Record<SocialAxis, number>>;

/** An inclusive range of whole deltas, each end within {@link SOCIAL_DELTA_MAX}. */
export interface SocialRange {
  readonly min: number;
  readonly max: number;
}

/** Lowest total of an axis. */
export const SOCIAL_MIN = -100;
/** Highest total of an axis. */
export const SOCIAL_MAX = 100;
/** Largest delta of one award on one axis. */
export const SOCIAL_DELTA_MAX = 10;
/** "Test social interaction" awards an NPC gives per run (per run, not per day). */
export const SOCIAL_AWARD_CAP = 3;
/** What an AI chat may move an axis the NPC's type does not stand for. */
export const DEFAULT_SOCIAL_RANGE: SocialRange = { min: -1, max: 1 };

/** How each axis is shown: name, the poles and its color (SCR-870). */
export const SOCIAL_AXIS_INFO: Readonly<
  Record<
    SocialAxis,
    {
      readonly label: string;
      readonly low: string;
      readonly high: string;
      readonly color: string;
    }
  >
> = {
  skill: {
    label: "Skill",
    low: "clueless",
    high: "capable",
    color: "#3B82C4",
  },
  vibe: {
    label: "Vibe",
    low: "cold",
    high: "friendly",
    color: "#E07A3F",
  },
  power: {
    label: "Power",
    low: "deferential",
    high: "dominant",
    color: "#B5418A",
  },
  rules: {
    label: "Rules",
    low: "rebel",
    high: "corporate",
    color: "#C7A008",
  },
};

/** All axes at 0. */
export function zeroScores(): Record<SocialAxis, number> {
  return { skill: 0, vibe: 0, power: 0, rules: 0 };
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

/** "+2" / "-1" / "0". */
export function signed(n: number): string {
  return n > 0 ? `+${String(n)}` : String(n);
}

/**
 * The scorer's reply as deltas, or undefined when it is not a JSON object with exactly the four
 * axes as whole numbers within {@link SOCIAL_DELTA_MAX}. A reply wrapped in a code fence or with text around the object is
 * accepted (models add them); anything else, including extra keys, is rejected.
 */
export function parseScores(reply: string): SocialScores | undefined {
  // Models copy the "+7" they see elsewhere, which JSON does not allow.
  reply = reply.replace(/:\s*\+(?=\d)/g, ": ");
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

/** The scorer's points held within an NPC's span ({@link spanOf}). */
export function boundScores(
  s: SocialScores,
  span: Readonly<Record<SocialAxis, SocialRange>>,
): SocialScores {
  const out = zeroScores();
  for (const a of SOCIAL_AXES) out[a] = clampInt(s[a], span[a].min, span[a].max);
  return out;
}

/** One award, as the run keeps it. */
export interface SocialAward {
  readonly npcId: string;
  /** 0-based weekday and week minute it was earned. */
  readonly day: number;
  readonly minute: number;
  /** "llm": scored chat message; "test": rolled by "Test social interaction"; "task": a reward. */
  readonly source: "llm" | "test" | "task";
  readonly scores: SocialScores;
  /** For a chat, the span it was scored within. */
  readonly ranges?: Readonly<Record<SocialAxis, SocialRange>>;
  /** For a test roll, the question asked and the answer chosen (SCR-160). */
  readonly question?: { readonly id: string; readonly answerId: string };
  /** For a test roll, the chosen answer's odds and the color it landed on (SCR-1830). */
  readonly odds?: SocialOdds;
  readonly landed?: SocialAxis;
  /** For a test roll, what the chosen answer put at stake (SCR-1940). */
  readonly stake?: number;
  /** For an LLM award, the player's message it scored. */
  readonly text?: string;
}

/** How well an answer lands (SCR-800). */
export const SOCIAL_RESULTS = ["good", "okay", "poor"] as const;
/** One of {@link SOCIAL_RESULTS}. */
export type SocialResult = (typeof SOCIAL_RESULTS)[number];

/** One answer of a social question. */
export interface SocialAnswer {
  readonly id: string;
  readonly text: string;
  /** How it lands: how likely the NPC's color is. Without it, by chance. */
  readonly result?: SocialResult;
  /** What the NPC says back. */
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
  /** The scenarios that ask it; left out, all of them (SCR-1520). */
  readonly scenarios?: readonly string[];
  /** Seconds to answer; left out, by how much there is to read. */
  readonly seconds?: number;
}

/** Used when a world has no social question bank. */
export const DEFAULT_SOCIAL_QUESTION: SocialQuestion = {
  id: "default",
  question: "How do you answer?",
  answers: [
    { id: "a", text: "Politely, with a short answer." },
    { id: "b", text: "Say what you really think." },
    { id: "c", text: "Change the subject." },
  ],
};

/** A question as asked: its three answers in order, each with how it lands. */
export interface AskedSocialQuestion {
  readonly question: SocialQuestion;
  /** `landsAs[i]` = how answer `i` lands. */
  readonly landsAs: readonly SocialResult[];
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
 * The question for award number `index` (0-based) of one NPC, and how each of its answers lands:
 * as its `result` says, else by a random mapping on the run seed. `order` and `mapping` are
 * streams of that NPC and run. Questions come from `pool` in a seeded shuffle, so an NPC's three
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
  const chance = shuffled(SOCIAL_RESULTS, mapping);
  const landsAs = question.answers.map((a, i) => a.result ?? chance[i] ?? "okay");
  return { question, landsAs };
}

/** All awards added up per NPC, the most recently awarded first (SCR-791). */
export function awardTotals(
  awards: readonly SocialAward[],
): readonly { readonly npcId: string; readonly scores: SocialScores }[] {
  const totals = new Map<string, SocialScores>();
  for (const { npcId, scores } of awards) {
    const before = totals.get(npcId);
    // Re-inserted, so the map's order is by each NPC's latest award.
    totals.delete(npcId);
    totals.set(
      npcId,
      before
        ? (Object.fromEntries(SOCIAL_AXES.map((a) => [a, before[a] + scores[a]])) as SocialScores)
        : scores,
    );
  }
  return [...totals].map(([npcId, scores]) => ({ npcId, scores })).reverse();
}

/** Which capital leads, and when each last moved: what colors the player's arrow (SCR-977). */
export interface CapitalLead {
  /** The leading capital; undefined while none is above 0 or nothing has changed yet. */
  readonly top: SocialAxis | undefined;
  /** For each capital, the number of the change that brought it to its score (0: from the start). */
  readonly reached: Readonly<Record<SocialAxis, number>>;
}

/** No change yet, so no leader. */
export const NO_LEAD: CapitalLead = { top: undefined, reached: zeroScores() };

/**
 * The lead after change number `change` took the scores from `before` to `after`. The leader
 * stays while nothing is above it; among others level at the top, the one that got there first.
 */
export function nextLead(
  lead: CapitalLead,
  before: Readonly<Record<SocialAxis, number>>,
  after: Readonly<Record<SocialAxis, number>>,
  change: number,
): CapitalLead {
  const moved = SOCIAL_AXES.filter((a) => before[a] !== after[a]);
  if (moved.length === 0) return lead;
  const reached = { ...lead.reached };
  for (const a of moved) reached[a] = change;
  const max = Math.max(...SOCIAL_AXES.map((a) => after[a]));
  if (max <= 0) return { top: undefined, reached };
  if (lead.top !== undefined && after[lead.top] === max) return { top: lead.top, reached };
  const [top] = SOCIAL_AXES.filter((a) => after[a] === max).sort((a, b) => reached[a] - reached[b]);
  return { top, reached };
}

/** The chance in percent that an answer lands on each color; the four add up to 100. */
export type SocialOdds = Readonly<Record<SocialAxis, number>>;

/** The percent an answer gives the NPC's own color or colors together (SCR-1830). */
export const MAIN_SHARE: Readonly<Record<SocialResult, number>> = { good: 70, okay: 46, poor: 19 };
/** How far the NPC's share moves from one question to another, either way. */
export const ODDS_JITTER = 5;
/** The largest gain or loss an answer can put at stake; never 0 (SCR-1940). */
export const STAKE_MAX = SOCIAL_DELTA_MAX;
/** `total` points over `axes`, as evenly as whole numbers go. */
function spread(out: Record<SocialAxis, number>, axes: readonly SocialAxis[], total: number): void {
  const each = Math.floor(total / axes.length);
  const over = total - each * axes.length;
  axes.forEach((a, i) => (out[a] += each + (i < over ? 1 : 0)));
}

/** A person of no color, or of all four, has nothing to lean to. */
const leans = (colors: readonly SocialAxis[]): boolean =>
  colors.length > 0 && colors.length < SOCIAL_AXES.length;

/** An answer's odds for someone who stands for `colors`, the NPC's share moved by `jitter`. */
export function socialOdds(
  colors: readonly SocialAxis[],
  result: SocialResult,
  jitter: number,
): SocialOdds {
  const out = zeroScores();
  if (!leans(colors)) {
    spread(out, SOCIAL_AXES, 100);
    return out;
  }
  const main = MAIN_SHARE[result] + jitter;
  spread(out, colors, main);
  spread(
    out,
    SOCIAL_AXES.filter((a) => !colors.includes(a)),
    100 - main,
  );
  return out;
}

/** A whole number from -{@link STAKE_MAX} to {@link STAKE_MAX}, 0 excluded. */
function drawStake(rng: Rng): number {
  const n = rng.int(1, 2 * STAKE_MAX);
  return n <= STAKE_MAX ? n : STAKE_MAX - n;
}

/** What each of a question's three answers gains or loses, drawn apart from how it lands. */
export function drawStakes(rng: Rng): readonly number[] {
  return [drawStake(rng), drawStake(rng), drawStake(rng)];
}

/**
 * The stakes after a hint: the biggest loss becomes a gain of the same size. Where a loss is what
 * helps (`down`, SCR-2340), the biggest gain becomes a loss instead.
 */
export function hintedStakes(stakes: readonly number[], down = false): readonly number[] {
  const worst = down ? Math.max(...stakes) : Math.min(...stakes);
  if (down ? worst <= 0 : worst >= 0) return stakes;
  const i = stakes.indexOf(worst);
  return stakes.map((n, k) => (k === i ? -n : n));
}

/** Rolls the color an answer lands on; only that axis moves, by `stake`. */
export function rollSocial(
  odds: SocialOdds,
  stake: number,
  rng: Rng,
): { readonly landed: SocialAxis; readonly scores: SocialScores } {
  let left = rng.int(1, 100);
  const landed = SOCIAL_AXES.find((a) => (left -= odds[a]) <= 0) ?? "rules";
  return { landed, scores: { ...zeroScores(), [landed]: stake } };
}
