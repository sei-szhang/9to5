import { useLayoutEffect } from "preact/hooks";
import type { JSX } from "preact";

/**
 * Between starting a day and its popup (SCR-1500): no key or click reaches the game while the
 * office is still loading or fading in.
 */
export function StartWait({ active }: { readonly active: boolean }): JSX.Element | null {
  // A layout effect: the popup takes the keys as soon as it is on screen, so this one has to let go
  // in the same commit. A plain effect cleans up a frame later, and an Esc before that was lost.
  useLayoutEffect(() => {
    if (!active) return undefined;
    const swallow = (e: KeyboardEvent): void => {
      e.stopImmediatePropagation();
      if (e.code === "Tab") e.preventDefault();
    };
    window.addEventListener("keydown", swallow, { capture: true });
    return () => {
      window.removeEventListener("keydown", swallow, { capture: true });
    };
  }, [active]);
  return active ? <div class="play__wait" aria-hidden="true" /> : null;
}
