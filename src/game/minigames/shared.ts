import { createContext } from "preact";
import { useContext, useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Difficulty, Levels, MinigameType, PeopleBank } from "../../workweek";
import { PausedContext } from "../ww-hooks";

/** What every minigame view gets. */
export interface GameProps<T extends MinigameType> {
  readonly level: Levels[T];
  readonly seed: number;
  readonly helped: boolean;
  /** Extra seconds past the level's time limit (SCR-1300); speed is scored on the limit. */
  readonly bonus?: number;
  /** True while the player is deciding about Help: timed games wait. */
  readonly waiting: boolean;
  /** True once the game has ended: the board stays up to look at and takes no more input. */
  readonly over: boolean;
  /** Progress saved earlier in this attempt, if any. */
  readonly saved: unknown;
  readonly save: (progress: unknown) => void;
  /** True when the level's time ran out: the game ends with what is there (SCR-760). */
  readonly timeUp: boolean;
  /** Ends the game with what the player did, and the share of the time limit used. */
  readonly done: (answer: unknown, used?: number) => void;
  /** The world's NPCs, for the faces of Meeting Memory. */
  readonly people: PeopleBank["people"];
}

/** How hard the level being played is, for its Start button; unknown in the editor's preview. */
export const DifficultyContext = createContext<Difficulty | undefined>(undefined);

/** State that survives closing the panel. */
export function useSaved<S>(
  props: { readonly saved: unknown; readonly save: (progress: unknown) => void },
  initial: () => S,
): [S, (next: S) => void] {
  const [state, setState] = useState<S>(() => (props.saved as S | undefined) ?? initial());
  return [
    state,
    (next: S) => {
      props.save(next);
      setState(() => next);
    },
  ];
}

/** Calls `end` once when the time runs out on a board still being played. */
export function useTimeUp(timeUp: boolean, over: boolean, end: () => void): void {
  useEffect(() => {
    if (timeUp && !over) end();
  }, [timeUp]);
}

/** Calls `tick` with the seconds since the last frame while `running` and no menu is on top. */
export function useTicker(running: boolean, tick: (seconds: number) => void): void {
  const latest = useRef(tick);
  latest.current = tick;
  const paused = useContext(PausedContext);
  useEffect(() => {
    if (!running || paused) return undefined;
    let last: number | undefined;
    let frame = requestAnimationFrame(function step(now) {
      if (last !== undefined) latest.current(Math.min(0.1, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [running, paused]);
}

/** Calls `onKey` for the listed keys (`KeyboardEvent.key`); the panel swallows all others. */
export function useGameKeys(keys: readonly string[], onKey: (key: string) => void): void {
  const latest = useRef(onKey);
  latest.current = onKey;
  const paused = useRef(false);
  paused.current = useContext(PausedContext);
  // A layout effect listens before the panel's key trap (a plain effect), which swallows every key.
  useLayoutEffect(() => {
    const listen = (e: KeyboardEvent): void => {
      if (paused.current || !keys.includes(e.key)) return;
      e.preventDefault();
      if (!e.repeat) latest.current(e.key);
    };
    window.addEventListener("keydown", listen, { capture: true });
    return () => {
      window.removeEventListener("keydown", listen, { capture: true });
    };
  }, []);
}

/** Where a board says that Help would change nothing, so its button is off. */
export const HelpUseless = createContext<(useless: boolean) => void>(() => undefined);

/** Says so for as long as `useless`. */
export function useHelpUseless(useless: boolean): void {
  const tell = useContext(HelpUseless);
  useEffect(() => {
    tell(useless);
  }, [useless]);
}
