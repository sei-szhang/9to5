import type { JSX } from "preact";

/** The mark of auto play: its button, the HUD once gains are off and saved days (SCR-1783). */
export function RobotIcon(props: {
  /** What it says when it stands alone; left out inside a button that has its own name. */
  readonly label?: string;
}): JSX.Element {
  const named = props.label !== undefined;
  return (
    <svg
      class="roboticon"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      role={named ? "img" : undefined}
      aria-label={props.label}
      aria-hidden={named ? undefined : "true"}
    >
      {named ? <title>{props.label}</title> : null}
      <path
        d="M5 8h14v11H5zM12 8V4M9.5 4h5M2 12v3m20-3v3M9 12.5v.5m6-.5v.5M9 16h6"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}
