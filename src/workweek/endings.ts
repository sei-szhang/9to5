import type { SocialAxis } from "./social";
import type {
  DialoguePrompt,
  EndingCondition,
  EndingsConfig,
  ScenarioFiles,
  ScenarioProblem,
} from "./types";

/** Endings (SCR-572): the text a passed last day opens with, picked from what the player did. */

/** What the conditions are judged on. */
export interface EndingFacts {
  /** The answer picked for each reputation question, by prompt id. */
  readonly choices: ReadonlyMap<string, string>;
  readonly finished: ReadonlySet<string>;
  /** Collectible sets the player has all of, over all runs. */
  readonly collections: ReadonlySet<string>;
  readonly epicTasks: (epicId: string) => readonly string[];
  readonly reputation: number;
  readonly social: Readonly<Record<SocialAxis, number>>;
  /** PP over the whole run. */
  readonly pp: number;
}

/** The ending of one run. */
export interface Ending {
  readonly title: string;
  readonly text: string | undefined;
  readonly lines: readonly string[];
  /** What the week's EP and PP are multiplied by; 1 when the headline names none. */
  readonly epMultiplier: number;
  readonly ppMultiplier: number;
}

function holds(c: EndingCondition, f: EndingFacts): boolean {
  const within = (value: number, r: { min?: number; max?: number }): boolean =>
    value >= (r.min ?? -Infinity) && value <= (r.max ?? Infinity);
  switch (c.kind) {
    case "choice":
      return f.choices.get(c.promptId) === c.choiceId;
    case "task":
      return f.finished.has(c.taskId);
    case "collection":
      return f.collections.has(c.setId);
    case "epic": {
      const ids = f.epicTasks(c.epicId);
      return ids.length > 0 && ids.every((id) => f.finished.has(id));
    }
    case "reputation":
      return within(f.reputation, c);
    case "pp":
      return within(f.pp, c);
    case "social":
      return within(f.social[c.axis], c);
  }
}

/** The ending the facts lead to; undefined when no headline fits. */
export function endingOf(config: EndingsConfig, facts: EndingFacts): Ending | undefined {
  const all = (when: readonly EndingCondition[] | undefined): boolean =>
    (when ?? []).every((c) => holds(c, facts));
  const headline = config.headlines.find((h) => all(h.when));
  if (!headline) return undefined;
  return {
    title: headline.title,
    text: headline.text,
    epMultiplier: headline.epMultiplier ?? 1,
    ppMultiplier: headline.ppMultiplier ?? 1,
    lines: config.lines.filter((l) => all(l.when)).map((l) => l.text),
  };
}

/** The ids an ending's conditions may name. */
interface Names {
  readonly tasks: ReadonlySet<string>;
  readonly epics: ReadonlySet<string>;
  readonly sets: ReadonlySet<string>;
  readonly prompts: ReadonlyMap<string, DialoguePrompt>;
}

/** What a condition names that the scenario does not have, as a message. */
function unknownName(c: EndingCondition, names: Names): string | undefined {
  if (c.kind === "task" && !names.tasks.has(c.taskId)) return `Unknown task "${c.taskId}".`;
  if (c.kind === "epic" && !names.epics.has(c.epicId)) return `Unknown epic "${c.epicId}".`;
  if (c.kind === "collection" && !names.sets.has(c.setId))
    return `Unknown collectible set "${c.setId}".`;
  if (c.kind !== "choice") return undefined;
  const p = names.prompts.get(c.promptId);
  if (!p) return `Unknown prompt "${c.promptId}".`;
  return [...p.choices, ...(p.insight ? [p.insight] : [])].some((x) => x.id === c.choiceId)
    ? undefined
    : `Prompt "${c.promptId}" has no choice "${c.choiceId}".`;
}

/** Problems of an endings file against the rest of the scenario. */
export function checkEndings(files: ScenarioFiles): ScenarioProblem[] {
  const config = files.endings;
  const file = files.setup.files.endings;
  if (!config || file === undefined) return [];
  const out: ScenarioProblem[] = [];
  const add = (id: string, message: string): void => {
    out.push({ file, id, message });
  };
  const names: Names = {
    tasks: new Set(files.taskBank.tasks.map((t) => t.id)),
    epics: new Set((files.taskBank.epics ?? []).map((e) => e.id)),
    sets: new Set((files.collectibles?.sets ?? []).map((s) => s.id)),
    prompts: new Map(files.dialogueBank.prompts.map((p) => [p.id, p])),
  };
  const seen = new Set<string>();
  for (const part of [...config.headlines, ...config.lines]) {
    if (seen.has(part.id)) add(part.id, `The id "${part.id}" is used twice.`);
    seen.add(part.id);
    for (const c of part.when ?? []) {
      const problem = unknownName(c, names);
      if (problem) add(part.id, problem);
    }
  }
  const last = config.headlines.at(-1);
  if (last?.when && last.when.length > 0)
    add(last.id, "The last headline is the default: it has no conditions.");
  return out;
}
