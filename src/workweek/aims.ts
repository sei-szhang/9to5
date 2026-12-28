/**
 * What the objectives still ask for, so that auto play and hints leave out work that gets the
 * player no closer to them (docs/spec/autoplay.md, SCR-1100). Pure.
 */
import { objectiveDay, type GoalStatus } from "./objectives";
import type { Goal } from "./objective-schema";
import type { WorkWeekRun } from "./run";
import type { SocialAxis } from "./social";

/** What the objectives still ask for, from today on. */
export interface Aims {
  /** The scenario sets no objectives: there is nothing to aim at, so all work counts. */
  readonly everything: boolean;
  /** Tasks a goal or a day's main tasks need, from today on, with what they require. */
  readonly tasks: ReadonlySet<string>;
  /** PP a 0-based weekday's goals still ask for; 0 when none. */
  readonly pp: (day: number) => number;
  /** A Reputation goal is still open. */
  readonly reputation: boolean;
  /** Social capital still missing, by axis; below 0 for a color that has to come down. */
  readonly social: Partial<Record<SocialAxis, number>>;
  /** Games of objects today's objectives still ask to be won. */
  readonly games: number;
}

/** How much work a goal takes, to choose among a day's "any N of these": routine work first. */
function cost(g: Goal, s: GoalStatus): number {
  if (g.kind === "pp") return 0;
  if (g.kind === "task" || g.kind === "epic") return 1;
  return 2 + Math.abs(s.meter.target - s.meter.value) / 100;
}

/** The open goals of a day worth working on: as many as it still needs, and every bonus goal. */
function chosen(run: WorkWeekRun, day: number): [Goal, GoalStatus][] {
  const entry = objectiveDay(run.scenarioRules, day);
  const report = run.dayReport(day);
  if (!entry || !report) return [];
  const open = (goals: readonly Goal[], states: readonly GoalStatus[]) =>
    goals.flatMap((g, i) => {
      const s = states[i];
      return s && !s.met ? [[g, s] as [Goal, GoalStatus]] : [];
    });
  const sorted = open(entry.goals, report.goals).sort((a, b) => cost(...a) - cost(...b));
  const goals = sorted.slice(0, Math.max(0, report.need - report.met));
  // Reputation comes from a few rolled answers that may run out or go wrong, so a day that leaves a
  // choice gets a social goal worked on as well (D-1380).
  if (goals.some(([g]) => g.kind === "reputation")) {
    const backup = sorted
      .slice(goals.length)
      .find(([g]) => g.kind === "social" || g.kind === "social-low");
    if (backup) goals.push(backup);
  }
  return [...goals, ...open(entry.bonus, report.bonus)];
}

/** Adds the tasks that the tasks in `ids` require, and theirs. */
function withRequired(run: WorkWeekRun, ids: Set<string>): Set<string> {
  // A set grows while it is walked, so what a required task requires is reached too.
  for (const id of ids)
    for (const r of run.files.taskBank.tasks.find((t) => t.id === id)?.requires ?? []) ids.add(r);
  return ids;
}

/** What is added up while the days are gone through. */
interface Asked {
  readonly tasks: Set<string>;
  readonly pp: Map<number, number>;
  readonly social: Partial<Record<SocialAxis, number>>;
  reputation: boolean;
  games: number;
}

/** Notes what one open goal of `day` asks for. */
function note(run: WorkWeekRun, asked: Asked, day: number, [g, s]: [Goal, GoalStatus]): void {
  const missing = s.meter.target - s.meter.value;
  switch (g.kind) {
    case "task":
      asked.tasks.add(g.taskId);
      break;
    case "epic":
      for (const t of run.files.taskBank.tasks) if (t.epicId === g.epicId) asked.tasks.add(t.id);
      break;
    case "pp":
      asked.pp.set(day, Math.max(asked.pp.get(day) ?? 0, missing));
      break;
    case "reputation":
      asked.reputation = true;
      break;
    case "games":
      if (day === Math.floor(run.now / 1440)) asked.games = missing;
      break;
    // Auto play finds no collectibles (SCR-1783).
    case "collectibles":
      break;
    case "social":
    case "social-low":
      // A color is asked for one way, so the larger amount stands.
      if (Math.abs(missing) > Math.abs(asked.social[g.axis] ?? 0)) asked.social[g.axis] = missing;
  }
}

/** What the run's objectives still ask for, from today to the last day. */
export function aimsOf(run: WorkWeekRun): Aims {
  const asked: Asked = { tasks: new Set(), pp: new Map(), social: {}, reputation: false, games: 0 };
  for (let day = Math.floor(run.now / 1440); day < run.dayCount; day += 1) {
    const main = objectiveDay(run.scenarioRules, day)?.goHome?.tasks ?? [];
    for (const id of main) asked.tasks.add(id);
    for (const open of chosen(run, day)) note(run, asked, day, open);
  }
  return {
    everything: (run.scenarioRules.objectives?.length ?? 0) === 0,
    tasks: withRequired(run, asked.tasks),
    pp: (day) => asked.pp.get(day) ?? 0,
    reputation: asked.reputation,
    social: asked.social,
    games: asked.games,
  };
}
