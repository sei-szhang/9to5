import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { stillness, useCountUp } from "./count-up";
import type { RunStats } from "./run-stats";
import { useGameSound } from "./sound/context";

/** When each number starts counting, and how long it counts (ms). */
const STEP_MS = 250;
const COUNT_MS = 900;

/** Whether the player pressed something since the results came up: they are in a hurry. */
function useSkip(): boolean {
  const [skipped, setSkipped] = useState(stillness);
  useEffect(() => {
    const skip = (): void => {
      setSkipped(true);
    };
    window.addEventListener("pointerdown", skip, true);
    window.addEventListener("keydown", skip, true);
    return () => {
      window.removeEventListener("pointerdown", skip, true);
      window.removeEventListener("keydown", skip, true);
    };
  }, []);
  return skipped;
}

function Score(props: {
  readonly label: string;
  readonly value: number;
  readonly from?: number | undefined;
  readonly gain?: boolean;
  readonly order: number;
  readonly done: boolean;
  readonly children?: JSX.Element | null;
}): JSX.Element {
  const { label, value, gain, order, done } = props;
  const shown = useCountUp(value, {
    from: props.from ?? 0,
    delay: order * STEP_MS,
    ms: COUNT_MS,
    done,
  });
  const sign = (v: number): string => (gain === true && v > 0 ? `+${String(v)}` : String(v));
  return (
    <div class="tally__score" role="group" aria-label={`${label} ${sign(value)}`}>
      <span class="tally__label">{label}</span>
      <span class="tally__value" aria-hidden="true">
        {sign(shown)}
      </span>
      {props.children}
    </div>
  );
}

/** Lands on the PP once it has counted up. */
function Stamp({ done }: { readonly done: boolean }): JSX.Element {
  const play = useGameSound();
  useEffect(() => {
    const timer = setTimeout(
      () => {
        play("collect-new");
      },
      done ? 0 : COUNT_MS,
    );
    return () => {
      clearTimeout(timer);
    };
  }, []);
  return (
    <strong class={`tally__stamp${done ? " tally__stamp--down" : ""}`} role="status">
      New best
    </strong>
  );
}

/**
 * The day's numbers, counting up one after another: PP and EP earned that day and where Reputation
 * now stands. Any press shows them in full.
 */
export function DayTally(props: {
  readonly day: number;
  readonly run: WorkWeekRun;
  readonly stats: RunStats;
  /** The run beat the scenario's best PP. */
  readonly record: boolean;
}): JSX.Element {
  const { day, run } = props;
  const done = useSkip();
  const today = run.earnings.filter((e) => e.day === day);
  const sum = (key: "pp" | "ep"): number => today.reduce((s, e) => s + e[key], 0);
  const reputation = Math.round(run.reputation);
  const morning = day > 0 ? props.stats.of(day - 1).reputation : undefined;
  return (
    <div class="tally">
      <Score label="PP" value={sum("pp")} gain order={0} done={done}>
        {props.record ? <Stamp done={done} /> : null}
      </Score>
      {run.earnsEp ? <Score label="EP" value={sum("ep")} gain order={1} done={done} /> : null}
      <Score
        label="Reputation"
        value={reputation}
        from={morning === undefined ? undefined : Math.round(morning)}
        order={run.earnsEp ? 2 : 1}
        done={done}
      />
    </div>
  );
}
