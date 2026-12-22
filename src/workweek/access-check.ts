import { polygonContains } from "../core";
import type { Blueprint } from "../plan";
import { accessNames } from "./access";
import { deadlineMinute, minutesOf, weekMinute } from "./time";
import {
  type AccessConfig,
  type DayTime,
  type MeetingCandidate,
  type ScenarioFiles,
  type ScenarioProblem,
  type TaskDefinition,
} from "./types";

/** A room by floor and space id. */
export interface RoomRef {
  readonly floorId: string;
  readonly spaceId: string;
}

const node = (r: RoomRef): string => `${r.floorId}/${r.spaceId}`;
const RUN_START = weekMinute(0, "09:00");
const NEVER = Number.POSITIVE_INFINITY;

/** One way from a space to another, and the locks that must be open to take it. */
interface Edge {
  readonly to: string;
  readonly locks: readonly string[];
}

/** Spaces of every floor, joined by doors, openings, stairs and elevators. */
function graphOf(plan: Blueprint): Map<string, Edge[]> {
  const out = new Map<string, Edge[]>();
  const add = (from: string, to: string, locks: readonly string[]): void => {
    out.set(from, [...(out.get(from) ?? []), { to, locks }]);
  };
  for (const f of plan.floors)
    for (const c of f.connections) {
      const [a, b] = c.connects.map((spaceId) => ({ floorId: f.id, spaceId }));
      if (!a || !b || c.connects.includes("outside")) continue;
      add(node(a), node(b), [c.id]);
      add(node(b), node(a), [c.id]);
    }
  for (const c of plan.connectors) {
    const stops = c.stops.flatMap((s) => {
      const floor = plan.floors.find((f) => f.id === s.floor);
      const space = floor?.spaces.find((x) => polygonContains(x.polygon, s.at));
      return floor && space ? [{ floorId: floor.id, spaceId: space.id, level: floor.level }] : [];
    });
    stops.sort((a, b) => a.level - b.level);
    // Going to a floor needs that floor open; leaving one is always possible.
    // Stairs go one stop up or down at a time (doc 08 §6); an elevator goes to any stop.
    stops.forEach((from, i) => {
      stops.forEach((to, j) => {
        if (i === j || (c.kind === "stairs" && Math.abs(i - j) > 1)) return;
        add(node(from), node(to), [to.floorId]);
      });
    });
  }
  return out;
}

/** Earliest week minute the player can be in each space, when lock `id` opens at `opens(id)`. */
function arrivals(
  graph: ReadonlyMap<string, readonly Edge[]>,
  start: string,
  opens: (id: string) => number,
): Map<string, number> {
  const best = new Map([[start, RUN_START]]);
  const queue = [start];
  for (let from = queue.shift(); from !== undefined; from = queue.shift()) {
    const at = best.get(from) ?? NEVER;
    for (const e of graph.get(from) ?? []) {
      const t = Math.max(at, ...e.locks.map(opens));
      if (t >= (best.get(e.to) ?? NEVER)) continue;
      best.set(e.to, t);
      queue.push(e.to);
    }
  }
  return best;
}

/** Something the player must get to: any of `rooms`, by week minute `by`. */
interface Need {
  readonly file: string;
  readonly id: string;
  /** "The meeting room", "The pickup of task …". */
  readonly what: string;
  readonly rooms: readonly string[];
  /** Doors that must be open as well: the player is put in front of a meeting's entrance. */
  readonly doors?: readonly string[];
  readonly by: number;
}

/** One offer of a task: when and where the player can take it, and until when it can be done. */
interface TaskOffer {
  readonly id: string;
  readonly file: string;
  readonly task: TaskDefinition;
  readonly from: number;
  readonly by: number;
  /** The coworker who offers it, or its meeting; none for a mail offer. */
  readonly offeredIn: Need | undefined;
}

/** The meetings the days may draw, as something to reach while they can be joined. */
function meetingsOf(
  files: ScenarioFiles,
): { need: Need; candidate: MeetingCandidate; end: number }[] {
  return files.playerSchedule.days.flatMap((d) =>
    d.meetingCandidates.flatMap((candidate) => {
      const room = files.setup.roomBindings.find((r) => r.key === candidate.roomKey);
      if (!room) return [];
      const need: Need = {
        file: files.setup.files.playerSchedule,
        id: candidate.id,
        what: "The meeting room",
        rooms: [node(room)],
        doors: [room.entranceConnectionId],
        by: weekMinute(d.day, candidate.start) + files.rules.meeting.joinCutoffMinutes,
      };
      return [{ need, candidate, end: weekMinute(d.day, candidate.end) }];
    }),
  );
}

