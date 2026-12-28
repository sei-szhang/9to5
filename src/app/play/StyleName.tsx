import type { JSX } from "preact";
import { STYLE_NAMES, type StyleId } from "../../core";

/** The name of the style a world is made in, beside the world's name (SCR-2361). */
export function StyleName({ style }: { readonly style: StyleId }): JSX.Element {
  return (
    <span class="scn-style" title={`${STYLE_NAMES[style]} style`}>
      {STYLE_NAMES[style]}
    </span>
  );
}
