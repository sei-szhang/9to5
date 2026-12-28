import type { JSX } from "preact";
import type { Assistance } from "./use-assist";

/** What auto play is doing, or the hint asked for, with a button to end it. */
export function AssistBanner({ assist }: { readonly assist: Assistance }): JSX.Element | null {
  if (assist.banner === undefined) return null;
  const who = assist.waiting ? "Waiting" : assist.active ? "Auto play" : "Hint";
  return (
    <div class="play__assist" role="status">
      <span>
        <strong>{who}</strong> {assist.banner}
      </span>
      <button
        type="button"
        class="computer__button"
        onClick={assist.active ? assist.stop : assist.dismiss}
      >
        {assist.active ? "Stop" : "OK"}
      </button>
    </div>
  );
}
