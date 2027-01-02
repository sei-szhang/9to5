import { assertNever } from "../core";
import { dayCount, WEEKDAYS, type Difficulty } from "./types";
import type { PerkId } from "./perks";
import { SOCIAL_AXIS_INFO, SOCIAL_MAX, SOCIAL_MIN, type SocialAxis } from "./social";
import type {
  BonusGoal,
  CarryOver,
  Goal,
  Limit,
  ObjectiveDay,
  StartValues,
} from "./objective-schema";
import type { Thoughts } from "./thoughts";
import { collectiblesOf } from "./collectibles";
import type { WorldFiles, WorldProblem } from "./types";

const WEEK = ["mon", "tue", "wed", "thu", "fri"] as const;

/** What a scenario says about starting values and daily objectives (SCR-530). */
/** How a Challenge scenario plays (SCR-1630). */
interface ChallengeRules {
  /** Reputation a miss takes. */
  readonly missCost: number;
  /** Seconds to answer each quiz question. */
  readonly seconds: number;
  /** PP for each right answer. */
  readonly ppPerRight: number;
  /** The ways through; a finished one's trophy wins the run. */
  readonly paths: readonly ChallengePath[];
}

/** One way through a Challenge. */
export interface ChallengePath {
  /** The last task of the path; with what it requires, it is the whole path. */
  readonly finalTask: string;
  /** The placement that ends the run once the path is done. */
  readonly trophy: string;
  /** A collectible that appears once the path is done (SCR-1672). */
  readonly collectible?: string | undefined;
}

/** What a scenario asks of a run: its starting values, objectives and limits. */
export interface ScenarioRules {
  readonly start?: StartValues | undefined;
  readonly objectives?: readonly ObjectiveDay[] | undefined;
  /** Reputation below this loses the run (SCR-1450). */
  readonly minReputation?: number | undefined;
  /** Set for a Challenge scenario (SCR-1630). */
  readonly challenge?: ChallengeRules | undefined;
  readonly carryOver?: CarryOver | undefined;
  /** How hard the scenario is rated: harder ones ask more to network (SCR-2670). */
  readonly difficulty?: Difficulty | undefined;
  /** How far the week moves every networking need, in place of the difficulty's (SCR-2672). */
  readonly networkStep?: number | undefined;
  /** The first day of social interaction; Monday when left out (SCR-2420). */
  readonly socialFrom?: (typeof WEEKDAYS)[number] | undefined;
  /** What the player thinks, when the characters file says (SCR-854). */
  readonly thoughts?: Thoughts | undefined;
  /** The perks the run has (SCR-1290). */
  readonly perks?: readonly PerkId[] | undefined;
  /** The names of the perks on offer that the run does not have, for the locked buttons. */
  readonly lockedPerks?: Readonly<Partial<Record<PerkId, string>>> | undefined;
  /** Share of a finished week's EP banked on top (SCR-1291). */
  readonly finishBonus?: number | undefined;
}

/** Task titles and epic names by id, for objective texts. */
export interface GoalNames {
  readonly task: (id: string) => string | undefined;
  readonly epic: (id: string) => string | undefined;
}

/** The names a task bank gives its tasks and epics. */
export function goalNames(files: Pick<WorldFiles, "taskBank">): GoalNames {
  return {
    task: (id) => files.taskBank.tasks.find((t) => t.id === id)?.title,
    epic: (id) => files.taskBank.epics?.find((e) => e.id === id)?.name,
  };
}

