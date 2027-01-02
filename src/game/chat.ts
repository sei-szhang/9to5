import { THOUGHT_BUBBLE, THOUGHT_PREFIX, type LlmMessage, type Vec2 } from "../core";
import {
  isRepeat,
  parseScores,
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  signed,
  type SocialAward,
  type SocialAxis,
  type SocialRange,
  type SocialScores,
  type WorkWeekRun,
} from "../workweek";
import { npcMessages, scoringMessages, type OfficeContext } from "./llm-context";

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

/** An NPC who can answer, with where they stand. */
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
    if (p.floorId !== cone.floorId || p.roomId !== roomId) continue;
    if (!cone.contains(p.position)) continue;
    const d = Math.hypot(p.position[0] - cone.origin[0], p.position[1] - cone.origin[1]);
    if (!best || d < best.d) best = { p, d };
  }
  return best?.p;
}

/** Prompt for the NPC's reply: office and NPC context, guardrails, the last few lines. */
export function replyMessages(
  person: ChatPerson,
  log: readonly ChatEntry[],
  text: string,
  office: OfficeContext = {},
): LlmMessage[] {
  const recent = log
    .filter((e) => e.from === "you" || (e.from === "npc" && e.name === person.name))
    .map((e) => ({
      role: e.from === "you" ? ("user" as const) : ("assistant" as const),
      content: e.text,
    }));
  return npcMessages(
    office,
    { name: person.name, title: person.title, personality: person.personality },
    recent,
    text,
  );
}

/**
 * Social capital through chat (SCR-090): after an NPC answers, a second LLM call scores the
 * player's message. The run behind it enforces the cap and the anti-halo guard.
 */
export interface ChatSocial {
  /** False once the NPC has awarded three times this run. */
  readonly canAward: (personId: string) => boolean;
  /** The player's messages this NPC already scored. */
  readonly earlier: (personId: string) => readonly string[];
  /** What a chat with them can give per axis, for the scorer. */
  readonly span: (personId: string) => Readonly<Record<SocialAxis, SocialRange>>;
  /** Applies a validated score; undefined when nothing was awarded. */
  readonly award: (personId: string, scores: SocialScores, text: string) => SocialAward | undefined;
  /** Reports why a message was not scored (debug log). */
  readonly note?: (text: string) => void;
}

/** The run as chat's social capital scorer (cap, earlier texts, ranges, awards). */
export function runSocial(run: WorkWeekRun): ChatSocial {
  return {
    canAward: (id) => run.canAwardSocial(id),
    earlier: (id) => run.socialTexts(id),
    span: (id) => run.socialSpan(id),
    award: (id, scores, text) => run.awardSocial(id, scores, text),
  };
}

/** "Skill +2, Vibe -1" for the non-zero axes of an award ("no change" when none). */
export function socialSummary(s: SocialScores): string {
  const parts = SOCIAL_AXES.filter((a) => s[a] !== 0).map(
    (a) => `${SOCIAL_AXIS_INFO[a].label} ${signed(s[a])}`,
  );
  return parts.length ? parts.join(", ") : "no change";
}

/** What the chat controller needs from the game. All of it is replaceable in tests. */
export interface ChatDeps {
  readonly llm: ChatLlm | undefined;
  readonly spot: () => ChatSpot;
  /** The player's frontal cone now; undefined when it is unknown (nobody can be addressed). */
  readonly cone: () => ChatCone | undefined;
  readonly people: readonly ChatPerson[];
  /** Puts (or clears, with undefined) a bubble over the player or an NPC id. */
  readonly speak: (who: string, text: string | undefined) => void;
  /** Called for each reply that came from the LLM (the run's AI message counter). */
  readonly onAiMessage: () => void;
  /** Called when an NPC answered the player (a conversation for the NPC interaction log). */
  readonly onInteraction?: (personId: string) => void;
  /** The player's line is addressed to this NPC (a walker stops to listen, SCR-110). */
  readonly onAddress?: (personId: string) => void;
  /** The game's week minute now, for time stamps; undefined without a clock. */
  readonly now?: () => number | undefined;
  /** The office as prompts see it (time, player identity); read at each send. */
  readonly office?: () => OfficeContext;
  /** Social capital scoring; left out, chat scores nothing. */
  readonly social?: ChatSocial | undefined;
  /** A line that is a command, not speech: it is run, and this says what it did. */
  readonly command?: (text: string) => string | undefined;
  readonly setTimer?: (fn: () => void, ms: number) => unknown;
  readonly clearTimer?: (handle: unknown) => void;
}

