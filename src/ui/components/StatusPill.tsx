import type { ComponentChildren, JSX } from "preact";

/** Pill tone. Each tone also has a distinct marker shape (color-blind safe). */
export type PillTone = "ok" | "warn" | "danger" | "neutral";

/** Props for {@link StatusPill}. */
export interface StatusPillProps {
  readonly tone: PillTone;
  readonly children: ComponentChildren;
}

/** Small status label with a colored, shaped marker. */
export function StatusPill({ tone, children }: StatusPillProps): JSX.Element {
  return <span class={`ui-pill ui-pill--${tone}`}>{children}</span>;
}