/** The rooms a coworker can be found in. */
function roomsOf(files: ScenarioFiles, coworkerId: string): string[] {
  const c = files.setup.coworkerPlacements.find((x) => x.id === coworkerId);
  if (!c) return [];
  const rooms = [c.spaceId, ...(c.walk?.where.rooms ?? [])];
  return rooms.map((spaceId) => node({ floorId: c.floorId, spaceId }));
}

/** Every offer of the week: mail, coworkers and the tasks of meetings. */
function offersOf(files: ScenarioFiles): TaskOffer[] {
  const tasks = new Map(files.taskBank.tasks.map((t) => [t.id, t]));
  const out: TaskOffer[] = [];
  const add = (o: Omit<TaskOffer, "task">, taskId: string): void => {
    const task = tasks.get(taskId);
    if (task) out.push({ ...o, task });
  };
  for (const d of files.playerSchedule.days)
    for (const e of d.emails)
      for (const o of e.offers ?? [])
        add(
          {
            id: o.id,
            file: files.setup.files.playerSchedule,
            from: weekMinute(d.day, e.at),
            by: deadlineMinute(o.deadline),
            offeredIn: undefined,
          },
          o.taskId,
        );
  for (const c of files.setup.coworkerPlacements)
    for (const d of c.days) {
      if (d.offer?.type !== "task") continue;
      const id = `${c.id}/${d.day}`;
      const file = files.setup.files.setup;
      const by = deadlineMinute(d.offer.deadline);
      const offeredIn: Need = {
        file,
        id,
        what: `The coworker who offers task "${d.offer.taskId}"`,
        rooms: roomsOf(files, c.id),
        // The offer is only there on its own day.
        by: Math.min(by, weekMinute(d.day, "17:00")),
      };
      add({ id, file, from: weekMinute(d.day, "09:00"), by, offeredIn }, d.offer.taskId);
    }
  for (const { need, candidate, end } of meetingsOf(files)) {
    const from = need.by - files.rules.meeting.joinCutoffMinutes;
    const meeting = files.scheduleBank.meetings.find((m) => m.id === candidate.meetingId);
    for (const taskId of meeting?.taskIds ?? [])
      add({ id: need.id, file: need.file, from, by: end, offeredIn: need }, taskId);
  }
  return out;
}

/** The places a task sends the player to, in order. */
function needsOf(files: ScenarioFiles, o: TaskOffer): Need[] {
  const a = o.task.activity;
  const need = (what: string, rooms: readonly string[]): Need => ({
    file: o.file,
    id: o.id,
    what: `${what} of task "${o.task.id}"`,
    rooms,
    by: o.by,
  });
  const person = (key: string): string[] => {
    const b = files.setup.personBindings.find((x) => x.key === key);
    return b ? roomsOf(files, b.coworkerId) : [];
  };
  if (a.type === "talk") return [need("The coworker", person(a.personKey))];
  if (a.type !== "fetch") return [];
  const placementId = files.setup.objectBindings.find((b) => b.key === a.pickupKey)?.placementId;
  const pickup = files.furnishingLayout.placements.filter((p) => p.id === placementId).map(node);
  const room = files.setup.roomBindings.filter((b) => b.key === a.recipientKey).map(node);
  return [need("The pickup", pickup), need("The recipient", [...person(a.recipientKey), ...room])];
}

/** When the player can first be where `n` asks, with the doors it names open. */
function arrival(e: ReadonlyMap<string, number>, opens: (id: string) => number, n: Need): number {
  const inRoom = Math.min(NEVER, ...n.rooms.map((r) => e.get(r) ?? NEVER));
  return Math.max(inRoom, ...(n.doors ?? []).map(opens));
}

/** When each lock opens by itself; never for those only a task opens. */
function timedOpenings(config: AccessConfig | undefined): Map<string, number> {
  const opens = new Map<string, number>();
  const at = (d: DayTime | undefined): number => (d ? deadlineMinute(d) : NEVER);
  for (const d of config?.doors ?? [])
    if (d.access === "locked") opens.set(d.connectionId, at(d.unlocksAt));
  for (const f of config?.floors ?? []) if (!f.accessible) opens.set(f.floorId, at(f.unlocksAt));
  return opens;
}

/**
 * When each lock opens at the earliest, starting in `start`: at its time, or when the player can
 * first finish a task or an epic that unlocks it; and when each task can first be finished, after
 * the tasks it requires (SCR-241). Repeats until nothing gets earlier, so a task whose place is
 * behind its own lock never opens it.
 */
