import type { JSX } from "preact";
import type { WorkWeekRun } from "../../workweek";
import { AppKeys, AppWindow } from "../AppWindow";
import { LeaveWorkApp } from "../LeaveWork";

/**
 * The computer's "Leave Work" window, asked at a door out (SCR-2591). Closing it stays in: the
 * player never went through the door.
 */
export function LeaveDialog(props: {
  readonly run: WorkWeekRun;
  readonly onLeaveWork: () => void;
  readonly onClose: () => void;
}): JSX.Element {
  const title = props.run.words.apps.leaveWork;
  return (
    <AppKeys onClose={props.onClose}>
      <AppWindow title={title} label={title} class="" onClose={props.onClose}>
        <div class="computer__app-body">
          <LeaveWorkApp
            run={props.run}
            onLeaveWork={() => {
              props.onClose();
              props.onLeaveWork();
            }}
          />
        </div>
      </AppWindow>
    </AppKeys>
  );
}
