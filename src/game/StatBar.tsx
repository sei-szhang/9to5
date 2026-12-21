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
}

/** Where `value` sits on the bar, 0..1. */
export function barFraction(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/**
 * A labeled bar with a number and a sliding vertical marker. The one bar of the HUD and the
 * character sheet: Reputation uses it now, social capital (-100..100) reuses it later.
 */
export function StatBar(props: StatBarProps): JSX.Element {
  const f = barFraction(props.value, props.min, props.max);
  const pct = `${String(Math.round(f * 1000) / 10)}%`;
  return (
    <div
      class="statbar"
      role="meter"
      aria-label={props.label}
      aria-valuemin={props.min}
      aria-valuemax={props.max}
      aria-valuenow={props.value}
      style={props.color ? { "--statbar-color": props.color } : undefined}
    >
      <span class="statbar__label">{props.label}</span>
      {props.showValue === false ? null : (
        <span class="statbar__value">{String(Math.round(props.value))}</span>
      )}
      <span class="statbar__track">
        <span class="statbar__fill" style={{ width: pct }} />
        <span class="statbar__marker" style={{ left: pct }} />
      </span>
    </div>
  );
}
