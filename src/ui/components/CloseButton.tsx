import type { JSX } from "preact";

/**
 * The close button of a popup or panel (SCR-370): an × that always sits at the top right. Put it
 * last in a `.dialog-head` (or a window's title bar) so it ends up there.
 */
export function CloseButton(props: {
  readonly onClose: () => void;
  /** Accessible name and tooltip. */
  readonly label?: string;
  readonly autoFocus?: boolean;
}): JSX.Element {
  const label = props.label ?? "Close";
  return (
    <button
      type="button"
      class="ui-close"
      aria-label={label}
      title={label}
      autoFocus={props.autoFocus}
      onClick={props.onClose}
    >
      ×
    </button>
  );
}
