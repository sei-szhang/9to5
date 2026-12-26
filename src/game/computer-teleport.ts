import type { PerkId, WorkWeekRun } from "../workweek";

/** The perks that reach the computer. */
export const COMPUTER_TELEPORTS = ["back-to-work", "room-hop"] as const;

/** A teleport to the computer: the perk it would use, and why it cannot be used now. */
export interface ComputerTeleport {
  readonly perk: PerkId;
  /** Game minutes until it is ready. */
  readonly wait: number;
  /** Set when the run has neither perk. */
  readonly lock: string | undefined;
  readonly why: string | undefined;
}

/**
 * Back to Work reaches the computer from anywhere, Room Hop only on its own floor. A ready one
 * is used, Back to Work first. Undefined when the world offers neither.
 */
export function computerTeleport(
  perks: Pick<WorkWeekRun, "hasPerk" | "perkLock" | "teleportWait">,
  sameFloor: boolean,
): ComputerTeleport | undefined {
  const usable = COMPUTER_TELEPORTS.filter((id) => sameFloor || id === "back-to-work");
  const owned = usable
    .filter((id) => perks.hasPerk(id))
    .map((perk) => ({ perk, wait: Math.ceil(perks.teleportWait(perk)) }))
    .sort((a, b) => a.wait - b.wait);
  const best = owned[0];
  if (best) {
    const why = best.wait > 0 ? `Teleport is ready in ${String(best.wait)} min.` : undefined;
    return { ...best, lock: undefined, why };
  }
  const locked = usable.flatMap((id) => {
    const lock = perks.perkLock(id);
    return lock === undefined ? [] : [{ id, name: lock.replace(/^Unlocks with perk: /, "") }];
  });
  const first = locked[0];
  if (!first) return undefined;
  const lock = `Needs the perk ${locked.map((l) => l.name).join(" or ")}.`;
  return { perk: first.id, wait: 0, lock, why: lock };
}
