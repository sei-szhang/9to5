/**
 * How an NPC takes a result (SCR-2300): the figure in the office and the portrait of their panel
 * cheer or slump.
 */
import { SOCIAL_AXES, type SocialAward, type TaskAttempt } from "../../workweek";

/** What an NPC does with a result. */
export type Reaction = "cheer" | "slump";

/** The giver of a finished task takes it well unless it failed or nothing of it was right. */
export function taskReaction(a: TaskAttempt): Reaction {
  return a.outcome === "failed" || a.quality === 0 ? "slump" : "cheer";
}

/** What a social award sums to, if anything. */
export function awardReaction(a: SocialAward): Reaction | undefined {
  const sum = SOCIAL_AXES.reduce((s, x) => s + a.scores[x], 0);
  if (sum === 0) return undefined;
  return sum > 0 ? "cheer" : "slump";
}

type Listener = (npcId: string, kind: Reaction) => void;

const listeners = new Set<Listener>();

/** Calls `fn` with each reaction; returns the unsubscribe function. */
export function onReaction(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Tells the listeners of a reaction. */
export function announceReaction(npcId: string, kind: Reaction): void {
  for (const fn of listeners) fn(npcId, kind);
}
