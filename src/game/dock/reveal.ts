/** How a spoken line appears: one word at a time, at the player's speed (SCR-1881). */
import type { TextSpeed } from "../../core";

/** Milliseconds from one word to the next; 0 shows the whole line at once. */
export const WORD_MS: Readonly<Record<TextSpeed, number>> = {
  slow: 220,
  normal: 120,
  fast: 60,
  instant: 0,
};

/** A line as words, each with the space after it, so that they join back to the line. */
export function wordsOf(line: string): string[] {
  return line.match(/\S+\s*/g) ?? [];
}