/** Id used for the player's own bubble. */
const PLAYER_ID = "player";

/**
 * The chat: a persistent log, bubbles over heads, and the nearest NPC answering through the
 * LLM. Free of the DOM so it can be tested with a fake LLM.
 */
export class ChatController {
  readonly log: ChatEntry[] = [];
  private nextId = 1;
  private readonly listeners = new Set<() => void>();
  private readonly timers = new Map<string, unknown>();
  /** NPCs whose reply is on its way. */
  private readonly thinking = new Set<string>();

  constructor(private readonly deps: ChatDeps) {}

  /** Calls `fn` after the log changes; returns the unsubscribe function. */
  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Puts the log back to `entries`, as when a day is reloaded (SCR-781). */
  restore(entries: readonly ChatEntry[]): void {
    this.log.splice(0, this.log.length, ...entries);
    for (const fn of this.listeners) fn();
  }

  /** Says `raw` as the player, then lets the nearest person in the frontal cone reply. */
  async say(raw: string): Promise<void> {
    const text = raw.replace(/\s+/g, " ").trim().slice(0, CHAT_MAX_CHARS);
    if (text === "" || this.ran(text)) return;
    const llm = this.deps.llm;
    const person = llm?.available ? this.addressee() : undefined;
    // Input to an NPC who is still thinking is discarded (SCR-300).
    if (person && this.thinking.has(person.id)) {
      this.add("system", "", `${person.name} is still thinking. Your message was not sent.`);
      return;
    }
    const earlier = [...this.log];
    this.add("you", "You", text);
    this.bubble(PLAYER_ID, text);
    if (!llm?.available || !person) {
      this.add("system", "", llm?.available ? NO_ONE_IN_FRONT : NO_ONE_HEARS);
      return;
    }
    if (await this.reply(llm, person, earlier, text)) await this.score(llm, person, text);
  }

  /** Asks the model for `person`'s answer and shows it; false when there is nothing to score. */
  private async reply(
    llm: ChatLlm,
    person: ChatPerson,
    earlier: readonly ChatEntry[],
    text: string,
  ): Promise<boolean> {
    this.deps.onAddress?.(person.id);
    this.think(person.id);
    try {
      const reply = (
        await llm.send(replyMessages(person, earlier, text, this.deps.office?.()))
      ).trim();
      this.stopThinking(person.id);
      this.deps.onAiMessage();
      if (reply === "") return false;
      this.answered(person, reply);
      return true;
    } catch (error) {
      this.stopThinking(person.id);
      const why = error instanceof Error ? error.message : "unknown error";
      this.add("system", "", `${person.name} did not answer (${why}).`);
      return false;
    }
  }

  /** An NPC's reply: in the chat and over their head. */
  private answered(person: ChatPerson, reply: string): void {
    this.deps.onInteraction?.(person.id);
    this.add("npc", person.name, reply);
    this.bubble(person.id, reply);
  }

  /** Runs a line that is a command and says what it did; false for speech. */
  private ran(text: string): boolean {
    const done = this.deps.command?.(text);
    if (done !== undefined) this.add("system", "", done);
    return done !== undefined;
  }

