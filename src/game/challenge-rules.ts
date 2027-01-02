/** What a Challenge's rules mean for the player, for its start popup (SCR-2642). */
import type { WorkWeekRun } from "../workweek";

const ORDINALS = ["first", "second", "third", "fourth", "fifth"];

/** Which miss ends a run that survives `spare` of them. */
function lastMiss(spare: number): string {
  const nth = ORDINALS[spare] ?? `${String(spare + 1)}th`;
  return `The ${nth} miss ends the run.`;
}

/** Whether the run's paths ask questions, give games, or both. */
function asks(run: WorkWeekRun): { readonly quiz: boolean; readonly game: boolean } {
  const kinds = new Set(run.files.taskBank.tasks.map((t) => t.activity.type));
  return { quiz: kinds.has("trivia"), game: kinds.has("minigame") };
}

const MISS = {
  quiz: "A wrong or late answer is a miss.",
  game: "A game not solved is a miss.",
  both: "A wrong answer or an unsolved game is a miss.",
} as const;

/** The popup's lines; empty outside a Challenge. */
export function challengeLines(run: WorkWeekRun): readonly string[] {
  const rules = run.challenge;
  if (!rules) return [];
  const { quiz, game } = asks(run);
  const kind = quiz && game ? "both" : game ? "game" : "quiz";
  const pp = String(rules.ppPerRight);
  const pays = [
    ...(quiz ? [`Each right answer: ${pp} PP.`] : []),
    ...(game ? [`Each solved game: up to ${pp} PP, more when quick.`] : []),
  ];
  return [
    ...(quiz ? [`${String(rules.seconds)} seconds a question.`] : []),
    `${MISS[kind]} ${lastMiss(run.spareMisses ?? 0)}`,
    ...pays,
    "PP counts only if you leave with a trophy.",
  ];
}