/** A goal as one line, for popups, the task list and the scenario picker. */
export function goalText(g: Goal, names: GoalNames): string {
  switch (g.kind) {
    case "pp":
      return `Earn ${String(g.min)} PP`;
    case "task":
      return `Finish the task "${names.task(g.taskId) ?? g.taskId}"`;
    case "epic":
      return `Complete the epic "${names.epic(g.epicId) ?? g.epicId}"`;
    case "reputation":
      return `End the day with Reputation ${String(g.min)} or more`;
    case "collectibles":
      return g.min === 1 ? "Find a collectible" : `Find ${String(g.min)} collectibles`;
    case "games":
      return g.min === 1 ? "Win a game at an object" : `Win ${String(g.min)} games at objects`;
    case "social":
      return `End the day with ${SOCIAL_AXIS_INFO[g.axis].label} ${String(g.min)} or more`;
    case "social-low": {
      const { label, low } = SOCIAL_AXIS_INFO[g.axis];
      return `End the day with ${label} ${String(g.max)} or lower (${low})`;
    }
  }
  return assertNever(g);
}

/** A limit as one line. */
function limitText(l: Limit): string {
  if (l.kind === "reputation-floor") return `Keep Reputation at ${String(l.min)} or more all day`;
  if (l.max === 0) return "Do not use hints";
  return `Use a hint at most ${l.max === 1 ? "once" : `${String(l.max)} times`}`;
}

/** The `goHome` tasks of a day that the task bank does not have (SCR-571). */
function unknownMainTasks(d: ObjectiveDay, names: GoalNames): string[] {
  return (d.goHome?.tasks ?? []).filter((t) => names.task(t) === undefined);
}

/** Objective days after the world's last day (SCR-1585). */
function lateDays(files: Pick<WorldFiles, "days">, rules: ScenarioRules): string[] {
  const days = (rules.objectives ?? []).map((d) => d.day);
  return days.filter((d) => WEEKDAYS.indexOf(d) >= dayCount(files));
}

/** A first day of social interaction after the world's last day (SCR-2420). */
function lateSocial(files: Pick<WorldFiles, "days">, rules: ScenarioRules): string[] {
  const from = rules.socialFrom;
  return from !== undefined && WEEKDAYS.indexOf(from) >= dayCount(files)
    ? ["socialFrom: the world ends before that day."]
    : [];
}

/** What keeps a Challenge (SCR-1630) from being played to its end. */
function challengeProblems(files: WorldFiles, rules: ScenarioRules): string[] {
  const c = rules.challenge;
  if (!c) return [];
  const out: string[] = [];
  for (const p of c.paths) {
    const offered = files.setup.npcPlacements.some((n) =>
      n.days.some((d) => d.offer?.type === "task" && d.offer.taskId === p.finalTask),
    );
    if (!offered) out.push(`challenge: no NPC offers the final task "${p.finalTask}".`);
    if (!files.furnishingLayout.placements.some((f) => f.id === p.trophy))
      out.push(`challenge: there is no furnishing "${p.trophy}" for a trophy.`);
    const items = collectiblesOf(files.collectibles);
    if (p.collectible !== undefined && !items.some((i) => i.id === p.collectible))
      out.push(`challenge: there is no collectible "${p.collectible}".`);
  }
  if (dayCount(files) > 1)
    out.push("challenge: a Challenge is one sitting, so the world has 1 day.");
  return out;
}

/**
 * The social capital colors a scenario asks to be low (SCR-2340). A color is asked for one way
 * in a scenario; on these, favors, hints and Social Butterfly work downwards.
 */
export function lowAxes(rules: ScenarioRules): ReadonlySet<SocialAxis> {
  const goals = (rules.objectives ?? []).flatMap((d) => [...d.goals, ...d.bonus]);
  return new Set(goals.flatMap((g) => (g.kind === "social-low" ? [g.axis] : [])));
}

/** A problem for each color a scenario asks both to be high and to be low. */
function bothWays(rules: ScenarioRules): string[] {
  const low = lowAxes(rules);
  const goals = (rules.objectives ?? []).flatMap((d) => [...d.goals, ...d.bonus]);
  const both = goals.flatMap((g) => (g.kind === "social" && low.has(g.axis) ? [g.axis] : []));
  return [...new Set(both)].map(
    (a) => `objectives: ${SOCIAL_AXIS_INFO[a].label} is asked both high and low; pick one.`,
  );
}

