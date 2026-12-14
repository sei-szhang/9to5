import type { JSX } from "preact";

/** Props for {@link ProgressBar}. */
export interface ProgressBarProps {
  /** 0..1, or undefined for indeterminate. */
  readonly value: number | undefined;
  readonly label: string;
}

/** Thin determinate progress bar. */
export function ProgressBar({ value, label }: ProgressBarProps): JSX.Element {
  const percent =
    value === undefined ? undefined : Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      class="ui-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div class="ui-progress__bar" style={{ width: `${percent ?? 30}%` }} />
    </div>
  );
}
