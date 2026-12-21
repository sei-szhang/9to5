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
