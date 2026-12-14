import type { Condition, Meter } from "./schema";
import { parseClock } from "./time";

/** Run state that conditions read (Phase 2 `rules` provides it). */
export interface ConditionState {
  readonly flags: ReadonlySet<string>;
  readonly day: number;
  /** Game minutes since midnight. */
  readonly minuteOfDay: number;
  readonly meters: Readonly<Record<Meter, number>>;
  readonly ep: number;
  readonly skills: ReadonlySet<string>;
  readonly items: ReadonlyMap<string, number>;
  readonly talkingPoints: ReadonlySet<string>;
  questState(id: string): "notStarted" | "active" | "completed" | "failed" | "closed";
  trainingState(id: string): "notTaken" | "passed" | "failed";
}

/** Evaluates a condition (doc 13 §3). Pure and deterministic. */
export function evaluateCondition(c: Condition, s: ConditionState): boolean {
  if ("all" in c) return c.all.every((x) => evaluateCondition(x, s));
  if ("any" in c) return c.any.some((x) => evaluateCondition(x, s));
  if ("not" in c) return !evaluateCondition(c.not, s);
  return evaluateProgress(c, s) ?? evaluateClockAndMeters(c, s) ?? false;
}

/** Flags, quests, trainings, skills, items and talking points; undefined for other kinds. */
function evaluateProgress(c: Condition, s: ConditionState): boolean | undefined {
  if ("flag" in c) return s.flags.has(c.flag);
  if ("quest" in c) return s.questState(c.quest) === c.state;
  if ("training" in c) return s.trainingState(c.training) === c.state;
  if ("skill" in c) return s.skills.has(c.skill);
  if ("item" in c) return (s.items.get(c.item) ?? 0) > 0;
  if ("talkingPoint" in c) return s.talkingPoints.has(c.talkingPoint);
  return undefined;
}

/** Day, time, meters and EP; undefined for other kinds. */
function evaluateClockAndMeters(c: Condition, s: ConditionState): boolean | undefined {
  if ("dayAtLeast" in c) return s.day >= c.dayAtLeast;
  if ("dayAtMost" in c) return s.day <= c.dayAtMost;
  if ("timeAfter" in c) return s.minuteOfDay >= (parseClock(c.timeAfter) ?? Infinity);
  if ("timeBefore" in c) return s.minuteOfDay < (parseClock(c.timeBefore) ?? -Infinity);
  if ("meterBelow" in c) return s.meters[c.meterBelow.meter] < c.meterBelow.value;
  if ("meterAbove" in c) return s.meters[c.meterAbove.meter] > c.meterAbove.value;
  if ("epAtLeast" in c) return s.ep >= c.epAtLeast;
  return undefined;
}
