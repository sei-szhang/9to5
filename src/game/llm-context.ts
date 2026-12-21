import type { LlmMessage } from "../core";
import { formatClock } from "../workweek/time";

/**
 * Compact, in-world context for every LLM call (round-3 items 18 and 19). One shared base block
 * (day, time, who the player is) is reused by the NPC reply, the AI Chat assistant and the later
 * social-capital scorer. Terse keys, no repeated data; the payload size is covered by a test.
 */

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
/** Conversation lines (yours and the replies) kept in a prompt: about three turns. */
export const PROMPT_HISTORY_LINES = 6;
/** Longest list of tasks or events put in the AI Chat context. */
const MAX_LISTED = 5;

/** What every prompt knows about the world right now. */
export interface WorldContext {
  /** Week minute; undefined in Free Play, which has no clock. */
  readonly minute?: number | undefined;
  readonly player?: { readonly name: string; readonly title: string } | undefined;
  /** Name of the building or scenario, if known. */
  readonly place?: string | undefined;
}

/** A coworker as the prompt sees them. */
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
export function contextBlock(w: WorldContext): string {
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

/** The NPC reply prompt: base block, the coworker, guardrails, the last few lines, the message. */
export function npcMessages(
  world: WorldContext,
  npc: NpcContext,
  history: readonly HistoryLine[],
  text: string,
): LlmMessage[] {
  const who = `You are ${npc.name}${npc.title ? `, ${npc.title}` : ""}, a coworker.`;
  const manner = npc.personality ? ` Manner: ${npc.personality}.` : "";
  return [
    { role: "system", content: `${contextBlock(world)} ${who}${manner} ${NPC_RULES}` },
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

const ASSISTANT_RULES =
  "You are the AI assistant on the player's office computer. Answer briefly, in plain text, " +
  "using only the state given; do not invent tasks or numbers.";

/** The AI Chat prompt: base block, rich game state, guardrails, the last few lines. */
export function assistantMessages(
  world: WorldContext,
  state: GameStateContext,
  history: readonly HistoryLine[],
): LlmMessage[] {
  return [
    {
      role: "system",
      content: `${contextBlock(world)} ${stateBlock(state)} ${ASSISTANT_RULES}`,
    },
    ...recent(history),
  ];
}

/** What the "How am I doing?" button sends as the player. */
export const HOW_AM_I_DOING = "How am I doing so far?";

/**
 * Prompt for the social-capital scorer (round-3 item 37, built later): the same base block, the
 * NPC, and only the player's last message. Reuses {@link contextBlock}; replies are JSON.
 */
export function scoringMessages(
  world: WorldContext,
  npc: NpcContext,
  playerText: string,
): LlmMessage[] {
  const who = `Coworker: ${npc.name}${npc.title ? `, ${npc.title}` : ""}${
    npc.personality ? `, ${npc.personality}` : ""
  }.`;
  return [
    {
      role: "system",
      content:
        `${contextBlock(world)} ${who} Score the player's last message as this coworker would ` +
        `perceive it: integers -3..3 for competence, warmth, assertiveness, conventionality; 0 ` +
        `when unclear. Be consistent with the coworker's manner, do not reward repetition, do ` +
        `not default to positive. Reply only JSON.`,
    },
    { role: "user", content: playerText },
  ];
}
