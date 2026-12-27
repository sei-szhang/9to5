import type { TaskAttempt, WorkWeekRun } from "../../workweek";

/** What a person says once their quiz is answered, by how it went (SCR-1964). */
const REPLIES = {
  right: [
    "Spot on. I'm impressed.",
    "That's the one! Nicely done.",
    "Correct. You know your stuff.",
    "Exactly right. I couldn't stump you.",
  ],
  wrong: [
    "Not this time, I'm afraid.",
    "Good guess, but no.",
    "That's not it. Better luck on the next one.",
    "No, but I like the confidence.",
  ],
  mixed: ["Some hits, some misses. Not bad.", "You got part of it. I'll take that."],
} as const;

/** The person's own quizzes finished in this run. */
const quizzesOf = (run: WorkWeekRun, npcId: string): TaskAttempt[] =>
  [...run.attempts.values()].filter(
    (a) => a.trivia && a.status === "completed" && a.offer.npcId === npcId,
  );

/** The ids of the person's quizzes already finished, taken when the panel opens. */
export const answeredQuizzes = (run: WorkWeekRun, npcId: string): ReadonlySet<string> =>
  new Set(quizzesOf(run, npcId).map((a) => a.id));

/** The line for the person's quiz finished since `before`; undefined when there is none. */
export function triviaReply(
  run: WorkWeekRun,
  npcId: string,
  before: ReadonlySet<string>,
): { readonly text: string; readonly right: boolean } | undefined {
  const last = quizzesOf(run, npcId).findLast((a) => !before.has(a.id));
  if (!last) return undefined;
  const right = last.quality === 1;
  const lines = REPLIES[right ? "right" : last.quality === 0 ? "wrong" : "mixed"];
  // The same quiz always gets the same line.
  const at = Array.from(last.id).reduce((sum, c) => sum + c.charCodeAt(0), 0) % lines.length;
  return { text: lines[at] ?? lines[0], right };
}