/** Problems of one scenario's starting values and objectives against its files. */
export function checkObjectives(
  files: WorldFiles,
  scenarioId: string,
  rules: ScenarioRules,
): WorldProblem[] {
  const out: WorldProblem[] = [];
  const add = (message: string): void => {
    out.push({ file: "scenarios", id: scenarioId, message });
  };
  const names = goalNames(files);
  const { min, max } = files.rules.reputation;
  const reputation = (where: string, value: number): void => {
    if (value < min || value > max)
      add(`${where}: Reputation ${String(value)} is outside ${String(min)} to ${String(max)}.`);
  };
  if (rules.start?.reputation !== undefined) reputation("start", rules.start.reputation);
  if (rules.minReputation !== undefined) reputation("minReputation", rules.minReputation);
  challengeProblems(files, rules).forEach(add);
  lateSocial(files, rules).forEach(add);
  bothWays(rules).forEach(add);
  lateDays(files, rules).forEach((d) => {
    add(`objectives ${d}: the world ends before that day.`);
  });
  for (const d of rules.objectives ?? []) {
    for (const g of [...d.goals, ...d.bonus]) {
      if (g.kind === "task" && names.task(g.taskId) === undefined)
        add(`objectives ${d.day}: unknown task "${g.taskId}".`);
      if (g.kind === "epic" && names.epic(g.epicId) === undefined)
        add(`objectives ${d.day}: unknown epic "${g.epicId}".`);
      if (g.kind === "reputation") reputation(`objectives ${d.day}`, g.min);
    }
    for (const t of unknownMainTasks(d, names))
      add(`objectives ${d.day} goHome: unknown task "${t}".`);
    for (const l of d.limits)
      if (l.kind === "reputation-floor") reputation(`objectives ${d.day}`, l.min);
  }
  return out;
}

/** The entry of the 0-based weekday `day`, when the scenario asks something of it. */
export function objectiveDay(rules: ScenarioRules, day: number): ObjectiveDay | undefined {
  return rules.objectives?.find((d) => d.day === WEEK[day]);
}

/** The furthest a day's goals ask Reputation and each social capital to go. */
export interface StandingTargets {
  readonly reputation: number | undefined;
  readonly social: Readonly<Partial<Record<SocialAxis, number>>>;
}

/**
 * The highest Reputation any goal asks for on 0-based weekday `from` or later, and for each color
 * the value furthest along its way: the highest, or the lowest of a low goal.
 */
export function standingTargets(rules: ScenarioRules, from: number): StandingTargets {
  let reputation: number | undefined;
  const social: Partial<Record<SocialAxis, number>> = {};
  for (const d of rules.objectives ?? []) {
    if (WEEK.indexOf(d.day) < from) continue;
    for (const g of d.goals) {
      if (g.kind === "reputation") reputation = Math.max(reputation ?? g.min, g.min);
      if (g.kind === "social") social[g.axis] = Math.max(social[g.axis] ?? g.min, g.min);
      if (g.kind === "social-low") social[g.axis] = Math.min(social[g.axis] ?? g.max, g.max);
    }
  }
  return { reputation, social };
}

/** A goal or limit as numbers, for the objective bar (SCR-981). */
export interface Meter {
  /** Short name over the bar: "PP", "Reputation", a task title. */
  readonly label: string;
  readonly value: number;
  readonly target: number;
  readonly min: number;
  readonly max: number;
  /** A limit kept by staying at or under the target. */
  readonly atMost: boolean;
  /** The lowest Reputation allowed, on the Reputation bars (SCR-1450). */
  readonly minimum?: number | undefined;
  /** A goal that is done or not, such as one named task: no count to show before a run. */
  readonly yesNo?: boolean | undefined;
  /** Reputation or social capital: the value depends on what the run starts with. */
  readonly standing: boolean;
}

