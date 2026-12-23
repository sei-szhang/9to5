import type { ComponentChildren, JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { useCloseLock } from "../close-lock";
import { useGameSound } from "../sound/context";
import { TimerBar } from "./TimerBar";
import { useTicker } from "./shared";

/** What a timed board keeps while its window is closed. */
export interface ClockState {
  readonly started: boolean;
  readonly t: number;
}

/**
 * The time limit of a game that has no clock of its own (SCR-760): the board stays hidden until
 * Start, so that no time to think comes free, then the bar runs down and `timeUp` turns true.
 */
export function Clock(props: {
  readonly seconds: number;
  /** Extra seconds past the limit (SCR-1300); `used` still counts against the limit. */
  readonly bonus?: number;
  readonly initial: ClockState | undefined;
  readonly save: (state: ClockState) => void;
  /** True while the clock waits: the Help confirm is open, or the game is over. */
  readonly stopped: boolean;
  /** True once the game has ended: the board shows even if it was never started. */
  readonly over: boolean;
  /** `used` is the share of the time gone. */
  readonly children: (timeUp: boolean, used: number) => ComponentChildren;
}): JSX.Element {
  const [clock, setClock] = useState<ClockState>(props.initial ?? { started: false, t: 0 });
  const play = useGameSound();
  const latest = useRef(clock);
  latest.current = clock;
  const update = (next: ClockState): void => {
    latest.current = next;
    props.save(next);
    setClock(next);
  };
  const bonus = props.bonus ?? 0;
  const end = props.seconds + bonus;
  useCloseLock(clock.started && !props.over);
  useTicker(clock.started && !props.stopped && !props.over && clock.t < end, (dt) => {
    update({ started: true, t: Math.min(end, latest.current.t + dt) });
  });
  // A board that was running when it was closed carries on; one already over time ends at once.
  const timeUp = clock.t >= end;
  useEffect(() => {
    if (props.initial?.started) update({ ...latest.current });
  }, []);
  if (!clock.started && !props.over)
    return (
      <button
        type="button"
        class="computer__button mg__big mg__start"
        onClick={() => {
          play("start");
          update({ started: true, t: 0 });
        }}
      >
        Start ({props.seconds} s{bonus > 0 ? ` + ${String(bonus)} s` : ""})
      </button>
    );
  return (
    <>
      {props.children(timeUp, Math.min(1, clock.t / props.seconds))}
      <TimerBar left={props.seconds - clock.t} total={props.seconds} bonus={bonus} label="left" />
    </>
  );
}

/** Ends a board whose time ran out, once. */
export function TimeUp(props: { readonly onUp: () => void }): null {
  useEffect(props.onUp, []);
  return null;
}
