import type { JSX } from "preact";
import { Button } from "../ui";
import type { WorkWeekRun } from "../workweek";
import { useRun } from "./ww-hooks";

/** The computer's "Leave Work" app (SCR-571): end the day early once its work is done. */
export function LeaveWorkApp(props: {
  readonly run: WorkWeekRun;
  readonly onLeaveWork: () => void;
}): JSX.Element {
  useRun(props.run);
  const home = props.run.goHome();
  if (!home?.ready)
    return (
      <div class="ww-leave">
        <h3>Not yet</h3>
        <p>Before you can leave:</p>
        <ul>
          {(home?.waiting ?? []).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    );
  return (
    <div class="ww-leave">
      <h3>Done for today?</h3>
      {home.missed.length > 0 ? (
        <>
          <p>If you leave now you will miss:</p>
          <ul>
            {home.missed.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </>
      ) : (
        <p>Nothing is left that you would miss.</p>
      )}
      <Button variant="primary" onClick={props.onLeaveWork}>
        Leave now
      </Button>
    </div>
  );
}
