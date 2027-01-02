/**
 * What stands above the interaction panel (SCR-1880): a question or a game window. While one is
 * open the panel shrinks to a slim strip.
 */
import { useLayoutEffect, useReducer } from "preact/hooks";

const stages = new Set<symbol>();
const listeners = new Set<() => void>();

const tell = (): void => {
  for (const fn of listeners) fn();
};

/** True while a window stands above the panel: its keys are its own. */
export function stageOpen(): boolean {
  return stages.size > 0;
}

/** For the panel: {@link stageOpen}, re-rendering it when that changes. */
export function useDockStrip(): boolean {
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
  return stageOpen();
}

/** For a window: stands above the panel while `on`. */
export function useStage(on = true): void {
  useLayoutEffect(() => {
    if (!on) return undefined;
    const stage = Symbol("stage");
    stages.add(stage);
    tell();
    return () => {
      stages.delete(stage);
      tell();
    };
  }, [on]);
}
