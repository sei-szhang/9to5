import type { JSX } from "preact";
import type { Meter } from "../workweek";
import { barFraction } from "./StatBar";

/** Whether a goal's state is shown: `met` or `missed` colors the bar and marks it. */
export type BarState = "met" | "missed" | undefined;

const percent = (f: number): string => `${String(Math.round(f * 1000) / 10)}%`;

/**
 * What stands beside a goal's name (SCR-2493): Reputation, social capital and limits say only the
 * bound, "≥ 20" or "≤ -20", as the bar shows where the player stands. A count says how far it has
 * got, except before a run, where only its bound is said.
 */
export function meterText(meter: Meter, value: string, beforeRun: boolean): string {
  const bound = `${meter.atMost ? "≤" : "≥"} ${String(meter.target)}`;
  if (meter.standing || meter.atMost) return bound;
  if (beforeRun) return meter.yesNo === true ? "" : bound;
  return `${value} / ${String(meter.target)}`;
}

/**
 * One goal or limit as a bar (SCR-981): filled to where the player stands, with a mark at the
 * target and {@link meterText} beside the name. The one bar of the day-start popups, the task list,
 * the day results and the character picker.
 */
export function ObjectiveBar(props: {
  readonly meter: Meter;
  readonly state?: BarState;
  /** EP a bonus goal pays. */
  readonly ep?: number | undefined;
  /** The value is not known yet (a random character's start). */
  readonly unknown?: boolean;
  /** Shown before a run: the value is only where it starts. */
  readonly beforeRun?: boolean;
}): JSX.Element {
  const { meter, state, ep, unknown, beforeRun } = props;
  const at = (v: number): number => barFraction(v, meter.min, meter.max);
  const zero = at(Math.min(Math.max(0, meter.min), meter.max));
  const here = unknown ? zero : at(meter.value);
  const value = unknown ? "?" : String(Math.round(meter.value));
  const shown = meterText(meter, value, beforeRun === true);
  const bound = `${meter.atMost ? "at most" : "at least"} ${String(meter.target)}`;
  const said = `${value}, target ${bound}${state ? `, ${state === "met" ? "met" : "not met"}` : ""}`;
  return (
    <div
      class={`objbar${state ? ` is-${state}` : ""}`}
      role="meter"
      aria-label={meter.label}
      aria-valuemin={meter.min}
      aria-valuemax={meter.max}
      aria-valuenow={unknown ? undefined : meter.value}
      aria-valuetext={said}
    >
      <span class="objbar__label">
        {meter.label}
        {ep === undefined ? null : <span class="objbar__ep"> +{String(ep)} EP</span>}
      </span>
      <span class="objbar__numbers">
        {state ? <span aria-hidden="true">{state === "met" ? "✓ " : "✗ "}</span> : null}
        {shown}
      </span>
      <span class="objbar__track">
        <span
          class="objbar__fill"
          style={{ left: percent(Math.min(here, zero)), width: percent(Math.abs(here - zero)) }}
        />
        <span class="objbar__target" style={{ left: percent(at(meter.target)) }} />
        {meter.minimum === undefined ? null : (
          <span
            class="statbar__min"
            title={`Minimum ${String(meter.minimum)}`}
            style={{ left: percent(at(meter.minimum)) }}
          />
        )}
      </span>
    </div>
  );
}
