/** The trophy at the end of a Challenge path (SCR-1670): take it to end the run. */
import type { JSX } from "preact";
import { Button } from "../ui";
import type { WorkWeekRun } from "../workweek";
import { useModalKeys } from "./WorkWeekUi";

/** Asks whether to end the run here, and says when other paths still hold PP. */
export function TrophyPanel(props: {
  readonly run: WorkWeekRun;
  readonly placementId: string;
  readonly onClose: () => void;
}): JSX.Element {
  const { run, onClose } = props;
  useModalKeys(onClose);
  const more = run.challenge?.paths.some((p) => !run.pathDone(p)) === true;
  return (
    <div class="play__scrim">
      <div
        class="play__dialog play__dialog--pause"
        role="dialog"
        aria-modal="true"
        aria-label="End the run?"
        data-testid="trophy-panel"
      >
        <h2>🏆 End the run?</h2>
        {more ? <p>You can go back and earn more PP on the other paths.</p> : null}
        <div class="play__pause-actions">
          <Button variant="secondary" onClick={onClose} autoFocus>
            Keep playing
          </Button>
          <Button
            variant="primary"
            data-testid="trophy-take"
            onClick={() => {
              onClose();
              run.takeTrophy(props.placementId);
            }}
          >
            End run
          </Button>
        </div>
      </div>
    </div>
  );
}
