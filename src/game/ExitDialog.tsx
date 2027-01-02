import type { JSX } from "preact";
import { useLayoutEffect } from "preact/hooks";
import { Button } from "../ui";
import { isKey } from "./keybindings";

/** EP and PP, as the dialog shows them. */
export interface Earned {
  /** Unset where the run pays no EP. */
  readonly ep: number | undefined;
  readonly pp: number;
}

const amounts = (e: Earned): string =>
  `${e.ep === undefined ? "" : `${String(e.ep)} EP · `}${String(e.pp)} PP`;

/**
 * The Menu's Exit (SCR-1782): always asks, showing what earlier days keep and what today would
 * lose, then goes back to the menus. X leaves, Esc stays.
 */
export function ExitDialog(props: {
  /** Earned on earlier days, banked as each ended. */
  readonly kept: Earned;
  /** Earned today, lost by leaving. */
  readonly lost: Earned;
  /** Auto play or a tester code stopped the recording. */
  readonly unrecorded: boolean;
  /** Set in a Challenge, which keeps its PP only by a trophy (SCR-2640). */
  readonly challengePp?: number | undefined;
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
        {props.challengePp === undefined ? (
          <>
            <dl class="play__exit">
              <dt>Kept (earlier days)</dt>
              <dd data-testid="exit-kept">{amounts(props.kept)}</dd>
              <dt>Lost (today)</dt>
              <dd data-testid="exit-lost">{amounts(props.lost)}</dd>
            </dl>
            <p>The run is not saved.</p>
          </>
        ) : (
          <p>Your {String(props.challengePp)} PP counts only if you leave with a trophy.</p>
        )}
        {props.unrecorded ? <p>Nothing since auto play is recorded.</p> : null}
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
