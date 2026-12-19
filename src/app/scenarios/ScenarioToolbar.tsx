import type { ComponentChildren, JSX } from "preact";
import { refreshLive } from "./live";

/**
 * Refresh of the Play lobby and the Scenario Editor: re-reads `content/user/` through the local
 * server (`npm run dev` or `npm run serve`, SCR-042, SCR-045).
 */
export function ScenarioToolbar(props: {
  readonly onNote: (text: string) => void;
  readonly onChanged: () => void;
  readonly children?: ComponentChildren;
}): JSX.Element {
  return (
    <p class="scn-actions">
      <button
        type="button"
        class="ui-button"
        onClick={() => {
          void refreshLive().then((r) => {
            props.onNote(r.message);
            props.onChanged();
          });
        }}
      >
        Refresh
      </button>
      {props.children}
    </p>
  );
}