function timeline(
  files: ScenarioFiles,
  config: AccessConfig | undefined,
  graph: ReadonlyMap<string, readonly Edge[]>,
  start: string,
): { readonly opens: Map<string, number>; readonly finished: Map<string, number> } {
  const opens = timedOpenings(config);
  const offers = offersOf(files);
  const finished = new Map<string, number>();
  const epics = files.taskBank.epics ?? [];
  for (let changed = true; changed;) {
    changed = false;
    const open = (id: string): number => opens.get(id) ?? 0;
    const e = arrivals(graph, start, open);
    const unlock = (ids: readonly string[] | undefined, when: number): void => {
      for (const id of ids ?? []) {
        if (when >= (opens.get(id) ?? 0)) continue;
        opens.set(id, when);
        changed = true;
      }
    };
    for (const o of offers) {
      const ready = Math.max(
        o.from,
        ...(o.task.requires ?? []).map((r) => finished.get(r) ?? NEVER),
      );
      const taken = o.offeredIn ? Math.max(ready, arrival(e, open, o.offeredIn)) : ready;
      if (o.offeredIn && taken >= o.offeredIn.by) continue;
      const done = Math.max(taken, ...needsOf(files, o).map((n) => arrival(e, open, n)));
      if (done >= o.by) continue;
      if (done < (finished.get(o.task.id) ?? NEVER)) {
        finished.set(o.task.id, done);
        changed = true;
      }
      unlock(o.task.reward.unlock, done);
    }
    for (const epic of epics) {
      const tasks = files.taskBank.tasks.filter((t) => t.epicId === epic.id);
      unlock(epic.reward?.unlock, Math.max(...tasks.map((t) => finished.get(t.id) ?? NEVER)));
    }
  }
  return { opens, finished };
}

/**
 * Chain check (SCR-241): every task with requirements that the variant offers must have an offer
 * that comes late enough for them, even with no locks at all.
 */
export function checkChainTiming(
  files: ScenarioFiles,
  plan: Blueprint,
  startRoom?: RoomRef,
): ScenarioProblem[] {
  const chained = new Map(
    offersOf(files)
      .filter((o) => o.task.requires)
      .map((o) => [o.task.id, o]),
  );
  if (chained.size === 0) return [];
  const starts = startsOf(files, startRoom);
  const graph = graphOf(plan);
  const times = starts.map((s) => timeline(files, undefined, graph, node(s)).finished);
  return [...chained.values()]
    .filter((o) => times.some((finished) => !finished.has(o.task.id)))
    .map((o) => ({
      file: o.file,
      id: o.id,
      message: `Task "${o.task.id}" can never be finished: it is not offered after the tasks it requires (${(o.task.requires ?? []).join(", ")}) can be done.`,
    }));
}

function startsOf(files: ScenarioFiles, startRoom: RoomRef | undefined): readonly RoomRef[] {
  return startRoom
    ? [startRoom]
    : files.furnishingLayout.placements.filter((p) => p.canStart === true);
}

/** Everything the week asks the player to reach. */
function allNeeds(files: ScenarioFiles): Need[] {
  const setup = files.setup;
  const out: Need[] = meetingsOf(files).map((m) => m.need);
  for (const o of offersOf(files))
    out.push(...(o.offeredIn ? [o.offeredIn] : []), ...needsOf(files, o));
  for (const c of setup.coworkerPlacements)
    out.push({
      file: setup.files.setup,
      id: c.id,
      what: "The coworker",
      rooms: roomsOf(files, c.id),
      by: NEVER,
    });
  return out;
}

/**
 * The softlock check (SCR-203): with the variant's locks, the player must be able to leave the
 * start room and reach every meeting room, pickup, recipient and task-giving coworker in time.
 * Places the player could not reach without any locks are other checks' business. A lock that never
 * opens is fine while nothing the week needs is behind it.
 */
