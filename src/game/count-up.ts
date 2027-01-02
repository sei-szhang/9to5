import { useEffect, useState } from "preact/hooks";

/** Whether the player asked for less movement. */
export const stillness = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A number counting from `from` to `target`, slowing as it arrives. It is `target` at once when
 * `done` is true (the player skipped it) or the player asked for less movement.
 */
export function useCountUp(
  target: number,
  options: {
    readonly from?: number;
    readonly ms?: number;
    readonly delay?: number;
    readonly done?: boolean;
  } = {},
): number {
  const { from = 0, ms = 900, delay = 0, done = false } = options;
  const still = done || stillness() || from === target;
  const [value, setValue] = useState(from);
  useEffect(() => {
    if (still) return undefined;
    let frame = 0;
    let start: number | undefined;
    const step = (now: number): void => {
      start ??= now + delay;
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      setValue(Math.round(from + (target - from) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [target, from, still]);
  return still ? target : value;
}
