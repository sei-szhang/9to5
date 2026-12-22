/** What an event is about; it decides which chat window tab lists it. */
export type EventKind = "mail" | "reward" | "info";

/** A button on a notification ("Details"). */
export interface NotifyAction {
  readonly label: string;
  readonly run: () => void;
}

/**
 * The chat window tabs that list events (SCR-440): Notifications asks for the player's attention
 * (mail, meeting invitations, a meeting starting); Updates reports what happened (rewards,
 * Reputation, finished tasks, unlocks and other notices).
 */
export type EventTab = "notifications" | "updates";

/** The tab that lists events of this kind. */
export function eventTab(kind: EventKind): EventTab {
  return kind === "mail" ? "notifications" : "updates";
}

/** One line of those tabs: a notification the player was shown. */
export interface GameEvent {
  readonly id: number;
  readonly kind: EventKind;
  readonly text: string;
  /** Week minute in game time; undefined without a clock. */
  readonly minute: number | undefined;
  readonly action?: NotifyAction | undefined;
}

/**
 * The history of notifications ("events"): new mail, task rewards (finished work talks too). Free of
 * the DOM; the chat window's Notifications and Updates tabs read it.
 */
export class EventLog {
  readonly entries: GameEvent[] = [];
  private nextId = 1;

  /** `clock` gives the game's week minute now (undefined without a clock). */
  constructor(private readonly clock: () => number | undefined) {}

  /** The game's week minute now, for time stamps. */
  now(): number | undefined {
    return this.clock();
  }
  private readonly listeners = new Set<() => void>();

  /** Appends an event stamped with the game time and tells the listeners. */
  add(kind: EventKind, text: string, action?: NotifyAction): void {
    this.entries.push({ id: this.nextId++, kind, text, minute: this.clock(), action });
    for (const fn of this.listeners) fn();
  }

  /** Puts the history back to `entries`, as when a day is reloaded (SCR-781). */
  restore(entries: readonly GameEvent[]): void {
    this.entries.splice(0, this.entries.length, ...entries);
    for (const fn of this.listeners) fn();
  }

  /** Calls `fn` after the log changes; returns the unsubscribe function. */
  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}
