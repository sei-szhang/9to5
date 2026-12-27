import type { JSX } from "preact";

/** Props of {@link StatBar}. */
export interface StatBarProps {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  /** Fill and marker color (a CSS color). */
  readonly color?: string;
  /** Show the number next to the label. Default true. */
  readonly showValue?: boolean;
  /** Fill from 0 (the middle of a -100..100 bar) to the value instead of from the left end. */
  readonly fromZero?: boolean;
  /** A mark for a value the bar must not fall below (SCR-1450). */
  readonly minimum?: number | undefined;
  /** Poles under the bar, e.g. ["cold", "friendly"]. */
  readonly poles?: readonly [string, string];
}

/** Where `value` sits on the bar, 0..1. */
export function barFraction(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/**
 * A labeled bar with a number and a sliding vertical marker. The one bar of the HUD and the
 * character sheet: Reputation, and the four social capital axes (-100..100, filled from 0).
 */
export function StatBar(props: StatBarProps): JSX.Element {
  const f = barFraction(props.value, props.min, props.max);
  const pct = `${String(Math.round(f * 1000) / 10)}%`;
  const zero = props.fromZero ? barFraction(0, props.min, props.max) : 0;
  const fill = {
    left: `${String(Math.round(Math.min(f, zero) * 1000) / 10)}%`,
    width: `${String(Math.round(Math.abs(f - zero) * 1000) / 10)}%`,
  };
  // Reputation as low as it may go: the next loss ends the run (SCR-1954).
  const low = props.minimum !== undefined && props.value <= props.minimum;
  return (
    <div
      class={low ? "statbar statbar--low" : "statbar"}
      role="meter"
      aria-label={props.label}
      aria-valuemin={props.min}
      aria-valuemax={props.max}
      aria-valuenow={props.value}
      aria-valuetext={
        props.minimum === undefined
          ? undefined
          : `${String(Math.round(props.value))}, minimum ${String(props.minimum)}`
      }
      style={props.color ? { "--statbar-color": props.color } : undefined}
    >
      <span class="statbar__label">{props.label}</span>
      {props.showValue === false ? null : (
        <span class="statbar__value">{String(Math.round(props.value))}</span>
      )}
      <span class="statbar__track">
        <span class="statbar__fill" style={fill} />
        <span class="statbar__marker" style={{ left: pct }} />
        {props.minimum === undefined ? null : (
          <span
            class="statbar__min"
            title={`Minimum ${String(props.minimum)}`}
            style={{
              left: `${String(Math.round(barFraction(props.minimum, props.min, props.max) * 1000) / 10)}%`,
            }}
          />
        )}
      </span>
      {props.poles ? (
        <span class="statbar__poles">
          <span>{props.poles[0]}</span>
          <span>{props.poles[1]}</span>
        </span>
      ) : null}
    </div>
  );
}
