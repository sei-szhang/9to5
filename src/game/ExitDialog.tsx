import type { JSX } from "preact";
import { useLayoutEffect } from "preact/hooks";
import { Button } from "../ui";
import { isKey } from "./keybindings";

/**
 * The Menu's Exit (SCR-1782): always asks, saying what EP and PP the run has, then goes back to
 * the menus. X leaves, Esc stays.
 */
export function ExitDialog(props: {
  /** Unset where the run pays no EP. */
  readonly ep: number | undefined;
  readonly pp: number;
  /** A Challenge keeps its PP only by a trophy (SCR-2640). */
  readonly challenge?: boolean | undefined;
  readonly onExit: () => void;
  readonly onStay: () => void;
}): JSX.Element {
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      // X opened this from the Menu, so a second X leaves (SCR-2330); a held key does not.
      const leave = isKey(e, "exit") && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (!leave && !isKey(e, "cancel")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (leave) props.onExit();
      else props.onStay();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);
  return (
    <div class="play__scrim">
      <div class="play__dialog" role="alertdialog" aria-modal="true" aria-label="Exit?">
        <h2>Exit?</h2>
        {props.challenge ? (
          <p>Your {String(props.pp)} PP counts only if you leave with a trophy.</p>
        ) : (
          <p>
            This run has {props.ep === undefined ? "" : `${String(props.ep)} EP and `}
            {String(props.pp)} PP. The run is not saved: a day's rewards are banked when it ends, so
            leaving now drops what you earned since.
          </p>
        )}
        <div class="play__pause-actions">
          <Button variant="danger" onClick={props.onExit} autoFocus>
            Exit <kbd>X</kbd>
          </Button>
          <Button variant="ghost" onClick={props.onStay}>
            Stay
          </Button>
        </div>
      </div>
    </div>
  );
}
