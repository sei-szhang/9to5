/**
 * The elements of a world that can be seen or edited as more than text (SCR-1311). This is the
 * one place a previewer is registered: the element gets its sub-tabs from here, and its tab the
 * previewer icon. A new one also needs its view in WorldViewer's `SubBody`.
 */
import { CHARACTERS_FORMAT } from "../../workweek";

/** One way an element can be seen: the sub-tab it adds. */
export interface Previewer {
  /** The sub-tab it opens in. */
  readonly id: "visual" | "preview" | "view" | "test";
  readonly label: string;
}

const VISUALIZE: readonly Previewer[] = [{ id: "visual", label: "Visualize" }];
const PREVIEW: readonly Previewer[] = [{ id: "preview", label: "Preview" }];

/** By format. A `visual` editor is complete, so the element opens in it. */
const PREVIEWERS: Readonly<Record<string, readonly Previewer[]>> = {
  "9to5-blueprint": [
    { id: "view", label: "View" },
    { id: "test", label: "Test" },
  ],
  [CHARACTERS_FORMAT]: VISUALIZE,
  "9to5-people-bank": VISUALIZE,
  "9to5-decoration-bank": VISUALIZE,
  "9to5-furnishing-bank": PREVIEW,
  "9to5-image-bank": PREVIEW,
  "9to5-picture-layout": PREVIEW,
  "9to5-audio-bank": PREVIEW,
  "9to5-puzzle-bank": PREVIEW,
};

/** The previewers of a format; none for one that is only text. */
export function previewersOf(format: string | undefined): readonly Previewer[] {
  return PREVIEWERS[format ?? ""] ?? [];
}
