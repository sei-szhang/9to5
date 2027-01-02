import { randomUnit } from "../../../platform";
import type { WorldProgress } from "./record";
import { resetEp } from "./bank";

/** `ms` more of real time spent playing a scenario. */
export function addPlayed(p: WorldProgress, scenario: string, ms: number): WorldProgress {
  if (!(ms > 0)) return p;
  const before = p.playedMs?.[scenario] ?? 0;
  return { ...p, playedMs: { ...p.playedMs, [scenario]: before + Math.round(ms) } };
}

/** The real time spent in a world, all scenarios together. */
export function totalPlayedMs(p: WorldProgress): number {
  return Object.values(p.playedMs ?? {}).reduce((sum, ms) => sum + ms, 0);
}

/** A played time as `5h39m`, `39m` under an hour, and a dash for none. */
export function playedText(ms: number): string {
  if (ms <= 0) return "–";
  const minutes = Math.floor(ms / 60_000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${String(h)}h${String(m).padStart(2, "0")}m` : `${String(m)}m`;
}

/** A scenario's week was finished without auto play: scenarios that require it open (SCR-1511). */
export function recordBeaten(p: WorldProgress, scenario: string): WorldProgress {
  return p.beaten?.includes(scenario) ? p : { ...p, beaten: [...(p.beaten ?? []), scenario] };
}

/** Whether a scenario that requires `requires` can be started. */
export function isUnlocked(p: WorldProgress, requires: string | undefined): boolean {
  return requires === undefined || (p.beaten?.includes(requires) ?? false);
}

/** A collectible was found for the first time. */
export function recordFound(p: WorldProgress, id: string): WorldProgress {
  return p.found?.includes(id) ? p : { ...p, found: [...(p.found ?? []), id] };
}

/** A person was networked for the first time (SCR-2670). */
export function recordNetworked(p: WorldProgress, person: string): WorldProgress {
  return p.networked?.includes(person) ? p : { ...p, networked: [...(p.networked ?? []), person] };
}

/** Forgets every collectible found. */
function resetFound(p: WorldProgress): WorldProgress {
  const { found: _dropped, ...rest } = p;
  return rest;
}

/** The world's EP, every scenario's best PP and furthest day and what was found and who was
 * networked, back to nothing. */
export function resetScores(p: WorldProgress): WorldProgress {
  const {
    perks: _dropped,
    beaten: _beaten,
    networked: _networked,
    ...rest
  } = resetFound(resetEp(p));
  return { ...rest, best: {} };
}

/** A run started at `at` (ISO time): the world's last played time (round-3c, SCR-150). */
export function markPlayed(p: WorldProgress, at: string): WorldProgress {
  return { ...p, lastPlayed: at };
}

/** Picks a scenario at random for "Random scenario" (`rnd` is 0 to 1). */
export function randomScenario(
  ids: readonly string[],
  rnd: () => number = randomUnit,
): string | undefined {
  return ids[Math.floor(rnd() * ids.length)];
}
