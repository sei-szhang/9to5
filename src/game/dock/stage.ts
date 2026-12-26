/**
 * What stands above the interaction panel (SCR-1880): a question or a game window. While one is
 * open the panel shrinks to a slim strip, and the strip carries the window's Abandon.
 */
import { useLayoutEffect, useReducer, useRef } from "preact/hooks";

/** A sideways phone has no room for a strip with a button: the window keeps its own Abandon. */
const SHORT = "(max-height: 30rem)";
const short = (): boolean => window.matchMedia(SHORT).matches;

interface Stage {
  readonly abandon: { current: (() => void) | undefined };
}

const stages = new Set<Stage>();
let docks = 0;
const listeners = new Set<() => void>();

const tell = (): void => {
  for (const fn of listeners) fn();
};

function useStageChanges(): void {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useLayoutEffect(() => {
    const changed = (): void => {
      bump(undefined);
    };
    listeners.add(changed);
    changed();
    return () => {
      listeners.delete(changed);
    };
  }, []);
}

/** True while a window stands above the panel: its keys are its own. */
export function stageOpen(): boolean {
  return stages.size > 0;
}

/**
 * For the panel: whether a window stands above it, and the Abandon that window hands down (the
 * last opened wins).
 */
export function useDock(): { readonly strip: boolean; readonly abandon: (() => void) | undefined } {
  useStageChanges();
  useLayoutEffect(() => {
    docks += 1;
    tell();
    return () => {
      docks -= 1;
      tell();
    };
  }, []);
  const top = [...stages].reverse().find((s) => s.abandon.current !== undefined);
  return {
    strip: stages.size > 0,
    abandon: top && !short() ? () => top.abandon.current?.() : undefined,
  };
}

/**
 * For a window: stands above the panel while `on`. True when the panel's strip shows `abandon`,
 * so the window leaves its own button out.
 */
export function useStage(abandon: (() => void) | undefined, on = true): boolean {
  useStageChanges();
  const latest = useRef(abandon);
  latest.current = abandon;
  const has = abandon !== undefined;
  useLayoutEffect(() => {
    if (!on) return undefined;
    const stage: Stage = { abandon: latest };
    stages.add(stage);
    tell();
    return () => {
      stages.delete(stage);
      tell();
    };
  }, [on]);
  useLayoutEffect(tell, [has]);
  return docks > 0 && !short();
}
