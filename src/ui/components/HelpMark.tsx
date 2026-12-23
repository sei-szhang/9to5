import type { JSX } from "preact";

/** The "?" that opens a help page, the same everywhere; its name stays "Help" (SCR-1400). */
export function HelpMark({ onClick }: { readonly onClick: () => void }): JSX.Element {
  return (
    <button type="button" class="ui-button" aria-label="Help" title="Help" onClick={onClick}>
      ?
    </button>
  );
}
