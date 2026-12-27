import type { LlmMessage } from "../core";
import {
  APP_NAMES,
  formatDeadline,
  stationWords,
  type World,
  type WorkWeekRun,
} from "../workweek";
import { assistantMessages, type GameStateContext, type OfficeContext } from "./llm-context";

/** Last events given to the assistant. */
const RECENT_EVENTS = 5;
/** The workday ends at 17:00 (minutes after midnight). */
const DAY_END_MINUTE = 17 * 60;

/** One line of the AI Chat conversation, stamped with the game's week minute. */
export interface AiLine {
  readonly role: "user" | "assistant";
  readonly content: string;
  readonly minute?: number | undefined;
}

/** What the assistant's prompt reads, taken fresh at each send. */
export interface AiContext {
  readonly office: OfficeContext;
  readonly state: GameStateContext;
}

/** Day and time and who the player is: the base of every LLM prompt (items 18 and 19). */
export function officeContext(world: World | undefined, minute: number | undefined): OfficeContext {
  const p = world?.scenario?.player;
  const words = stationWords(world?.files.startingPoint);
  const own = words.renamed || words.apps.ai !== APP_NAMES.ai;
  return {
    minute,
    player: p ? { name: p.name, title: p.title } : undefined,
    ...(own ? { station: { name: words.name, ai: words.apps.ai } } : {}),
  };
}

/** What the AI Chat assistant is told: the office plus tasks, EP/PP, Reputation, time and events. */
export function aiContext(
  world: World | undefined,
  run: WorkWeekRun | undefined,
  events: { now(): number | undefined; entries: readonly { text: string }[] },
): AiContext {
  const minute = events.now();
  const dayEnd = minute === undefined ? 0 : Math.floor(minute / 1440) * 1440 + DAY_END_MINUTE;
  return {
    office: officeContext(world, minute),
    state: {
      tasks: (run?.activeAttempts() ?? []).map((a) => ({
        title: a.offer.task.title,
        due: formatDeadline(a.offer.deadline),
      })),
      ep: run?.ep ?? 0,
      pp: run?.pp ?? 0,
      reputation: run?.reputation ?? 0,
      minutesLeft: minute === undefined ? undefined : dayEnd - minute,
      events: events.entries.slice(-RECENT_EVENTS).map((e) => e.text),
    },
  };
}

/**
 * Sends the player's line to the assistant. `onLines` gets the conversation twice: with the
 * player's line (stamped), then with the reply (stamped when it arrived). Throws what `send` throws.
 */
export async function askAssistant(args: {
  readonly lines: readonly AiLine[];
  readonly text: string;
  readonly context: (() => AiContext) | undefined;
  readonly fallbackSystem: string;
  readonly send: (messages: readonly LlmMessage[], signal?: AbortSignal) => Promise<string>;
  readonly onLines: (lines: AiLine[]) => void;
  readonly signal?: AbortSignal;
}): Promise<void> {
  const ctx = args.context?.();
  const next: AiLine[] = [
    ...args.lines,
    { role: "user", content: args.text, minute: ctx?.office.minute },
  ];
  args.onLines(next);
  const prompt: readonly LlmMessage[] = ctx
    ? assistantMessages(ctx.office, ctx.state, next)
    : [
        { role: "system", content: args.fallbackSystem },
        ...next.map((l): LlmMessage => ({ role: l.role, content: l.content })),
      ];
  const reply = await args.send(prompt, args.signal);
  args.onLines([
    ...next,
    { role: "assistant", content: reply, minute: args.context?.().office.minute },
  ]);
}
