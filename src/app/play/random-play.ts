import { randomScenario, type WorldSummary } from "../worlds";

/**
 * "Random play" (round-3b 6): a random world that has scenarios, with one of its scenarios picked
 * at random. `rnd` is 0 to 1 (the browser's crypto by default); undefined when nothing can run.
 */
export function pickRandomPlay(
  rows: readonly WorldSummary[],
  rnd?: () => number,
): { readonly row: WorldSummary; readonly scenario: string } | undefined {
  const full = rows.filter((r) => r.scenarios.length > 0);
  const roll = rnd ?? (() => (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32);
  const row = full[Math.floor(roll() * full.length)];
  const scenario = row
    ? randomScenario(
        row.scenarios.map((v) => v.id),
        roll,
      )
    : undefined;
  return row && scenario !== undefined ? { row, scenario } : undefined;
}