/** What a run has to show for its objectives. */
export interface ObjectiveState {
  readonly names: GoalNames;
  readonly reputation: number;
  readonly social: Readonly<Record<SocialAxis, number>>;
  /** PP earned on a 0-based weekday. */
  readonly ppOn: (day: number) => number;
  /** Ids of the tasks finished so far. */
  readonly finished: ReadonlySet<string>;
  /** Ids of the tasks of an epic. */
  readonly epicTasks: (epicId: string) => readonly string[];
  /** The lowest Reputation of a day. */
  readonly lowestReputation: (day: number) => number;
  /** Collectibles picked up in this run. */
  readonly collected: number;
  /** Games of objects finished on a 0-based weekday, practice aside. */
  readonly gamesOn: (day: number) => number;
  /** How often Help was used on a day. */
  readonly helpOn: (day: number) => number;
  /** The scenario's minimum Reputation; 0 without it. */
  readonly minimumReputation?: number | undefined;
  /** The rules' Reputation scale; 0 to 100 without it. */
  readonly reputationRange?: { readonly min: number; readonly max: number } | undefined;
}

/** One goal or limit with where the player stands. */
export interface GoalStatus {
  readonly text: string;
  readonly current: string;
  readonly target: string;
  readonly met: boolean;
  readonly meter: Meter;
  /** EP a bonus goal pays. */
  readonly ep?: number;
}

/** A day's objectives and where the player stands on them. */
export interface DayReport {
  /** 0-based weekday. */
  readonly day: number;
  readonly goals: readonly GoalStatus[];
  /** How many goals must be met. */
  readonly need: number;
  readonly met: number;
  readonly bonus: readonly GoalStatus[];
  readonly limits: readonly GoalStatus[];
  /** PP taken off today's PP goal by yesterday's extra PP. */
  readonly carried: number;
  /** Enough goals met and every limit kept. */
  readonly passed: boolean;
}

/** PP carried into `day`: a share of the PP the day before earned above its goal. */
function carriedInto(rules: ScenarioRules, state: ObjectiveState, day: number): number {
  const rule = rules.carryOver;
  if (!rule || day <= 0) return 0;
  const goal = objectiveDay(rules, day - 1)?.goals.find((g) => g.kind === "pp");
  if (goal?.kind !== "pp") return 0;
  const target = Math.max(0, goal.min - carriedInto(rules, state, day - 1));
  const extra = Math.max(0, state.ppOn(day - 1) - target);
  return Math.min(rule.max, Math.floor((extra * rule.percent) / 100));
}

/** A bar from 0 up to the target, or to the value once it is past it. */
function counting(label: string, value: number, target: number, atMost = false): Meter {
  const max = Math.max(1, target, value);
  return { label, value, target, min: 0, max, atMost, standing: false };
}

/** A bar on the Reputation scale. */
function onReputation(label: string, value: number, target: number, state: ObjectiveState): Meter {
  const { min, max } = state.reputationRange ?? { min: 0, max: 100 };
  const minimum = state.minimumReputation ?? 0;
  return { label, value, target, min, max, minimum, atMost: false, standing: true };
}

