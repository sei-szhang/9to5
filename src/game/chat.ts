import type { LlmMessage, Vec2 } from "../core";
import { npcMessages, type WorldContext } from "./llm-context";

/** Longest text a speech bubble shows; the chat window keeps the full text. */
export const BUBBLE_MAX_CHARS = 60;
/** How long a bubble stays over a head. */
export const BUBBLE_MS = 6000;
/** Longest message the input box accepts. */
export const CHAT_MAX_CHARS = 300;
/** Shown (in its own color) when nobody answered because no LLM is connected. */
export const NO_ONE_HEARS = "No one, not even AI, hears you...";
/** Shown when an LLM is connected but nobody is in the room. */
export const NO_ONE_IN_FRONT = "No one in front of you. Face someone nearby and try again.";

/** One line of the chat window. `system` lines are the game talking, in another color. */
export interface ChatEntry {
  readonly id: number;
  readonly from: "you" | "npc" | "system";
  readonly name: string;
  readonly text: string;
  /** Week minute in game time; undefined without a clock. */
  readonly minute?: number | undefined;
}

/** A coworker who can answer, with where they stand. */
export interface ChatPerson {
  readonly id: string;
  readonly name: string;
  readonly title?: string | undefined;
  readonly personality: string;
  readonly floorId: string;
  readonly roomId: string;
  readonly position: Vec2;
}

/** Where the player stands. */
export interface ChatSpot {
  readonly floorId: string;
  readonly roomId: string | undefined;
  readonly pos: Vec2;
}

/** The LLM as chat uses it; `available` is false without an endpoint. */
export interface ChatLlm {
  readonly available: boolean;
  send(messages: readonly LlmMessage[], signal?: AbortSignal): Promise<string>;
}

/** Cuts text for a bubble over a head: at most `max` characters, ending in an ellipsis. */
export function truncateBubble(text: string, max = BUBBLE_MAX_CHARS): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** The frontal cone chat listens in (a `ViewCone` of the session, or any stand-in). */
export interface ChatCone {
  readonly floorId: string;
  readonly origin: Vec2;
  /** True when a plan point lies in the cone. */
  readonly contains: (p: Vec2) => boolean;
}

/**
 * The closest person inside the cone, in the player's own room (a cone reaches through no wall).
 * Round-3 item 17; NPC greetings can reuse it with an NPC's own cone.
 */
export function nearestInCone(
  cone: ChatCone,
  roomId: string | undefined,
  people: readonly ChatPerson[],
): ChatPerson | undefined {
  if (roomId === undefined) return undefined;
  let best: { p: ChatPerson; d: number } | undefined;
  for (const p of people) {
    if (p.floorId !== cone.floorId || p.roomId !== roomId || !cone.contains(p.position)) continue;
    const d = Math.hypot(p.position[0] - cone.origin[0], p.position[1] - cone.origin[1]);
    if (!best || d < best.d) best = { p, d };
  }
  return best?.p;
}

/** Prompt for the coworker's reply: world and NPC context, guardrails, the last few lines. */
export function replyMessages(
  person: ChatPerson,
  log: readonly ChatEntry[],
  text: string,
  world: WorldContext = {},
): LlmMessage[] {
  const recent = log
    .filter((e) => e.from === "you" || (e.from === "npc" && e.name === person.name))
    .map((e) => ({
      role: e.from === "you" ? ("user" as const) : ("assistant" as const),
      content: e.text,
    }));
  return npcMessages(
    world,
    { name: person.name, title: person.title, personality: person.personality },
    recent,
    text,
  );
}

/** What the chat controller needs from the game. All of it is replaceable in tests. */
export interface ChatDeps {
  readonly llm: ChatLlm | undefined;
  readonly spot: () => ChatSpot;
  /** The player's frontal cone now; undefined when it is unknown (nobody can be addressed). */
  readonly cone: () => ChatCone | undefined;
  readonly people: readonly ChatPerson[];
  /** Puts (or clears, with undefined) a bubble over the player or a coworker id. */
  readonly speak: (who: string, text: string | undefined) => void;
  /** Called for each reply that came from the LLM (the run's AI message counter). */
  readonly onAiMessage: () => void;
  /** Called when a coworker answered the player (a conversation for the NPC interaction log). */
  readonly onInteraction?: (personId: string) => void;
  /** The player's line is addressed to this coworker (a walker stops to listen, SCR-110). */
  readonly onAddress?: (personId: string) => void;
  /** The game's week minute now, for time stamps; undefined without a clock. */
  readonly now?: () => number | undefined;
  /** The world as prompts see it (time, player identity); read at each send. */
  readonly world?: () => WorldContext;
  readonly setTimer?: (fn: () => void, ms: number) => unknown;
  readonly clearTimer?: (handle: unknown) => void;
}

/** Id used for the player's own bubble. */
export const PLAYER_ID = "player";

/**
 * The chat: a persistent log, bubbles over heads, and the nearest coworker answering through the
 * LLM. Free of the DOM so it can be tested with a fake LLM.
 */
export class ChatController {
  readonly log: ChatEntry[] = [];
  private nextId = 1;
  private readonly listeners = new Set<() => void>();
  private readonly timers = new Map<string, unknown>();

  constructor(private readonly deps: ChatDeps) {}

  /** Calls `fn` after the log changes; returns the unsubscribe function. */
  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Says `raw` as the player, then lets the nearest person in the frontal cone reply. */
  async say(raw: string): Promise<void> {
    const text = raw.replace(/\s+/g, " ").trim().slice(0, CHAT_MAX_CHARS);
    if (text === "") return;
    const earlier = [...this.log];
    this.add("you", "You", text);
    this.bubble(PLAYER_ID, text);
    const llm = this.deps.llm;
    if (!llm?.available) {
      this.add("system", "", NO_ONE_HEARS);
      return;
    }
    const cone = this.deps.cone();
    const person = cone
      ? nearestInCone(cone, this.deps.spot().roomId, this.deps.people)
      : undefined;
    if (!person) {
      this.add("system", "", NO_ONE_IN_FRONT);
      return;
    }
    this.deps.onAddress?.(person.id);
    try {
      const reply = (
        await llm.send(replyMessages(person, earlier, text, this.deps.world?.()))
      ).trim();
      this.deps.onAiMessage();
      if (reply === "") return;
      this.deps.onInteraction?.(person.id);
      this.add("npc", person.name, reply);
      this.bubble(person.id, reply);
    } catch (error) {
      const why = error instanceof Error ? error.message : "unknown error";
      this.add("system", "", `${person.name} did not answer (${why}).`);
    }
  }

  private add(from: ChatEntry["from"], name: string, text: string): void {
    this.log.push({ id: this.nextId++, from, name, text, minute: this.deps.now?.() });
    for (const fn of this.listeners) fn();
  }

  private bubble(who: string, text: string): void {
    const set = this.deps.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    const clear =
      this.deps.clearTimer ??
      ((h) => {
        clearTimeout(h as number);
      });
    const old = this.timers.get(who);
    if (old !== undefined) clear(old);
    this.deps.speak(who, truncateBubble(text));
    this.timers.set(
      who,
      set(() => {
        this.timers.delete(who);
        this.deps.speak(who, undefined);
      }, BUBBLE_MS),
    );
  }
}
