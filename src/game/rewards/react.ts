/**
 * How an NPC takes a result: the portrait of their panel cheers or slumps (SCR-2300), and their
 * figure in the office makes an emote (SCR-2662).
 */
import type { EmoteId } from "../../core";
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

/** What an NPC does as the player leaves them, by how Reputation moved while they talked. */
export function leaveEmote(change: number): EmoteId | undefined {
  if (change === 0) return undefined;
  return change > 0 ? "clap" : "facepalm";
}

type LeaveListener = (npcId: string, emote: EmoteId) => void;

const leavers = new Set<LeaveListener>();

/** Calls `fn` for each emote at the end of a conversation; returns the unsubscribe function. */
export function onLeave(fn: LeaveListener): () => void {
  leavers.add(fn);
  return () => {
    leavers.delete(fn);
  };
}

/** Says that the player left a conversation in which Reputation moved by `change`. */
export function announceLeave(npcId: string, change: number): void {
  const emote = leaveEmote(change);
  if (emote) for (const fn of leavers) fn(npcId, emote);
}
