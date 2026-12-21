import type { Scenario } from "../workweek";
import type { Interaction, RunStats } from "./run-stats";

/** "Floor 2 · 2.14": the floor's name and the room's number (else name), or "" when unknown. */
export function placeName(
  scenario: Scenario | undefined,
  floorId: string,
  roomId: string | undefined,
): string {
  const floor = scenario?.plan.floors.find((f) => f.id === floorId);
  const space = roomId === undefined ? undefined : floor?.spaces.find((s) => s.id === roomId);
  return [floor?.name, space ? (space.label ?? space.name) : undefined].filter(Boolean).join(" · ");
}

/** A short count line: "3 conversations", "1 conversation". */
export function interactionCount(log: readonly Interaction[]): string {
  return `${String(log.length)} ${log.length === 1 ? "conversation" : "conversations"}`;
}

/** Logs a conversation with `who` on the run, with where they stand and the game minute. */
export function recordInteraction(
  stats: RunStats,
  scenario: Scenario | undefined,
  who: {
    readonly id: string;
    readonly name: string;
    readonly floorId: string;
    readonly roomId: string;
  },
  minute: number | undefined,
): void {
  stats.interacted({
    personId: who.id,
    name: who.name,
    place: placeName(scenario, who.floorId, who.roomId),
    minute,
  });
}

/** Consecutive conversations with the same coworker, shown once (round-3b item 1). */
export interface InteractionGroup {
  /** The latest conversation of the run of conversations. */
  readonly latest: Interaction;
  /** How many conversations in a row. */
  readonly count: number;
}

/** Folds a newest-first log: adjacent entries with the same person become one group. */
export function groupInteractions(log: readonly Interaction[]): InteractionGroup[] {
  const out: InteractionGroup[] = [];
  for (const e of log) {
    const last = out[out.length - 1];
    if (last?.latest.personId === e.personId)
      out[out.length - 1] = { latest: last.latest, count: last.count + 1 };
    else out.push({ latest: e, count: 1 });
  }
  return out;
}
