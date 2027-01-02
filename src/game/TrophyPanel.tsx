/** The trophy at the end of a Challenge path (SCR-2640): leave with it, or play on without it. */
import type { JSX } from "preact";
import { Button } from "../ui";
import type { WorkWeekRun } from "../workweek";
import { useModalKeys } from "./ww-hooks";

/**
 * Asks whether to leave with the trophy. Playing on gives it up, so while that is possible Esc
 * does not close the dialog: the player has to choose.
 */
export function TrophyPanel(props: {
  readonly run: WorkWeekRun;
  readonly placementId: string;
  readonly onClose: () => void;
}): JSX.Element {
  const { run, placementId, onClose } = props;
  const risk = run.canLeaveTrophy(placementId);
  useModalKeys(() => {
    if (!risk) onClose();
  });
  return (
    <div class="play__scrim">
      <div
        class="play__dialog play__dialog--pause"
        role="dialog"
        aria-modal="true"
        aria-label="Take the trophy?"
        data-testid="trophy-panel"
      >
        <h2>🏆 Take the trophy?</h2>
        <p>
          <b>Take it:</b> the run ends and your {String(run.pp)} PP counts.
        </p>
        {risk ? (
          <p data-testid="trophy-risk">
            <b>Play on:</b> this trophy is gone. Lose, and no PP counts.
          </p>
        ) : (
          <p>This is the last trophy.</p>
        )}
        <div class="play__pause-actions">
          <Button
            variant="primary"
            data-testid="trophy-take"
            autoFocus
            onClick={() => {
              onClose();
              run.takeTrophy(placementId);
            }}
          >
            Take it
          </Button>
          <Button
            variant="secondary"
            data-testid="trophy-leave"
            onClick={() => {
              onClose();
              run.leaveTrophy(placementId);
            }}
          >
            {risk ? "Play on" : "Not yet"}
          </Button>
        </div>
      </div>
    </div>
  );
}
