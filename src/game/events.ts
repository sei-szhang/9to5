/** What an event is about; the Events tab colors by it. */
export type EventKind = "mail" | "reward" | "info";

/** One line of the Events tab: a notification the player was shown. */
export interface GameEvent {
  readonly id: number;
  readonly kind: EventKind;
  readonly text: string;
  /** Week minute in game time; undefined without a clock (Free Play). */
  readonly minute: number | undefined;
}

/**
 * The history of notifications ("events"): new mail, task rewards (finished work talks too). Free of
 * the DOM; the chat window's Events tab reads it.
 */
export class EventLog {
  readonly entries: GameEvent[] = [];
  private nextId = 1;

  /** `clock` gives the game's week minute now (undefined without a clock, as in Free Play). */
  constructor(private readonly clock: () => number | undefined) {}

  /** The game's week minute now, for time stamps. */
  now(): number | undefined {
    return this.clock();
  }
  private readonly listeners = new Set<() => void>();

  /** Appends an event stamped with the game time and tells the listeners. */
  add(kind: EventKind, text: string): void {
    this.entries.push({ id: this.nextId++, kind, text, minute: this.clock() });
    for (const fn of this.listeners) fn();
  }

  /** Calls `fn` after the log changes; returns the unsubscribe function. */
  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}
