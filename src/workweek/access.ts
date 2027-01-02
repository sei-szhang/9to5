import { COMPUTER_WORDS, type StationWords } from "./starting-point";
import type { Blueprint } from "../plan";
import { roomLine } from "../world";
import { deadlineMinute, formatDeadline } from "./time";
import type { AccessConfig, DayTime, WorldFiles } from "./types";

/**
 * Access (SCR-201, SCR-202): which doors and floors a scenario starts with locked, and how they
 * open during the run (at a day and time, or as the reward of a task or a talk). An unlock lasts for the whole run.
 * Only the player is held back; walking NPCs have keys.
 */

/** What the player is told about a lock: the thing's name and how it opens. */
interface Lock {
  readonly id: string;
  readonly kind: "door" | "floor";
  readonly at: DayTime | undefined;
  /** The task whose acceptance opens it (SCR-1010). */
  readonly onAccept?: string | undefined;
}

/** How a task is first offered: the deadline of that offer, and whether it comes by mail. */
export interface FirstOffer {
  readonly by: DayTime;
  readonly mail: boolean;
}

/**
 * The first offer of every task by mail or by an NPC. Meeting tasks are left out: they are
 * accepted with their meeting, which the player may decline.
 */
export function firstOffers(
  files: Pick<WorldFiles, "setup" | "playerSchedule">,
): Map<string, FirstOffer> {
  const out = new Map<string, FirstOffer>();
  const add = (taskId: string, by: DayTime, mail: boolean): void => {
    const seen = out.get(taskId);
    if (!seen || deadlineMinute(by) < deadlineMinute(seen.by)) out.set(taskId, { by, mail });
  };
  for (const d of files.playerSchedule.days)
    for (const e of d.emails) for (const o of e.offers ?? []) add(o.taskId, o.deadline, true);
  for (const c of files.setup.npcPlacements)
    for (const d of c.days)
      if (d.offer?.type === "task") add(d.offer.taskId, d.offer.deadline, false);
  return out;
}

/** Doors or floors that just unlocked. */
export interface Unlocked {
  readonly ids: readonly string[];
  /** Their names ("Supply storage 108", "Floor 3"), for the notice. */
  readonly names: readonly string[];
  readonly by: "time" | "task" | "talk" | "accept" | "cheat";
}

/** Access of one door or floor, for the map. */
export type AccessStatus = "locked" | "unlocked";

/**
 * Names of a blueprint's doors and floors by id: a door is named after the room it opens
 * ("Supply storage 108"), not the corridor in front of it.
 */
export function accessNames(plan: Blueprint): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of plan.floors) {
    out.set(f.id, f.label);
    for (const c of f.connections) {
      const ends = c.connects.flatMap((id) => f.spaces.find((s) => s.id === id) ?? []);
      const rooms = ends.filter((s) => s.kind === "room");
      // Between two rooms the second one is meant: connections are written from the way in.
      const named = rooms[rooms.length - 1] ?? ends[ends.length - 1];
      out.set(c.id, named ? roomLine(named.label, named.description) : "This door");
    }
  }
  return out;
}

/** The locks of a run and what has been unlocked so far. */
export class AccessState {
  private readonly locks = new Map<string, Lock>();
  private readonly open = new Set<string>();
  private readonly byTask: ReadonlySet<string>;
  private readonly byTalk: ReadonlySet<string>;
  private readonly titles: ReadonlyMap<string, string>;
  private version = 0;
  private exits: ReadonlySet<string> = new Set();
  private whyShut: () => string | undefined = () => undefined;

  constructor(
    private readonly config: AccessConfig | undefined,
    bank: Pick<WorldFiles["taskBank"], "tasks" | "epics">,
    private readonly names: ReadonlyMap<string, string> = new Map(),
    prompts: WorldFiles["questionBank"]["reputation"] = [],
    private readonly offers: ReadonlyMap<string, FirstOffer> = new Map(),
    /** What a mail lock tells the player to check (SCR-2000). */
    private readonly words: StationWords = COMPUTER_WORDS,
  ) {
    for (const d of config?.doors ?? [])
      if (d.access === "locked")
        this.locks.set(d.connectionId, {
          id: d.connectionId,
          kind: "door",
          at: d.unlocksAt,
          onAccept: d.unlocksOnAccept,
        });
    this.titles = new Map(bank.tasks.map((t) => [t.id, t.title]));
    for (const f of config?.floors ?? [])
      if (!f.accessible)
        this.locks.set(f.floorId, { id: f.floorId, kind: "floor", at: f.unlocksAt });
    this.byTask = new Set(
      [...bank.tasks, ...(bank.epics ?? [])].flatMap((t) => t.reward?.unlock ?? []),
    );
    this.byTalk = new Set(prompts.flatMap((p) => p.choices.flatMap((c) => c.reward.unlock ?? [])));
  }

  /** Changes whenever something unlocks (or a save is restored). */
  get revision(): number {
    return this.version;
  }

  /** Ids unlocked so far, for the save. */
  get unlocked(): ReadonlySet<string> {
    return this.open;
  }

  /**
   * The doors out of the building (SCR-2591): shut while `whyShut` says why. They are kept apart
   * from the locks, since they shut again each morning and hold no room back.
   */
  watchExits(ids: Iterable<string>, whyShut: () => string | undefined): void {
    this.exits = new Set(ids);
    this.whyShut = whyShut;
  }

  /** True while the ways out can be used; changes during a day without a new {@link revision}. */
  get exitsOpen(): boolean {
    return this.exits.size > 0 && this.whyShut() === undefined;
  }

  /** True while the door or floor `id` is locked. */
  isLocked(id: string): boolean {
    return this.locks.has(id) && !this.open.has(id);
  }

