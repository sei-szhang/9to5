import { randomVariant, type ScenarioSummary } from "../scenarios";

/**
 * "Random play" (round-3b 6): a random scenario that has variants, with one of its variants picked
 * at random. `rnd` is 0 to 1 (the browser's crypto by default); undefined when nothing can run.
 */
export function pickRandomPlay(
  rows: readonly ScenarioSummary[],
  rnd?: () => number,
): { readonly row: ScenarioSummary; readonly variant: string } | undefined {
  const full = rows.filter((r) => r.variants.length > 0);
  const roll = rnd ?? (() => (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32);
  const row = full[Math.floor(roll() * full.length)];
  const variant = row
    ? randomVariant(
        row.variants.map((v) => v.id),
        roll,
      )
    : undefined;
  return row && variant !== undefined ? { row, variant } : undefined;
}
