/** Calls `step` with slices of at most `max` that add up to `total`; not at all for none. */
export function inSteps(total: number, max: number, step: (slice: number) => void): void {
  for (let left = total; left > 1e-9; left -= max) step(Math.min(max, left));
}
