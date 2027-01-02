import type { Settings } from "../../core";

/** Shared props of the settings sections. */
export interface SectionProps {
  readonly draft: Settings;
  readonly update: (change: (next: Settings) => void) => void;
}
