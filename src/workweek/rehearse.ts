/**
 * The week worked out ahead, while the scenario loads (docs/spec/autoplay.md): the planner plays a
 * copy of the run without walking, and where a day falls short it tries leaving a task for that
 * day. Pure.
 */
import { accessNames } from "./access";
import { reachableRooms } from "./access-check";
import { nextStep, performStep, stepKey, type PlanStep, type WeekPlan } from "./autoplay";
import { WorkWeekRun } from "./run";
import type { Scenario } from "./scenario";
import { deadlineMinute, minutesOf, weekMinute } from "./time";
import { WEEKDAYS } from "./types";

/** Game minutes a step is taken to cost, walking included. */
const STEP_MINUTES = 5;
/** More steps than any day has. */
const MAX_STEPS = 400;
/** Most tasks tried one at a time for a failing day. */
const MAX_TRIALS = 12;

interface Rehearsal {
  readonly passes: boolean[];
  readonly points: number;
  /** The weekday each task was finished on, and the last day it could have been. */
  readonly finished: ReadonlyMap<string, { readonly day: number; readonly last: number }>;
}

/** One day of a rehearsal. */
function rehearseDay(
  run: WorkWeekRun,
  day: number,
  plan: WeekPlan,
  reachable: (run: WorkWeekRun) => ReadonlySet<string>,
): void {
  let minute = minutesOf("09:00");
  run.advance(day, minute);
  const skip = new Set<string>();
  const to = (m: number): void => {
    minute = Math.max(minute, Math.min(m, minutesOf("17:00")));
    run.advance(day, minute);
  };
  for (let i = 0; i < MAX_STEPS; i += 1) {
    const step: PlanStep = nextStep(run, { reachable: reachable(run), plan, skip });
    if (step.kind === "day-over") return;
    if (step.kind === "wait") {
      if (step.until <= minute) return;
      to(step.until);
    } else {
      const start = startOf(run, step);
      if (start !== undefined) to(start);
      if (!performStep(run, step)) skip.add(stepKey(step));
      if (step.kind === "computer" && step.action.type === "leave-work") return;
      if (step.kind === "meeting-step") leaveWhenDone(run, step.meetingId, to);
      else to(minute + STEP_MINUTES);
    }
  }
}

/** When a step to join a meeting can be done at the earliest. */
function startOf(run: WorkWeekRun, step: PlanStep): number | undefined {
  if (step.kind !== "room" || step.action.type !== "meeting") return undefined;
  const m = run.meeting(step.action.meetingId);
  return m && minutesOf(m.start);
}

function leaveWhenDone(run: WorkWeekRun, meetingId: string, to: (minute: number) => void): void {
  const view = run.meetingView(meetingId);
  if (!view?.stepDone || view.index + 1 < view.total) return;
  const m = run.leaveMeeting(meetingId);
  if (m) to(minutesOf(m.end));
}

/** Plays a fresh run to the end of the week, moving without walking; yields between days. */
function* rehearse(
  run: WorkWeekRun,
  hold: ReadonlyMap<string, number>,
  reachable: (run: WorkWeekRun) => ReadonlySet<string>,
): Generator<undefined, Rehearsal> {
  const passes: boolean[] = [];
  for (let day = 0; day < WEEKDAYS.length; day += 1) {
    rehearseDay(run, day, { hold, passes }, reachable);
    run.advance(day, minutesOf("17:00"));
    passes.push(run.closeDay(day)?.passed ?? true);
    yield;
  }
  const finished = new Map<string, { day: number; last: number }>();
  for (const a of run.attempts.values()) {
    if (a.completedAt === undefined || a.id.startsWith("meeting:")) continue;
    const day = Math.floor(a.completedAt / 1440);
    // A deadline at 9:00 sharp leaves nothing of that day.
    const last = Math.floor((deadlineMinute(a.offer.deadline) - weekMinute(0, "09:01")) / 1440);
    finished.set(a.offer.task.id, { day, last });
  }
  return { passes, points: run.ep + run.pp, finished };
}

const passed = (r: Rehearsal): number => r.passes.filter(Boolean).length;

/** The spaces the player of a run of `scenario` can get to with the locks as they are. */
export function reachability(scenario: Scenario): (run: WorkWeekRun) => ReadonlySet<string> {
  // Every start computer reaches the same rooms, so any one will do.
  const start = scenario.world.starts[0] ?? { floorId: "", spaceId: "" };
  return (run) => reachableRooms(scenario.plan, start, (id) => run.access.isLocked(id));
}

/**
 * Works out the plan for a week of `scenario` played with `seed`, one rehearsed day per `next()` so a
 * caller can spread the work out.
 */
export function* planWeek(scenario: Scenario, seed: number): Generator<undefined, WeekPlan> {
  const names = accessNames(scenario.plan);
  const reachable = reachability(scenario);
  const freshRun = (): WorkWeekRun =>
    new WorkWeekRun(
      scenario.files,
      seed,
      new Map(),
      scenario.variant?.helpCooldownHours,
      names,
      scenario.variant,
    );
  let hold = new Map<string, number>();
  let best = yield* rehearse(freshRun(), hold, reachable);
  for (let day = 1; day < WEEKDAYS.length; day += 1) {
    if (best.passes[day]) continue;
    const movable = [...best.finished].filter(([, f]) => f.day < day && f.last >= day);
    // First one task at a time, then more of them together.
    let together = new Map(hold);
    for (const [id] of movable.slice(0, MAX_TRIALS)) {
      const one = new Map(hold).set(id, day);
      let trial = yield* rehearse(freshRun(), one, reachable);
      let kept = one;
      if (passed(trial) <= passed(best)) {
        together = new Map(together).set(id, day);
        trial = yield* rehearse(freshRun(), together, reachable);
        kept = together;
      }
      if (passed(trial) <= passed(best) || trial.points < best.points) continue;
      best = trial;
      hold = kept;
      break;
    }
  }
  return { hold, passes: best.passes };
}
