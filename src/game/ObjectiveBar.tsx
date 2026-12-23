import type { JSX } from "preact";
import type { Meter } from "../workweek";
import { barFraction } from "./StatBar";

/** Whether a goal's state is shown: `met` or `missed` colors the bar and marks it. */
export type BarState = "met" | "missed" | undefined;

const percent = (f: number): string => `${String(Math.round(f * 1000) / 10)}%`;

/**
 * One goal or limit as a bar (SCR-981): filled to where the player stands, with a mark at the
 * target and both numbers beside the name. The one bar of the day-start popups, the task list, the
 * day results and the character picker.
 */
export function ObjectiveBar(props: {
  readonly meter: Meter;
  readonly state?: BarState;
  /** EP a bonus goal pays. */
  readonly ep?: number | undefined;
  /** The value is not known yet (a random character's start). */
  readonly unknown?: boolean;
}): JSX.Element {
  const { meter, state, ep, unknown } = props;
  const at = (v: number): number => barFraction(v, meter.min, meter.max);
  const zero = at(Math.min(Math.max(0, meter.min), meter.max));
  const here = unknown ? zero : at(meter.value);
  const value = unknown ? "?" : String(Math.round(meter.value));
  const target = `${meter.atMost ? "max " : ""}${String(meter.target)}`;
  const said = `${value}, target ${target}${state ? `, ${state === "met" ? "met" : "not met"}` : ""}`;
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
        {value} / {target}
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
