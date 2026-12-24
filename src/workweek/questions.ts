/**
 * The rules of a timed question (quiz, work talk, social and meeting questions): how long the
 * player gets to answer, and what happens when the time is up.
 */

/** The shortest and longest time a question gets without one of its own. */
const MIN_SECONDS = 15;
const MAX_SECONDS = 60;
const BASE_SECONDS = 10;
const SECONDS_PER_WORD = 0.4;

/**
 * The seconds to answer a question: its own `seconds`, else more the more there is to read, from
 * the words of the question and its answers.
 */
export function questionSeconds(q: {
  readonly seconds?: number;
  readonly question: string;
  readonly answers: readonly string[];
}): number {
  if (q.seconds !== undefined) return q.seconds;
  const words = [q.question, ...q.answers].join(" ").split(/\s+/).filter(Boolean).length;
  const read = Math.round(BASE_SECONDS + words * SECONDS_PER_WORD);
  return Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, read));
}
