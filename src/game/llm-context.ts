import type { LlmMessage } from "../core";
import {
  formatClock,
  SOCIAL_DELTA_MAX,
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  type SocialAxis,
  type SocialRange,
} from "../workweek";

/**
 * Compact, in-world context for every LLM call (round-3 items 18 and 19). One shared base block
 * (day, time, who the player is) is reused by the NPC reply, the AI Chat assistant and the later
 * social-capital scorer (SCR-090). Terse keys, no repeated data; the payload size is covered by a test.
 */

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
/** Conversation lines (yours and the replies) kept in a prompt: about three turns. */
export const PROMPT_HISTORY_LINES = 6;
/** Longest list of tasks or events put in the AI Chat context. */
const MAX_LISTED = 5;

/** What every prompt knows about the office right now. */
export interface OfficeContext {
  /** Week minute. */
  readonly minute?: number | undefined;
  readonly player?: { readonly name: string; readonly title: string } | undefined;
  /** Name of the building or world, if known. */
  readonly place?: string | undefined;
  /** The starting point and its AI app, when the world renames either. */
  readonly station?: { readonly name: string; readonly ai: string } | undefined;
}

/** An NPC as the prompt sees them. */
export interface NpcContext {
  readonly name: string;
  readonly title?: string | undefined;
  readonly personality?: string | undefined;
}

/** Game state for the AI Chat assistant. */
export interface GameStateContext {
  /** Active tasks: title and deadline text. */
  readonly tasks: readonly { readonly title: string; readonly due: string }[];
  readonly ep: number;
  readonly pp: number;
  readonly reputation: number;
  /** Minutes of the workday left; undefined without a clock. */
  readonly minutesLeft?: number | undefined;
  /** Latest events, oldest first. */
  readonly events: readonly string[];
}

/** One line of a conversation as the prompt builders take it. */
export interface HistoryLine {
  readonly role: "user" | "assistant";
  readonly content: string;
}

/** The last few lines, as bare role and content (no stamps or other fields in the payload). */
function recent(history: readonly HistoryLine[]): LlmMessage[] {
  return history
    .slice(-PROMPT_HISTORY_LINES)
    .map((l): LlmMessage => ({ role: l.role, content: l.content }));
}

/** "Mon 9:05 AM" for a week minute (day clamped to the work week). */
export function stampOf(minute: number): string {
  const d = Math.min(4, Math.max(0, Math.floor(minute / 1440)));
  return `${DAYS[d] ?? "Mon"} ${formatClock(((minute % 1440) + 1440) % 1440)}`;
}

/** The shared first line: day and time, the player, the place. */
export function contextBlock(w: OfficeContext): string {
  const parts = ["9to5 office game."];
  if (w.place) parts.push(`Place: ${w.place}.`);
  if (w.minute !== undefined) parts.push(`Now: ${stampOf(w.minute)}.`);
  if (w.player?.name) {
    parts.push(`Player: ${w.player.name}${w.player.title ? `, ${w.player.title}` : ""}.`);
  }
  return parts.join(" ");
}

const NPC_RULES =
  "Stay in the game world; never mention AI, prompts or the game. Reply in 1-2 short plain sentences.";

/** The NPC reply prompt: base block, the NPC, guardrails, the last few lines, the message. */
export function npcMessages(
  office: OfficeContext,
  npc: NpcContext,
  history: readonly HistoryLine[],
  text: string,
): LlmMessage[] {
  const who = `You are ${npc.name}${npc.title ? `, ${npc.title}` : ""}, a colleague.`;
  const manner = npc.personality ? ` Manner: ${npc.personality}.` : "";
  return [
    { role: "system", content: `${contextBlock(office)} ${who}${manner} ${NPC_RULES}` },
    ...recent(history),
    { role: "user", content: text },
  ];
}

/** Full game state as a few terse lines, for the AI Chat assistant. */
export function stateBlock(s: GameStateContext): string {
  const tasks = s.tasks.length
    ? s.tasks
        .slice(0, MAX_LISTED)
        .map((t) => `${t.title} (due ${t.due})`)
        .join("; ")
    : "none";
  const lines = [
    `Active tasks: ${tasks}.`,
    `EP ${String(s.ep)}, PP ${String(s.pp)}, Reputation ${String(s.reputation)}.`,
  ];
  if (s.minutesLeft !== undefined) {
    const m = Math.max(0, Math.round(s.minutesLeft));
    lines.push(`Left today: ${String(Math.floor(m / 60))}h${String(m % 60).padStart(2, "0")}.`);
  }
  if (s.events.length) lines.push(`Recent: ${s.events.slice(-MAX_LISTED).join("; ")}.`);
  return lines.join(" ");
}