export function checkSoftlocks(
  files: ScenarioFiles,
  plan: Blueprint,
  startRoom?: RoomRef,
): ScenarioProblem[] {
  const config = files.access;
  const file = files.setup.files.access;
  if (!config || file === undefined) return [];
  const graph = graphOf(plan);
  const names = accessNames(plan);
  const starts = startsOf(files, startRoom);
  const problems = new Map<string, ScenarioProblem>();
  const report = (p: ScenarioProblem): void => {
    problems.set(`${p.file}|${p.id ?? ""}|${p.message}`, p);
  };
  for (const s of starts) {
    const start = node(s);
    const closed = config.floors.find((f) => f.floorId === s.floorId && !f.accessible);
    if (closed) {
      report({
        file,
        id: closed.floorId,
        message: "The player starts on this floor, so it must be accessible.",
      });
      continue;
    }
    const { opens } = timeline(files, config, graph, start);
    const open = (id: string): number => opens.get(id) ?? 0;
    const free = arrivals(graph, start, () => 0);
    const e = arrivals(graph, start, open);
    /** Locks that would each make `rooms` reachable by `by` if they were open from the start. */
    const blockers = (
      reached: (m: ReadonlyMap<string, number>, opens: (id: string) => number) => boolean,
    ): string => {
      const ids = [...opens.keys()].filter((id) => {
        const without = (x: string): number => (x === id ? 0 : open(x));
        return reached(arrivals(graph, start, without), without);
      });
      const list = ids.map((id) => `${names.get(id) ?? id} (${id})`).join(" or ");
      return ids.length > 0 ? `the lock on ${list}` : "several locks";
    };
    if (free.size > 1 && [...e.values()].filter((t) => t < NEVER).length === 1) {
      report({
        file,
        id: s.spaceId,
        message: `The player starts in "${s.spaceId}" and can never leave it: ${blockers((m) => m.size > 1)} never opens.`,
      });
      continue;
    }
    for (const n of allNeeds(files)) {
      if (arrival(free, () => 0, n) === NEVER) continue;
      const at = arrival(e, open, n);
      if (at < n.by) continue;
      const why = blockers((m, without) => arrival(m, without, n) < n.by);
      const when = at === NEVER ? "never opens for the player" : "opens too late";
      report({
        file: n.file,
        id: n.id,
        message: `${n.what} cannot be reached${at === NEVER ? "" : " in time"}: ${why} ${when}.`,
      });
    }
  }
  return [...problems.values()];
}

function doorKindProblem(id: string, kind: string | undefined): string | undefined {
  if (kind === undefined) return `Unknown door "${id}".`;
  if (kind === "opening") return "An opening has no door to open or lock.";
  if (kind === "elevator-door")
    return "Elevator doors have no access of their own; make the floor inaccessible instead.";
  return undefined;
}

function unlockTimeProblem(locked: boolean, at: DayTime | undefined): string | undefined {
  if (!at) return undefined;
  if (!locked) return "Only something locked can have unlocksAt.";
  const m = minutesOf(at.at);
  return m >= minutesOf("09:00") && m < minutesOf("17:00")
    ? undefined
    : `Unlock time ${at.at} is outside the workday (09:00–16:59).`;
}

/** Task rewards may only unlock doors and floors of the blueprint. */
function checkUnlockRewards(
  files: ScenarioFiles,
  known: (id: string) => boolean,
): ScenarioProblem[] {
  return [...files.taskBank.tasks, ...(files.taskBank.epics ?? [])].flatMap((t) =>
    (t.reward?.unlock ?? [])
      .filter((id) => !known(id))
      .map((id) => ({
        file: files.setup.files.taskBank,
        id: t.id,
        message: `The reward unlocks "${id}", which is not a door or floor of the blueprint.`,
      })),
  );
}

/** Reference and shape checks of the access config against the blueprint (SCR-201). */
export function checkAccessConfig(files: ScenarioFiles, plan: Blueprint): ScenarioProblem[] {
  const doors = new Map(plan.floors.flatMap((f) => f.connections.map((c) => [c.id, c.kind])));
  const floors = new Set(plan.floors.map((f) => f.id));
  const out = checkUnlockRewards(files, (id) => doors.has(id) || floors.has(id));
  const config = files.access;
  const file = files.setup.files.access;
  if (!config || file === undefined) return out;
  const add = (id: string, message: string): void => void out.push({ file, id, message });
  if (config.buildingId !== plan.building.id)
    add(config.buildingId, "The access config's building id differs from the plan's.");
  const seen = new Set<string>();
  const once = (id: string): void => {
    if (seen.has(id)) add(id, "Listed more than once.");
    seen.add(id);
  };
  for (const d of config.doors) {
    const id = d.connectionId;
    once(id);
    for (const message of [
      doorKindProblem(id, doors.get(id)),
      d.access === "locked" && d.state === "open" ? "A locked door must be closed." : undefined,
      unlockTimeProblem(d.access === "locked", d.unlocksAt),
    ])
      if (message !== undefined) add(id, message);
  }
  for (const f of config.floors) {
    once(f.floorId);
    if (!floors.has(f.floorId)) add(f.floorId, `Unknown floor "${f.floorId}".`);
    const time = unlockTimeProblem(!f.accessible, f.unlocksAt);
    if (time !== undefined) add(f.floorId, time);
  }
  return out;
}

/** The access checks of one variant: references first, then softlocks when those are clean. */
export function checkAccess(
  files: ScenarioFiles,
  plan: Blueprint,
  startRoom?: RoomRef,
): ScenarioProblem[] {
  const refs = checkAccessConfig(files, plan);
  if (refs.length > 0) return refs;
  const chains = checkChainTiming(files, plan, startRoom);
  return chains.length > 0 ? chains : checkSoftlocks(files, plan, startRoom);
}
