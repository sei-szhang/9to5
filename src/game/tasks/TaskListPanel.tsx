import type { JSX } from "preact";
import type { WorkWeekRun } from "../../workweek";
import { TasksList } from "./TasksList";
import { CloseButton } from "../../ui";

/** The Tasks window, of the Menu and of the computer's Tasks app. */
export function TaskListPanel(props: {
  readonly run: WorkWeekRun;
  readonly onClose: () => void;
  readonly onOpen: (id: string) => void;
}): JSX.Element {
  const { tasks } = props.run.words.apps;
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label={tasks}>
      <div class="computer__screen computer__screen--task ww-panel">
        <div class="computer__bar">
          <span>{tasks}</span>
          <CloseButton onClose={props.onClose} />
        </div>
        <div class="ww-panel__body">
          <TasksList run={props.run} onOpen={props.onOpen} />
        </div>
      </div>
    </div>
  );
}
