import { SOCIAL_AXIS_INFO } from "./social";
import type { CarryOver, Goal, Limit, ObjectiveDay, StartValues } from "./objective-schema";
import type { ScenarioFiles, ScenarioProblem } from "./types";

/** What a variant says about starting values and daily objectives (SCR-530). */
export interface VariantRules {
  readonly start?: StartValues | undefined;
  readonly objectives?: readonly ObjectiveDay[] | undefined;
  readonly carryOver?: CarryOver | undefined;
}

/** Task titles and epic names by id, for objective texts. */
export interface GoalNames {
  readonly task: (id: string) => string | undefined;
  readonly epic: (id: string) => string | undefined;
}

/** The names a task bank gives its tasks and epics. */
export function goalNames(files: Pick<ScenarioFiles, "taskBank">): GoalNames {
  return {
    task: (id) => files.taskBank.tasks.find((t) => t.id === id)?.title,
    epic: (id) => files.taskBank.epics?.find((e) => e.id === id)?.name,
  };
}

/** A goal as one line, for popups, the task list and the variant picker. */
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
    case "social":
      return `End the day with ${SOCIAL_AXIS_INFO[g.axis].label} ${String(g.min)} or more`;
  }
}

/** A limit as one line. */
export function limitText(l: Limit): string {
  if (l.kind === "reputation-floor") return `Keep Reputation at ${String(l.min)} or more all day`;
  if (l.max === 0) return "Do not use Help";
  return `Use Help at most ${l.max === 1 ? "once" : `${String(l.max)} times`}`;
}

/** Problems of one variant's starting values and objectives against its files. */
export function checkObjectives(
  files: ScenarioFiles,
  variantId: string,
  rules: VariantRules,
): ScenarioProblem[] {
  const out: ScenarioProblem[] = [];
  const add = (message: string): void => {
    out.push({ file: "variants", id: variantId, message });
  };
  const names = goalNames(files);
  const { min, max } = files.rules.reputation;
  const reputation = (where: string, value: number): void => {
    if (value < min || value > max)
      add(`${where}: Reputation ${String(value)} is outside ${String(min)} to ${String(max)}.`);
  };
  if (rules.start?.reputation !== undefined) reputation("start", rules.start.reputation);
  for (const d of rules.objectives ?? []) {
    for (const g of [...d.goals, ...d.bonus]) {
      if (g.kind === "task" && names.task(g.taskId) === undefined)
        add(`objectives ${d.day}: unknown task "${g.taskId}".`);
      if (g.kind === "epic" && names.epic(g.epicId) === undefined)
        add(`objectives ${d.day}: unknown epic "${g.epicId}".`);
      if (g.kind === "reputation") reputation(`objectives ${d.day}`, g.min);
    }
    for (const l of d.limits)
      if (l.kind === "reputation-floor") reputation(`objectives ${d.day}`, l.min);
  }
  return out;
}
