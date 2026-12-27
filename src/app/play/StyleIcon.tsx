import type { JSX } from "preact";
import { STYLE_NAMES, type StyleId } from "../../core";

/** One line drawing per rendering style, in a 24 by 24 box. */
const PATHS: Readonly<Record<StyleId, string>> = {
  // A camera.
  lifelike: "M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  // A burst.
  comic:
    "M12 2l2.5 5 5.500-2-2 5.500 4 2.500-5 2 2 5.500-5-2.500L12 22l-2-4.500-5 2 2-5-4.500-2.500 5-2-2-5 5 2z",
  // A blocky heart.
  pixel: "M5 5h4v3h6V5h4v3h2v6h-3v3h-3v3H9v-3H6v-3H3V8h2z",
  // An open book.
  storybook: "M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14",
  // A pencil.
  sketch: "M4 20l1-5L16 4l4 4L9 19zM13.500 6.500l4 4",
  // A brimmed hat.
  noir: "M2 17c6 3 14 3 20 0M6 16l1.500-9c1.500-2 3-1 4.500 0 1.500-1 3-2 4.500 0L18 16M7 12.500c3 1 7 1 10 0",
  // A folded paper boat.
  papercraft: "M3 14h18l-3 6H6zM12 3v11M12 3l6 11H6z",
  // A chip.
  cyber: "M7 7h10v10H7zM10 2v5M14 2v5M10 17v5M14 17v5M2 10h5M2 14h5M17 10h5M17 14h5",
};

/** The mark of the style a world is made in, beside its name. */
export function StyleIcon({ style }: { readonly style: StyleId }): JSX.Element {
  const name = `${STYLE_NAMES[style]} style`;
  return (
    <span class="scn-style" role="img" aria-label={name} title={name}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path
          d={PATHS[style]}
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </span>
  );
}
