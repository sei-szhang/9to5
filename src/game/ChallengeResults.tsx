/** How a Challenge ended (SCR-1630): how far the player got, and the score when they won. */
import type { JSX } from "preact";
import { Button } from "../ui";
import type { WorkWeekRun } from "../workweek";
import type { EpBanking } from "./day-end";
import { DaySound } from "./Scorecard";

/** The paths finished and the questions or games got right, of those the world has. */
function challengeTally(run: WorkWeekRun): {
  readonly paths: { readonly done: number; readonly total: number };
  readonly right: number;
} {
  const attempts = [...run.attempts.values()];
  const right = attempts.reduce((sum, a) => {
    if (!a.trivia) return sum + (a.quality === 1 ? 1 : 0);
    const { questions, answers } = a.trivia;
    return sum + questions.filter((q) => answers[q.id] === q.correctChoiceId).length;
  }, 0);
  const paths = run.challenge?.paths ?? [];
  return {
    paths: { done: paths.filter((p) => run.pathDone(p)).length, total: paths.length },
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
  const { paths, right } = challengeTally(run);
  const title = run.won ? "Challenge complete" : "Challenge over";
  const rows: readonly (readonly [string, string])[] = [
    ["Paths", `${String(paths.done)} of ${String(paths.total)}`],
    [
      run.challenge && [...run.attempts.values()].some((a) => a.trivia) ? "Right" : "Solved",
      String(right),
    ],
    ["Misses", String(run.misses)],
    ["PP", run.won ? String(run.pp) : "Not counted"],
    ...(run.earnsEp && banking && banking.forfeited === undefined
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
        <DaySound passed={run.won} />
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
