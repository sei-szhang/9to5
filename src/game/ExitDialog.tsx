import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Button } from "../ui";
import { isKey } from "./keybindings";

/**
 * The Menu's Exit (SCR-1782): always asks, saying what EP and PP the run has, then goes back to
 * the menus. Esc stays.
 */
export function ExitDialog(props: {
  /** Unset where the run pays no EP. */
  readonly ep: number | undefined;
  readonly pp: number;
  readonly onExit: () => void;
  readonly onStay: () => void;
}): JSX.Element {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!isKey(e, "cancel")) return;
      e.stopImmediatePropagation();
      props.onStay();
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
        <p>
          This run has {props.ep === undefined ? "" : `${String(props.ep)} EP and `}
          {String(props.pp)} PP. The run is not saved: a day's rewards are banked when it ends, so
          leaving now drops what you earned since.
        </p>
        <div class="play__pause-actions">
          <Button variant="danger" onClick={props.onExit} autoFocus>
            Exit
          </Button>
          <Button variant="ghost" onClick={props.onStay}>
            Stay
          </Button>
        </div>
      </div>
    </div>
  );
}
