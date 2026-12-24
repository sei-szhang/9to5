/**
 * What may not be closed: a timed question or minigame under way can only be finished or abandoned.
 * Whatever runs a clock holds the lock; windows and hotkeys ask it before they close anything.
 */
import { useLayoutEffect, useReducer } from "preact/hooks";

const holds = new Set<symbol>();
const listeners = new Set<() => void>();

/** True while something under way keeps every window open. */
export function closeLocked(): boolean {
  return holds.size > 0;
}

/** What Esc does while a dialog lies over a window: the window's own Esc must not act. */
export const overlayEsc: { current: (() => void) | undefined } = { current: undefined };

const tell = (): void => {
  for (const fn of listeners) fn();
};

/** Holds the lock for as long as `on`. */
export function useCloseLock(on: boolean): void {
  useLayoutEffect(() => {
    if (!on) return undefined;
    const hold = Symbol("close-lock");
    holds.add(hold);
    tell();
    return () => {
      holds.delete(hold);
      tell();
    };
  }, [on]);
}

/** {@link closeLocked}, re-rendering the caller when it changes. */
export function useCloseLocked(): boolean {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const locked = closeLocked();
  useLayoutEffect(() => {
    const changed = (): void => {
      bump(undefined);
    };
    listeners.add(changed);
    // A child takes its hold before its window starts to listen.
    if (closeLocked() !== locked) changed();
    return () => {
      listeners.delete(changed);
    };
  });
  return locked;
}