  /** The nearest NPC in the player's frontal cone. */
  private addressee(): ChatPerson | undefined {
    const cone = this.deps.cone();
    return cone ? nearestInCone(cone, this.deps.spot().roomId, this.deps.people) : undefined;
  }

  /** An NPC greets the player (SCR-170): a bubble over their head and a line in the chat. */
  greet(personId: string, text: string): void {
    const person = this.deps.people.find((p) => p.id === personId);
    this.add("npc", person?.name ?? personId, text);
    if (!this.thinking.has(personId)) this.bubble(personId, text);
  }

  /**
   * An NPC says something to another one (SCR-1111): a bubble only, never the chat log, and
   * not over a bubble that is already up.
   */
  mutter(personId: string, text: string): void {
    if (!this.thinking.has(personId) && !this.timers.has(personId)) this.bubble(personId, text);
  }

  /** The player has a thought: a cloud over their head and a line in the chat (SCR-854). */
  muse(text: string): void {
    this.add("system", "", `You think: "${text}"`);
    this.bubble(PLAYER_ID, text, THOUGHT_PREFIX);
  }

  private think(who: string): void {
    this.thinking.add(who);
    this.clearBubbleTimer(who);
    this.deps.speak(who, THOUGHT_BUBBLE);
  }

  private stopThinking(who: string): void {
    if (this.thinking.delete(who)) this.deps.speak(who, undefined);
  }

  private clearBubbleTimer(who: string): void {
    const clear =
      this.deps.clearTimer ??
      ((h) => {
        clearTimeout(h as number);
      });
    const old = this.timers.get(who);
    if (old !== undefined) clear(old);
    this.timers.delete(who);
  }

  /**
   * Scores `text` for social capital as `person` perceives it (SCR-090). Skipped when the
   * NPC is capped or the message repeats one they already scored (no LLM call then); an
   * invalid reply awards nothing. The scoring call counts as an AI message (SCR-160).
   */
  private async score(llm: ChatLlm, person: ChatPerson, text: string): Promise<void> {
    const social = this.deps.social;
    if (!social?.canAward(person.id)) return;
    const earlier = social.earlier(person.id);
    if (isRepeat(text, earlier)) {
      social.note?.(`social: "${text}" repeats an earlier message to ${person.name}; not scored`);
      this.add("system", "", `${person.name} has heard that before, so it did not count.`);
      return;
    }
    try {
      const reply = await llm.send(
        scoringMessages(
          this.deps.office?.() ?? {},
          { name: person.name, title: person.title, personality: person.personality },
          text,
          { span: social.span(person.id), earlier },
        ),
      );
      this.deps.onAiMessage();
      this.judge(social, person, reply, text);
    } catch (error) {
      social.note?.(`social: scoring failed (${error instanceof Error ? error.message : "error"})`);
    }
  }

  /** Awards what the scoring reply says and reports it; an unreadable reply counts nothing. */
  private judge(social: ChatSocial, person: ChatPerson, reply: string, text: string): void {
    const scores = parseScores(reply);
    if (!scores) {
      social.note?.(`social: invalid score reply for ${person.name}`);
      this.add("system", "", `${person.name}'s reaction could not be read; nothing counted.`);
      return;
    }
    const award = social.award(person.id, scores, text);
    const seen = award ? `noticed: ${socialSummary(award.scores)}` : "saw nothing to judge";
    this.add("system", "", `${person.name} ${seen}.`);
  }

  private add(from: ChatEntry["from"], name: string, text: string): void {
    this.log.push({ id: this.nextId++, from, name, text, minute: this.deps.now?.() });
    for (const fn of this.listeners) fn();
  }

  private bubble(who: string, text: string, prefix = ""): void {
    const set = this.deps.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearBubbleTimer(who);
    this.deps.speak(who, prefix + truncateBubble(text));
    this.timers.set(
      who,
      set(() => {
        this.timers.delete(who);
        this.deps.speak(who, undefined);
      }, BUBBLE_MS),
    );
  }
}