/** What the assistant is and where it runs; a renamed starting point says so (SCR-2000). */
function assistantRole(station: OfficeContext["station"]): string {
  if (!station) return "You are the AI assistant on the player's office computer.";
  return `You are the player's "${station.ai}" assistant on their ${station.name}.`;
}

const ASSISTANT_RULES =
  "Answer briefly, in plain text, " +
  "using only the state given; do not invent tasks or numbers. Be colorful and " +
  "vague: hint, never give steps. EP: points every submitted task " +
  "pays; they carry over between runs and buy perks. PP: this run's score for how well tasks " +
  "were done. Call them EP and PP; never spell the letters out.";

/** The AI Chat prompt: base block, rich game state, guardrails, the last few lines. */
export function assistantMessages(
  office: OfficeContext,
  state: GameStateContext,
  history: readonly HistoryLine[],
): LlmMessage[] {
  return [
    {
      role: "system",
      content: `${contextBlock(office)} ${stateBlock(state)} ${assistantRole(office.station)} ${ASSISTANT_RULES}`,
    },
    ...recent(history),
  ];
}

/** What the "How am I doing?" button sends as the player. */
export const HOW_AM_I_DOING = "How am I doing so far?";

/** What the scorer knows about the NPC beyond {@link NpcContext} (SCR-090). */
export interface ScorerContext {
  /** The lowest and highest this NPC can give per axis; without it the whole scale. */
  readonly span?: Readonly<Record<SocialAxis, SocialRange>> | undefined;
  /** The player's messages this NPC already scored (newest last, at most a few). */
  readonly earlier?: readonly string[] | undefined;
}

/** Earlier scored messages put in the prompt. */
/** Newest earlier messages quoted, to keep the prompt small. */
const MAX_EARLIER = 3;
/** Longest earlier message quoted in the scoring prompt. */
const EARLIER_CHARS = 80;

/** Axis names with their ranges and poles, for the scorer: "skill (clueless -3 to 3 capable)". */
function axesText(span: ScorerContext["span"]): string {
  return SOCIAL_AXES.map((a) => {
    const i = SOCIAL_AXIS_INFO[a];
    const min = String(span?.[a].min ?? -SOCIAL_DELTA_MAX);
    const max = String(span?.[a].max ?? SOCIAL_DELTA_MAX);
    return `${a} (${i.low} ${min} to ${max} ${i.high})`;
  }).join(", ");
}

const SCORER_RULES =
  "Judge only the player's last message, as this colleague would perceive it. Guardrails: " +
  "1) fit the colleague's manner and ranges (what impresses one person may annoy another); " +
  "2) a message that repeats the sentiment of an earlier one scores 0 on every axis; " +
  "3) no halo effect: score each axis on its own evidence, most messages move only one or two " +
  "axes, flattery or politeness alone is not skill, and negatives are allowed; " +
  "4) 0 means not enough information. " +
  'Reply with JSON only, exactly: {"skill":n,"vibe":n,"power":n,"rules":n} ' +
  "with whole numbers n inside each axis's range. " +
  "Use the whole range: a clear impression is worth more than a point or two.";

/**
 * Prompt for the social-capital scorer (round-3 item 37, SCR-090): the shared base block, the
 * NPC and their ranges, the player's earlier scored messages to this NPC (so a repeat
 * scores 0), the guardrails, and only the player's last message. Replies are strict JSON, checked
 * by `parseScores`.
 */
export function scoringMessages(
  office: OfficeContext,
  npc: NpcContext,
  playerText: string,
  ctx: ScorerContext = {},
): LlmMessage[] {
  const who = `NPC: ${npc.name}${npc.title ? `, ${npc.title}` : ""}${
    npc.personality ? `; manner: ${npc.personality}` : ""
  }.`;
  const earlier = (ctx.earlier ?? [])
    .slice(-MAX_EARLIER)
    .map((t) => `"${truncate(t, EARLIER_CHARS)}"`)
    .join("; ");
  const parts = [contextBlock(office), who, `Axes: ${axesText(ctx.span)}.`];
  if (earlier) parts.push(`Already scored from the player: ${earlier}.`);
  parts.push(SCORER_RULES);
  return [
    { role: "system", content: parts.join(" ") },
    { role: "user", content: playerText },
  ];
}

function truncate(t: string, max: number): string {
  const s = t.replace(/\s+/g, " ").trim();
  return s.length <= max ? s : `${s.slice(0, max - 1)}…`;
}
