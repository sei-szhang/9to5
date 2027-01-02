/** Chains that come too late and rooms that shut the player out. */
import type { WorldFiles, WorldProblem } from "../types";
import type { Blueprint } from "../../plan";
import { type RoomRef, graphOf, node, NEVER, type Edge, arrivals } from "./reach";
import {
  offersOf,
  timeline,
  type Need,
  meetingsOf,
  needsOf,
  roomsOf,
  arrival,
  type Opens,
} from "./timeline";
import { accessNames } from "../access";

/**
 * Chain check (SCR-241): every task with requirements that the scenario offers must have an offer
 * that comes late enough for them, even with no locks at all.
 */
export function checkChainTiming(
  files: WorldFiles,
  plan: Blueprint,
  startRoom?: RoomRef,
): WorldProblem[] {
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

function startsOf(files: WorldFiles, startRoom: RoomRef | undefined): readonly RoomRef[] {
  return startRoom
    ? [startRoom]
    : files.furnishingLayout.placements.filter((p) => p.canStart === true);
}

/** Everything the week asks the player to reach. */
function allNeeds(files: WorldFiles): Need[] {
  const setup = files.setup;
  const out: Need[] = meetingsOf(files).map((m) => m.need);
  for (const o of offersOf(files))
    out.push(...(o.offeredIn ? [o.offeredIn] : []), ...needsOf(files, o));
  for (const c of setup.npcPlacements)
    out.push({
      file: setup.files.setup,
      id: c.id,
      what: "The NPC",
      rooms: roomsOf(files, c.id),
      by: NEVER,
    });
  return out;
}

/** One start room with the scenario's locks. */
interface Situation {
  readonly graph: ReadonlyMap<string, readonly Edge[]>;
  readonly start: string;
  /** When each lock opens. */
  readonly opens: ReadonlyMap<string, number>;
  readonly names: ReadonlyMap<string, string>;
}

const opensIn =
  (s: Situation): Opens =>
  (id) =>
    s.opens.get(id) ?? 0;

const reachIn = (s: Situation): Map<string, number> => arrivals(s.graph, s.start, opensIn(s));

const canLeave = (reached: ReadonlyMap<string, number>): boolean =>
  [...reached.values()].filter((t) => t < NEVER).length > 1;

/** The locks that would each make `reached` true if they were open from the start. */
function blockers(
  s: Situation,
  reached: (m: ReadonlyMap<string, number>, opens: Opens) => boolean,
): string {
  const ids = [...s.opens.keys()].filter((id) => {
    const without: Opens = (x) => (x === id ? 0 : opensIn(s)(x));
    return reached(arrivals(s.graph, s.start, without), without);
  });
  const list = ids.map((id) => `${s.names.get(id) ?? id} (${id})`).join(" or ");
  return ids.length > 0 ? `the lock on ${list}` : "several locks";
}

/**
 * Whether the player is truly stuck: they can never leave the start room, or only by a reward they
 * may miss. The start room is where every day begins, so nothing else can trap them (SCR-332).
 */
function stuckProblem(
  best: Situation,
  timed: ReadonlyMap<string, number>,
  room: RoomRef,
  file: string,
): WorldProblem | undefined {
  if (!canLeave(arrivals(best.graph, best.start, () => 0))) return undefined;
  const byTime = { ...best, opens: timed };
  if (canLeave(reachIn(byTime))) return undefined;
  const lock = blockers(byTime, canLeave);
  const message = canLeave(reachIn(best))
    ? `The player starts in "${room.spaceId}" and is stuck there if they miss a reward: ${lock} opens only as a reward. Give it an unlock time too.`
    : `The player starts in "${room.spaceId}" and can never leave it: ${lock} never opens.`;
  return { file, id: room.spaceId, message };
}

/** Places of the week that locks keep the player from, even with the best results. */
function shutOut(files: WorldFiles, s: Situation): WorldProblem[] {
  const free = arrivals(s.graph, s.start, () => 0);
  const reached = reachIn(s);
  return allNeeds(files).flatMap((n) => {
    if (arrival(free, () => 0, n) === NEVER) return [];
    const at = arrival(reached, opensIn(s), n);
    if (at < n.by) return [];
    const why = blockers(s, (m, opens) => arrival(m, opens, n) < n.by);
    const when = at === NEVER ? "never opens for the player" : "opens too late";
    return [
      {
        file: n.file,
        id: n.id,
        message: `${n.what} cannot be reached${at === NEVER ? "" : " in time"}: ${why} ${when}.`,
        severity: "warning" as const,
      },
    ];
  });
}

/**
 * The spaces of each floor the player can ever be in, with the best results (SCR-1075): a room
 * behind a lock that never opens, or with no door at all, does not count toward exploring a floor.
 */
export function explorableRooms(
  files: WorldFiles,
  plan: Blueprint,
  startRoom?: RoomRef,
): Map<string, string[]> {
  const graph = graphOf(plan);
  const seen = new Set<string>();
  for (const s of startsOf(files, startRoom)) {
    const { opens } = timeline(files, files.access, graph, node(s));
    for (const [room] of arrivals(graph, node(s), (id) => opens.get(id) ?? 0)) seen.add(room);
  }
  return new Map(
    plan.floors.map((f) => [
      f.id,
      f.spaces.map((s) => s.id).filter((id) => seen.has(node({ floorId: f.id, spaceId: id }))),
    ]),
  );
}

/**
 * The softlock check (SCR-203, SCR-332). An error where the player would be truly stuck in the
 * start room. A warning for every meeting room, pickup, recipient and NPC that the locks keep
 * out of reach whatever the player does: that may be meant, so the author decides. Places the
 * player could not reach without any locks are other checks' business.
 */
export function checkSoftlocks(
  files: WorldFiles,
  plan: Blueprint,
  startRoom?: RoomRef,
): WorldProblem[] {
  const config = files.access;
  const file = files.setup.files.access;
  if (!config || file === undefined) return [];
  const graph = graphOf(plan);
  const names = accessNames(plan);
  const problems = new Map<string, WorldProblem>();
  for (const s of startsOf(files, startRoom)) {
    const start = node(s);
    const closed = config.floors.find((f) => f.floorId === s.floorId && !f.accessible);
    const best = { graph, start, names, opens: timeline(files, config, graph, start).opens };
    const stuck = closed
      ? {
          file,
          id: closed.floorId,
          message: "The player starts on this floor, so it must be accessible.",
        }
      : stuckProblem(best, timeline(files, config, graph, start, false).opens, s, file);
    for (const p of stuck ? [stuck] : shutOut(files, best))
      problems.set(`${p.file}|${p.id ?? ""}|${p.message}`, p);
  }
  return [...problems.values()];
}
