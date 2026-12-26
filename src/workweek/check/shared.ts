import {
  WEEKDAYS,
  type DayTime,
  type ReputationGate,
  type Weekday,
  type WorldProblem,
} from "../types";
import { type Blueprint } from "../../plan";
import { deadlineMinute, minutesOf } from "../time";

/** Where checks put their problems. */
export type Out = WorldProblem[];

/** The workday starts. */
export const DAY_START = "09:00";

/** The workday ends. */
export const DAY_END = "17:00";

/** Floors and spaces of the plan, for reference checks. */
export interface PlanIndex {
  readonly buildingId: string | undefined;
  readonly spaces: ReadonlyMap<string, readonly (readonly [number, number])[]>;
  readonly floors: ReadonlySet<string>;
  /** Connection id → the two endpoints, per floor. */
  readonly connections: ReadonlyMap<string, readonly string[]>;
  /** Connection id → its kind (door, window-door, opening …). */
  readonly kinds: ReadonlyMap<string, string>;
}

/** A room key, `floor/space`. */
export const key = (floorId: string, id: string): string => `${floorId}/${id}`;

/** Indexes a floor plan's floors, spaces and connections. */
export function indexPlan(plan: Blueprint): PlanIndex {
  const spaces = new Map<string, readonly (readonly [number, number])[]>();
  const connections = new Map<string, readonly string[]>();
  const kinds = new Map(
    plan.floors.flatMap((f) => f.connections.map((c) => [c.id, c.kind] as const)),
  );
  for (const f of plan.floors) {
    for (const s of f.spaces) spaces.set(key(f.id, s.id), s.polygon);
    for (const c of f.connections) connections.set(key(f.id, c.id), c.connects);
  }
  return {
    buildingId: plan.building.id,
    spaces,
    floors: new Set(plan.floors.map((f) => f.id)),
    connections,
    kinds,
  };
}

/** Reports repeated ids. */
export function duplicates(file: string, ids: readonly string[], what: string, out: Out): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) out.push({ file, id, message: `Duplicate ${what} id.` });
    seen.add(id);
  }
}

/** Reports a floor or room the plan does not have. */
export function space(
  plan: PlanIndex,
  file: string,
  id: string,
  floorId: string,
  spaceId: string,
  out: Out,
): readonly (readonly [number, number])[] | undefined {
  if (!plan.floors.has(floorId)) {
    out.push({ file, id, message: `Unknown floor "${floorId}".` });
    return undefined;
  }
  const poly = plan.spaces.get(key(floorId, spaceId));
  if (!poly) out.push({ file, id, message: `Unknown space "${spaceId}" on floor "${floorId}".` });
  return poly;
}

/** Reports days the week does not have. */
export function weekdays(
  file: string,
  id: string,
  days: readonly { day: Weekday }[],
  count: number,
  out: Out,
): void {
  const wanted = WEEKDAYS.slice(0, count).join();
  if (days.map((d) => d.day).join() !== wanted) {
    const which = count === 1 ? "Monday only" : `the world's ${String(count)} days from Monday`;
    out.push({ file, id, message: `Days must be ${which} (${wanted}), once each, in order.` });
  }
}

/** Problems of a Reputation gate. */
export function gate(file: string, id: string, g: ReputationGate | undefined, out: Out): void {
  if (g?.min !== undefined && g.max !== undefined && g.min > g.max) {
    out.push({ file, id, message: "Reputation minimum is above its maximum." });
  }
}

/** A deadline must be strictly after `from` (week minute) and no later than 17:00. */
export function deadline(
  file: string,
  id: string,
  d: DayTime,
  from: number,
  count: number,
  out: Out,
): void {
  const at = minutesOf(d.at);
  if (Number.isNaN(at) || at > minutesOf(DAY_END)) {
    out.push({ file, id, message: `Deadline ${d.day} ${d.at} is not a time by 17:00.` });
  } else if (WEEKDAYS.indexOf(d.day) >= count) {
    out.push({ file, id, message: `Deadline ${d.day} ${d.at} is after the world's last day.` });
  } else if (deadlineMinute(d) <= from) {
    out.push({ file, id, message: `Deadline ${d.day} ${d.at} is not after the offer time.` });
  }
}
