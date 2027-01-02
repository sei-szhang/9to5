/** Which answers, tasks and meetings help the day's goals. */
import type { WorkWeekRun } from "../run";
import type { Aims } from "../aims";
import { SOCIAL_AXES } from "../social";
import { type DialoguePrompt, WEEKDAYS, type TaskDefinition } from "../types";
import { today, type Goals, type PlanContext, nodeOf } from "./types";

/** The answer to an NPC's social question that helps the goals most, when one helps at all. */
export function socialAnswer(
  run: WorkWeekRun,
  npcId: string,
  needs: Aims["social"],
): number | undefined {
  if (Object.keys(needs).length === 0) return undefined;
  // Odds and stakes are on the screen, so auto play reads them too.
  const stakes = run.socialAnswerStakes(npcId) ?? [];
  const gains = (run.socialAnswerOdds(npcId) ?? []).map((odds, i) => {
    const stake = stakes[i] ?? 0;
    return SOCIAL_AXES.reduce((sum, a) => {
      const need = needs[a];
      if (need === undefined) return sum;
      // A color that has to come down is helped by a loss.
      return sum + (odds[a] / 100) * Math.min(Math.abs(need), stake * Math.sign(need));
    }, 0);
  });
  const best = Math.max(0, ...gains);
  return best > 0 ? gains.indexOf(best) : undefined;
}

/**
 * The answer to a Reputation question with the best expected result, never risking a day's
 * Reputation floor when another answer does not. A chance to open a lock counts for a lot.
 */
export function bestChoice(
  run: WorkWeekRun,
  prompt: DialoguePrompt,
  odds: Readonly<Record<string, number>>,
): { choiceId: string; breaksLimit: boolean; risk: number } | undefined {
  const { day } = today(run);
  const minimum = run.minReputation;
  const floor = Math.max(
    -Infinity,
    ...(run.scenarioRules.objectives?.find((d) => d.day === WEEKDAYS[day])?.limits ?? []).flatMap(
      (l) => (l.kind === "reputation-floor" ? [l.min] : []),
    ),
  );
  const scored = prompt.choices.map((c) => {
    const p = (odds[c.id] ?? c.reward.percent) / 100;
    const worst = p < 1 ? c.penalty.reputation : c.reward.reputation;
    const opens = (c.reward.unlock ?? []).some((id) => run.access.isLocked(id));
    // The chance this answer drops Reputation below the scenario's minimum (SCR-1450).
    const fails = (change: number): boolean => run.reputation + run.softened(change) < minimum;
    const risk = (fails(c.reward.reputation) ? p : 0) + (fails(c.penalty.reputation) ? 1 - p : 0);
    return {
      choiceId: c.id,
      risk,
      breaksLimit: run.reputation + Math.min(0, worst) < floor,
      value: p * c.reward.reputation + (1 - p) * c.penalty.reputation + (opens ? 100 * p : 0),
    };
  });
  scored.sort(
    (a, b) => a.risk - b.risk || Number(a.breaksLimit) - Number(b.breaksLimit) || b.value - a.value,
  );
  return scored[0];
}

/** What a meeting is worth: every point its tasks can pay. */
function meetingValue(run: WorkWeekRun, id: string): number {
  return run.meetingTasks(id).reduce((s, t) => s + t.reward.ep + t.reward.ppMax, 1);
}

/** Whether something `task` pays or opens is locked. */
function opens(run: WorkWeekRun, task: TaskDefinition): boolean {
  const epic = run.files.taskBank.epics?.find((e) => e.id === task.epicId);
  const onAccept = (run.files.access?.doors ?? []).flatMap((d) =>
    d.unlocksOnAccept === task.id ? [d.connectionId] : [],
  );
  return [...(task.reward.unlock ?? []), ...(epic?.reward?.unlock ?? []), ...onAccept].some((id) =>
    run.access.isLocked(id),
  );
}

/** Whether an objective needs `task`: by name, or to get through a lock. */
export function needed(run: WorkWeekRun, goals: Goals, task: TaskDefinition): boolean {
  return goals.everything || goals.tasks.has(task.id) || (goals.stuck && opens(run, task));
}

/** Whether a meeting does anything for the objectives. */
function meetingCounts(run: WorkWeekRun, goals: Goals, id: string): boolean {
  const m = run.meeting(id);
  if (!m) return false;
  return (
    goals.everything ||
    (goals.reputation && m.promptIds.length > 0) ||
    run
      .meetingTasks(id)
      .some((t) => needed(run, goals, t) || (goals.pp(m.day) > 0 && t.reward.ppMax > 0))
  );
}

/** Whether accepting meeting `id` keeps the calendar free of overlaps worth more than it. */
export function worthAccepting(
  run: WorkWeekRun,
  ctx: PlanContext,
  goals: Goals,
  id: string,
): boolean {
  const m = run.meeting(id);
  if (!m || !run.canAcceptMeeting(id) || !ctx.reachable.has(nodeOf(m))) return false;
  if (!meetingCounts(run, goals, id)) return false;
  const value = meetingValue(run, id);
  return !run.meetings.some((other) => {
    if (other.id === id || other.day !== m.day) return false;
    if (other.start >= m.end || m.start >= other.end) return false;
    const booked = run.onCalendar(other.id);
    const offered = run.invitations().some((e) => e.meeting.id === other.id);
    const better = meetingCounts(run, goals, other.id) && meetingValue(run, other.id) > value;
    return booked || (offered && better);
  });
}