function goalStatus(g: Goal, state: ObjectiveState, day: number, carried: number): GoalStatus {
  const text = goalText(g, state.names);
  const number = (current: number, meter: Meter): GoalStatus => ({
    text,
    current: String(Math.round(current)),
    target: String(meter.target),
    met: current >= meter.target,
    meter,
  });
  switch (g.kind) {
    case "pp": {
      const target = Math.max(0, g.min - carried);
      const pp = state.ppOn(day);
      return {
        ...number(pp, counting("PP gain needed", pp, target)),
        text: `Earn ${String(target)} PP`,
      };
    }
    case "collectibles":
      return number(state.collected, counting("Collectibles", state.collected, g.min));
    case "games": {
      const won = state.gamesOn(day);
      return number(won, counting("Games won", won, g.min));
    }
    case "reputation":
      return number(state.reputation, onReputation("Reputation", state.reputation, g.min, state));
    case "social": {
      const value = state.social[g.axis];
      return number(value, {
        label: SOCIAL_AXIS_INFO[g.axis].label,
        value,
        target: g.min,
        min: SOCIAL_MIN,
        max: SOCIAL_MAX,
        atMost: false,
        standing: true,
      });
    }
    case "social-low": {
      const value = state.social[g.axis];
      const meter: Meter = {
        label: SOCIAL_AXIS_INFO[g.axis].label,
        value,
        target: g.max,
        min: SOCIAL_MIN,
        max: SOCIAL_MAX,
        atMost: true,
        standing: true,
      };
      return { ...number(value, meter), met: value <= g.max };
    }
    case "task": {
      const met = state.finished.has(g.taskId);
      return {
        text,
        current: met ? "Finished" : "Not finished",
        target: "Finished",
        met,
        meter: { ...counting(state.names.task(g.taskId) ?? g.taskId, met ? 1 : 0, 1), yesNo: true },
      };
    }
    case "epic": {
      const ids = state.epicTasks(g.epicId);
      const done = ids.filter((id) => state.finished.has(id)).length;
      const total = `${String(ids.length)} tasks`;
      return {
        text,
        current: `${String(done)} of ${total}`,
        target: total,
        met: done === ids.length,
        meter: counting(state.names.epic(g.epicId) ?? g.epicId, done, ids.length),
      };
    }
  }
  return assertNever(g);
}

function limitStatus(l: Limit, state: ObjectiveState, day: number): GoalStatus {
  const text = limitText(l);
  if (l.kind === "help") {
    const used = state.helpOn(day);
    return {
      text,
      current: String(used),
      target: `at most ${String(l.max)}`,
      met: used <= l.max,
      meter: counting("Hints used", used, l.max, true),
    };
  }
  const low = state.lowestReputation(day);
  return {
    text,
    current: `lowest ${String(Math.round(low))}`,
    target: `at least ${String(l.min)}`,
    met: low >= l.min,
    meter: onReputation("Lowest Reputation", low, l.min, state),
  };
}

/** A goal without the EP it pays, for a world that pays none (SCR-1962). */
export function withoutEp<T extends { readonly ep?: number }>(goal: T): Omit<T, "ep"> {
  const { ep: _ep, ...rest } = goal;
  return rest;
}

/** Where the player stands on `day`'s objectives; undefined when the day asks for nothing. */
export function dayReport(
  rules: ScenarioRules,
  state: ObjectiveState,
  day: number,
): DayReport | undefined {
  const entry = objectiveDay(rules, day);
  if (!entry) return undefined;
  const carried = carriedInto(rules, state, day);
  const goals = entry.goals.map((g) => goalStatus(g, state, day, carried));
  const bonus = entry.bonus.map((g: BonusGoal) => ({
    ...goalStatus(g, state, day, 0),
    ep: g.ep,
  }));
  const limits = entry.limits.map((l) => limitStatus(l, state, day));
  const need = entry.pick ?? goals.length;
  const met = goals.filter((g) => g.met).length;
  const passed = met >= need && limits.every((l) => l.met);
  return { day, goals, need, met, bonus, limits, carried, passed };
}

/** "All of these" or "Any 2 of these", for a day with goals. */
export function needText(need: number, count: number): string {
  if (need >= count) return count === 1 ? "This goal" : "All of these";
  return `Any ${String(need)} of these ${String(count)}`;
}

/** The midday notice of a day that is not on track. */
export function checkInNotice(report: DayReport): string {
  const open = [
    ...(report.met < report.need ? report.goals.filter((g) => !g.met) : []),
    ...report.limits.filter((l) => !l.met),
  ];
  const list = open.map((g) => `${g.text} (now ${g.current})`).join("; ");
  return `Midday check-in: you are behind on today's objectives. ${list}.`;
}
