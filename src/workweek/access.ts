import type { Blueprint } from "../plan";
import { deadlineMinute, formatDeadline } from "./time";
import type { AccessConfig, DayTime, ScenarioFiles } from "./types";

/**
 * Access (SCR-201, SCR-202): which doors and floors a variant starts with locked, and how they
 * open during the run (at a day and time, or as the reward of a task or a talk). An unlock lasts for the whole run.
 * Only the player is held back; walking coworkers have keys.
 */

/** What the player is told about a lock: the thing's name and how it opens. */
interface Lock {
  readonly id: string;
  readonly kind: "door" | "floor";
  readonly at: DayTime | undefined;
}

/** Doors or floors that just unlocked. */
export interface Unlocked {
  readonly ids: readonly string[];
  /** Their names ("Supply storage 108", "Floor 3"), for the notice. */
  readonly names: readonly string[];
  readonly by: "time" | "task" | "talk";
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
    out.set(f.id, f.name);
    for (const c of f.connections) {
      const ends = c.connects.flatMap((id) => f.spaces.find((s) => s.id === id) ?? []);
      const rooms = ends.filter((s) => s.kind === "room");
      // Between two rooms the second one is meant: connections are written from the way in.
      const named = rooms[rooms.length - 1] ?? ends[ends.length - 1];
      out.set(c.id, named?.name ?? "This door");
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
  private version = 0;

  constructor(
    private readonly config: AccessConfig | undefined,
    bank: Pick<ScenarioFiles["taskBank"], "tasks" | "epics">,
    private readonly names: ReadonlyMap<string, string> = new Map(),
    prompts: ScenarioFiles["dialogueBank"]["prompts"] = [],
  ) {
    for (const d of config?.doors ?? [])
      if (d.access === "locked")
        this.locks.set(d.connectionId, { id: d.connectionId, kind: "door", at: d.unlocksAt });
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

  /** True while the door or floor `id` is locked. */
  isLocked(id: string): boolean {
    return this.locks.has(id) && !this.open.has(id);
  }

  /** Locked, or unlocked during the run; undefined for what never had a lock. */
  status(id: string): AccessStatus | undefined {
    if (!this.locks.has(id)) return undefined;
    return this.open.has(id) ? "unlocked" : "locked";
  }

  /** The name of a door or floor ("Supply storage 108", "Floor 3"). */
  nameOf(id: string): string {
    return this.names.get(id) ?? id;
  }

  /** Names of the doors and floors a task reward unlocks, leaving out those that had no lock. */
  rewardNames(ids: readonly string[] | undefined): string[] {
    return (ids ?? []).filter((id) => this.locks.has(id)).map((id) => this.nameOf(id));
  }

  /** Why `id` cannot be used now ("Floor 3 is locked until Wed 9:00 AM."); undefined when it can. */
  message(id: string): string | undefined {
    const lock = this.locks.get(id);
    if (!lock || this.open.has(id)) return undefined;
    const until = lock.at ? ` until ${formatDeadline(lock.at)}` : "";
    const by = [
      ...(this.byTask.has(id) ? ["task"] : []),
      ...(this.byTalk.has(id) ? ["talk"] : []),
    ].join(" or ");
    const how = by === "" ? "" : ` A ${by} can unlock it${lock.at ? " sooner" : ""}.`;
    return `${this.nameOf(id)} is locked${until}.${how}`;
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

  /** Unlocks everything whose time has come at week minute `now`. */
  advance(now: number): Unlocked | undefined {
    const due = [...this.locks.values()].filter((l) => l.at && deadlineMinute(l.at) <= now);
    return this.apply(
      due.map((l) => l.id),
      "time",
    );
  }

  /** Unlocks the doors and floors a reward names; undefined when none was locked. */
  unlock(ids: readonly string[], by: "task" | "talk" = "task"): Unlocked | undefined {
    return this.apply(ids, by);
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
