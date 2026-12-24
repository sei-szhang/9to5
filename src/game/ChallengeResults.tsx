/** How a Challenge ended (SCR-1630): how far the player got, and the score when they won. */
import type { JSX } from "preact";
import { Button } from "../ui";
import type { WorkWeekRun } from "../workweek";
import type { EpBanking } from "./day-end";

/** The rooms cleared and the questions or games got right, of those the world has. */
export function challengeTally(run: WorkWeekRun): {
  readonly rooms: { readonly done: number; readonly total: number };
  readonly right: number;
} {
  const attempts = [...run.attempts.values()];
  const right = attempts.reduce((sum, a) => {
    if (!a.trivia) return sum + (a.quality === 1 ? 1 : 0);
    const { questions, answers } = a.trivia;
    return sum + questions.filter((q) => answers[q.id] === q.correctChoiceId).length;
  }, 0);
  return {
    rooms: {
      done: run.epics().filter((e) => e.done === e.tasks.length).length,
      total: run.files.taskBank.epics?.length ?? 0,
    },
    right,
  };
}

/** The results of a Challenge, in place of the end-of-day scorecard. */
export function ChallengeResults(props: {
  readonly run: WorkWeekRun;
  readonly banking?: EpBanking | undefined;
  readonly onRestart: () => void;
  readonly onEndRun: () => void;
}): JSX.Element {
  const { run, banking } = props;
  const { rooms, right } = challengeTally(run);
  const title = run.won ? "Challenge complete" : "Challenge over";
  const rows: readonly (readonly [string, string])[] = [
    ...(rooms.total > 0
      ? [["Rooms", `${String(rooms.done)} of ${String(rooms.total)}`] as const]
      : []),
    ["Right", String(right)],
    ["Misses", String(run.misses)],
    ["PP", String(run.pp)],
    ...(banking && banking.forfeited === undefined
      ? [["EP banked", `+${String(banking.added)}`] as const]
      : []),
  ];
  return (
    <div class="play__scrim">
      <div
        class="play__dialog play__dialog--pause scorecard"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <h2 class="scorecard__title">
          <span class={`scorecard__result scorecard__result--${run.won ? "ok" : "fail"}`}>
            {title}
          </span>
        </h2>
        <table class="scorecard__table" data-testid="challenge-results">
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div class="play__pause-actions">
          <Button variant="primary" onClick={props.onRestart} autoFocus>
            Try again
          </Button>
          <Button variant="secondary" onClick={props.onEndRun}>
            End run
          </Button>
        </div>
      </div>
    </div>
  );
}