  /** Locked, or unlocked during the run; undefined for what never had a lock. */
  status(id: string): AccessStatus | undefined {
    if (this.exits.has(id)) return this.whyShut() === undefined ? "unlocked" : "locked";
    if (!this.locks.has(id)) return undefined;
    return this.open.has(id) ? "unlocked" : "locked";
  }

  /** The name of a door or floor ("Supply storage 108", "Floor 3"). */
  nameOf(id: string): string {
    if (this.exits.has(id)) return "The way out";
    return this.names.get(id) ?? id;
  }

  /** Names of the doors and floors a task reward unlocks, leaving out those that had no lock. */
  rewardNames(ids: readonly string[] | undefined): string[] {
    return (ids ?? []).filter((id) => this.locks.has(id)).map((id) => this.nameOf(id));
  }

  /**
   * Why `id` cannot be used now ("Floor 3 is locked until Wed 9:00 AM."); undefined when it can.
   * `leadsTo` is the room behind a door from where the player stands (SCR-2590).
   */
  message(id: string, leadsTo?: string): string | undefined {
    if (this.exits.has(id)) return this.whyShut();
    const lock = this.locks.get(id);
    if (!lock || this.open.has(id)) return undefined;
    const name = leadsTo ?? this.nameOf(id);
    const until = lock.at ? ` until ${formatDeadline(lock.at)}` : "";
    if (lock.onAccept !== undefined) {
      const title = `“${this.titles.get(lock.onAccept) ?? lock.onAccept}”`;
      const mail = this.offers.get(lock.onAccept)?.mail === true;
      const what = mail ? `Check your ${this.words.name} and accept ${title}` : `Accept ${title}`;
      const when = lock.at ? "to open it sooner" : "first";
      return `${name} is locked${until}. ${what} ${when}.`;
    }
    const by = [
      ...(this.byTask.has(id) ? ["task"] : []),
      ...(this.byTalk.has(id) ? ["talk"] : []),
    ].join(" or ");
    const how = by === "" ? "" : ` A ${by} can unlock it${lock.at ? " sooner" : ""}.`;
    return `${name} is locked${until}.${how}`;
  }

  /**
   * What a finished task or answer did to the locks its reward names, for the dialog (SCR-331):
   * "Unlocks the door to Supply storage 108.", or which of them stay locked after a bad result.
   */
  resultText(ids: readonly string[] | undefined, good: boolean): string | undefined {
    const named = (ids ?? []).flatMap((id) => {
      const lock = this.locks.get(id);
      if (!lock || (!good && this.open.has(id))) return [];
      return [lock.kind === "door" ? `the door to ${this.nameOf(id)}` : this.nameOf(id)];
    });
    const what = named.join(" and ");
    if (what === "") return undefined;
    if (good) return `Unlocks ${what}.`;
    return `${what.charAt(0).toUpperCase()}${what.slice(1)} ${named.length > 1 ? "stay" : "stays"} locked.`;
  }

  /** Doors that stand open at the start of a day. */
  openAtStart(): ReadonlySet<string> {
    return new Set(
      (this.config?.doors ?? []).filter((d) => d.state === "open").map((d) => d.connectionId),
    );
  }

  /** True while a locked door waits for a task offered by mail to be accepted (SCR-1010). */
  awaitsMail(): boolean {
    return [...this.locks.values()].some(
      (l) => l.onAccept !== undefined && !this.open.has(l.id) && this.offers.get(l.onAccept)?.mail,
    );
  }

  /** What accepting `taskId` opens right now, to say with its offer (SCR-1132). */
  acceptText(taskId: string): string | undefined {
    const doors = [...this.locks.values()].filter(
      (l) => l.onAccept === taskId && !this.open.has(l.id),
    ).length;
    if (doors === 0) return undefined;
    return `Accepting it unlocks the ${doors > 1 ? "doors" : "door"}.`;
  }

  /** Unlocks the doors that wait for `taskId` to be accepted. */
  accepted(taskId: string): Unlocked | undefined {
    const ids = [...this.locks.values()].filter((l) => l.onAccept === taskId).map((l) => l.id);
    return this.apply(ids, "accept");
  }

  /**
   * Unlocks everything whose time has come at week minute `now`. A door that waits for a task also
   * opens at the deadline of its first offer, so a player who let it lapse is never shut in.
   */
  advance(now: number): Unlocked | undefined {
    const past = (t: DayTime | undefined): boolean => !!t && deadlineMinute(t) <= now;
    const due = [...this.locks.values()].filter(
      (l) => past(l.at) || (l.onAccept !== undefined && past(this.offers.get(l.onAccept)?.by)),
    );
    return this.apply(
      due.map((l) => l.id),
      "time",
    );
  }

  /** Unlocks the doors and floors a reward names; undefined when none was locked. */
  unlock(ids: readonly string[], by: "task" | "talk" = "task"): Unlocked | undefined {
    return this.apply(ids, by);
  }

  /** Unlocks every door and floor (the tester code /unl). */
  unlockAll(): Unlocked | undefined {
    return this.apply([...this.locks.keys()], "cheat");
  }

  /** Puts the unlocks of a save back. */
  restore(ids: Iterable<string>): void {
    this.open.clear();
    for (const id of ids) if (this.locks.has(id)) this.open.add(id);
    this.version += 1;
  }

  private apply(ids: readonly string[], by: Unlocked["by"]): Unlocked | undefined {
    const fresh = ids.filter((id) => this.isLocked(id));
    if (fresh.length === 0) return undefined;
    for (const id of fresh) this.open.add(id);
    this.version += 1;
    return { ids: fresh, names: fresh.map((id) => this.nameOf(id)), by };
  }
}
