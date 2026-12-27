import { triviaPool } from "./check/dialogue";
import { loadWorldFiles, type FileReader } from "./load";
import { loadListOf, type WorldPackage, type WorldScenario } from "./package";
import { forScenario } from "./scenario-banks";
import { dayCount, type TaskDefinition, type WorldFiles } from "./types";

/**
 * The max PP of a scenario, what Completion is measured against (docs/spec/05-gameplay.md,
 * "Completion"): every PP its tasks and epics can pay, plus the starting Reputation, times the
 * highest ending's PP multiplier. A Challenge pays by the right answer and adds neither.
 * Reputation above the start is slack, so a run can pass this.
 */
export function maxPp(
  files: WorldFiles,
  scenario: {
    readonly challenge?: { readonly ppPerRight: number } | undefined;
    readonly start?: { readonly reputation?: number | undefined } | undefined;
  },
): number {
  const tasks = new Map(files.taskBank.tasks.map((t) => [t.id, t]));
  const offered = offeredTasks(files, tasks);
  if (scenario.challenge) {
    const each = scenario.challenge.ppPerRight;
    return each * offered.reduce((sum, t) => sum + questionCount(files, t), 0);
  }
  const ids = new Set(offered.map((t) => t.id));
  const epics = (files.taskBank.epics ?? []).filter((e) => {
    const own = files.taskBank.tasks.filter((t) => t.epicId === e.id);
    return own.length > 0 && own.every((t) => ids.has(t.id));
  });
  const pp =
    offered.reduce((sum, t) => sum + t.reward.ppMax, 0) +
    epics.reduce((sum, e) => sum + (e.reward?.pp ?? 0), 0);
  const start = scenario.start?.reputation ?? files.rules.reputation.start;
  const multiplier = Math.max(
    1,
    ...(files.endings?.headlines ?? []).map((h) => h.ppMultiplier ?? 1),
  );
  return Math.round((pp + start) * multiplier);
}

/**
 * Every task of the week, once for each time it is offered: by email, by a person, and in each
 * day's meetings (of the ones drawn from, those that pay the most).
 */
function offeredTasks(
  files: WorldFiles,
  tasks: ReadonlyMap<string, TaskDefinition>,
): readonly TaskDefinition[] {
  const meetings = new Map(files.scheduleBank.meetings.map((m) => [m.id, m.taskIds]));
  const pays = (ids: readonly string[]): number =>
    ids.reduce((sum, id) => sum + (tasks.get(id)?.reward.ppMax ?? 0), 0);
  const days = files.playerSchedule.days.slice(0, dayCount(files));
  const ids: string[] = [];
  for (const d of days) {
    for (const e of d.emails) for (const o of e.offers ?? []) ids.push(o.taskId);
    for (const person of files.setup.npcPlacements) {
      const offer = person.days.find((x) => x.day === d.day)?.offer;
      if (offer?.type === "task") ids.push(offer.taskId);
    }
    const drawn = d.meetingCandidates
      .map((c) => meetings.get(c.meetingId) ?? [])
      .sort((a, b) => pays(b) - pays(a))
      .slice(0, d.meetingsToSelect);
    ids.push(...drawn.flat());
  }
  return ids.flatMap((id) => tasks.get(id) ?? []);
}

/** How many answers or solved games a task can pay a Challenge for. */
function questionCount(files: WorldFiles, task: TaskDefinition): number {
  const a = task.activity;
  if (a.type !== "trivia") return 1;
  const pool = triviaPool(files, task).length;
  return a.selection.mode === "draw" ? Math.min(a.selection.count, pool) : pool;
}

/** The max PP of one scenario of a package; undefined when its files cannot be read. */
export function scenarioMaxPp(
  pkg: WorldPackage,
  scenario: WorldScenario,
  reader: FileReader,
): number | undefined {
  const list = loadListOf(pkg, scenario);
  const files = list && loadWorldFiles(reader, list).files;
  return files && maxPp(forScenario(files, scenario), scenario);
}
