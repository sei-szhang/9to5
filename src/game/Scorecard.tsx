import type { JSX } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { Button } from "../ui";
import type { DayReport, WorkWeekRun } from "../workweek";
import { ObjectiveList } from "./Objectives";
import { DayTally } from "./DayTally";
import "./tally.css";
import type { DiscoveryState } from "./discovery";
import {
  bankingText,
  daySave,
  NO_LOGS,
  type EpBanking,
  type RunLogs,
  type RunSave,
  weekTotals,
  type WeekTotals,
} from "./day-end";
import { gainsWords } from "./words";
export type { RunSave } from "./day-end";
import { InteractionLog } from "./InteractionLog";
import { useGameSound } from "./sound/context";
import { RobotIcon } from "./RobotIcon";
import { interactionCount } from "./interactions";
import {
  bonusRows,
  isLastDay,
  RUN_DAYS,
  RunStats,
  scorecardRows,
  type ScoreRow,
} from "./run-stats";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
const WEEKDAY_IDS = ["mon", "tue", "wed", "thu", "fri"] as const;
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

/** "Monday" for 0; days past Friday read as Friday. */
export function weekdayName(day: number): string {
  return DAY_NAMES[Math.min(Math.max(0, day), RUN_DAYS - 1)] ?? "Monday";
}

/** Saves of the current run and the state it started from. */
export interface RunSaves {
  readonly list: readonly RunSave[];
  /** Saves the state after `endedDay` as the start of the next day; replaces an older save of it. */
  readonly save: (endedDay: number) => RunSave;
  /** The state at Monday 9:00, before anything happened. */
  readonly start: RunSave;
  /** Forgets every saved morning: the run is starting over. */
  readonly clear: () => void;
}

/** Keeps the run's saves (in memory only) and its starting state. */
export function useRunSaves(
  run: WorkWeekRun | undefined,
  stats: RunStats,
  discovery: () => DiscoveryState | undefined,
  /** The chat window's and AI Chat's lines so far; read through refs, at any later time. */
  logs: () => RunLogs,
  /** The doors held open for good, read like `discovery`. */
  doors: () => readonly string[] | undefined,
): RunSaves {
  const start = useMemo<RunSave>(
    () => ({
      day: 0,
      run: run?.snapshot(),
      stats: new RunStats().snapshot(),
      discovery: { rooms: [] },
      logs: NO_LOGS,
    }),
    [run],
  );
  const [list, setList] = useState<readonly RunSave[]>([]);
  const save = (endedDay: number): RunSave => {
    const next = daySave(endedDay, run, stats, discovery(), logs(), doors() ?? []);
    setList((old) =>
      [...old.filter((s) => s.day !== next.day), next].sort((a, b) => a.day - b.day),
    );
    return next;
  };
  // A new run keeps none of the old run's mornings (SCR-1734).
  const clear = (): void => {
    setList([]);
  };
  return { list, save, start, clear };
}

/** Puts the run and the counters back to a save. */
export function applySave(save: RunSave, run: WorkWeekRun | undefined, stats: RunStats): void {
  if (run && save.run) run.restore(save.run);
  stats.restore(save.stats);
  stats.day = save.day;
}

/**
 * The end-of-day scorecard (human feedback 26): the day with Success or Failure, then its
 * objectives; Stats and Encounters fold away (SCR-1451). The day is saved on its
 * own (round-3b 12): each day but the last offers the next one, the last offers a new run, and "End run"
 * goes back to the menu with the EP and PP banked so far. A run below its minimum Reputation can
 * only play the day or the run again (SCR-1450). The run is not saved (SCR-310).
 */
export function Scorecard(props: {
  readonly day: number;
  readonly stats: RunStats;
  readonly run: WorkWeekRun | undefined;
  /** What this day added to the EP bank (SCR-311). */
  readonly banking?: EpBanking | undefined;
  readonly onNextDay: () => void;
  /** Plays the day that was not passed again, from its morning (SCR-531). */
  readonly onRetry: () => void;
  readonly onRestart: () => void;
  readonly onEndRun: () => void;
}): JSX.Element {
  const { day, run } = props;
  const objectives = run?.dayReport(day);
  const lost = run?.belowMinimum === true;
  const failed = lost || objectives?.passed === false;
  const rows = allRows(props.stats, day, run, failed);
  const result = failed ? "Failure" : "Success";
  const title = `End of ${weekdayName(day)}`;
  const log = props.stats.interactionLog();
  return (
    <div class="play__scrim">
      <div
        class="play__dialog play__dialog--pause scorecard"
        role="dialog"
        aria-modal="true"
        aria-label={`${title}: ${result}`}
      >
        <DaySound passed={!failed} />
        <h2 class="scorecard__title">
          {title}
          <span class={`scorecard__result scorecard__result--${failed ? "fail" : "ok"}`}>
            {result}
          </span>
        </h2>
        <p class="play__dialog-sub">{summaryText(day, run, objectives)}</p>
        <Numbers {...props} failed={failed} />
        <Teaser day={day} run={run} failed={failed} />
        {isLastDay(day, run?.dayCount) && !failed ? <EndingText run={run} /> : null}
        {props.banking && run?.earnsEp === true ? (
          <p class="scorecard__banked" role="status">
            {bankingText(props.banking, weekdayName(day))}
          </p>
        ) : null}
        <AutoPlayNote run={run} />
        <DayObjectives report={objectives} />
        <Fold title="Stats">
          <ScoreTable day={day} rows={rows} days={run?.dayCount ?? RUN_DAYS} />
        </Fold>
        <Fold title="Encounters" count={interactionCount(log)}>
          <InteractionLog log={log} bare />
        </Fold>
        {resultActions(props, failed, lost)}
      </div>
    </div>
  );
}

/** The day's numbers counting up, with the stamp of a record on a day that was passed. */
function Numbers(
  props: Pick<Parameters<typeof Scorecard>[0], "day" | "run" | "stats" | "banking"> & {
    readonly failed: boolean;
  },
): JSX.Element | null {
  const { day, run, stats, banking, failed } = props;
  if (!run) return null;
  const record = !failed && banking?.record === true;
  return <DayTally day={day} run={run} stats={stats} record={record} />;
}

/** One line about tomorrow after a passed day that has one, when the world wrote it. */
function Teaser(props: {
  readonly day: number;
  readonly run: WorkWeekRun | undefined;
  readonly failed: boolean;
}): JSX.Element | null {
  if (props.failed || isLastDay(props.day, props.run?.dayCount)) return null;
  const days = props.run?.scenarioRules.objectives;
  const text = days?.find((d) => d.day === WEEKDAY_IDS[props.day])?.teaser;
  return text === undefined ? null : <p class="scorecard__teaser">{text}</p>;
}

/** The score table's rows; a passed last day adds its bonuses (SCR-1781). */
function allRows(
  stats: RunStats,
  day: number,
  run: WorkWeekRun | undefined,
  failed: boolean,
): ScoreRow[] {
  const rows = scorecardRows(stats, day, run);
  if (failed || !run || run.gainsOff || run.challenge || !isLastDay(day, run.dayCount)) return rows;
  return [...rows, ...bonusRows(run.dayCount, weekTotals(run), run.earnsEp)];
}

/** The sound a day's results come up with (SCR-1782). A component, so the card itself has no hooks. */
export function DaySound({ passed }: { readonly passed: boolean }): null {
  const play = useGameSound();
  useEffect(() => {
    play(passed ? "day-pass" : "day-fail");
  }, []);
  return null;
}

/** The line under the title: why a day failed, or what happens now. */
function summaryText(
  day: number,
  run: WorkWeekRun | undefined,
  report: DayReport | undefined,
): string {
  const name = weekdayName(day);
  const last = isLastDay(day, run?.dayCount);
  // A shorter world (SCR-1585) is not a week.
  const what = (run?.dayCount ?? RUN_DAYS) === RUN_DAYS ? "week" : "run";
  if (run?.belowMinimum) {
    const min = String(run.minReputation);
    return `Your Reputation fell below the minimum of ${min}. Try ${name} again or restart the run.`;
  }
  if (report && !report.passed) {
    const then = last ? `The ${what} is not passed` : `You can't start ${weekdayName(day + 1)}`;
    return `${failureText(report)} ${then}. Try ${name} again, or end the run.`;
  }
  return last
    ? `The ${what} is over. Your results are recorded.`
    : "Your day so far. It is recorded; ending the run or leaving drops the rest of the run.";
}

/** The buttons under the results. A lost run offers only the day or the run again. */
function resultActions(
  props: Parameters<typeof Scorecard>[0],
  failed: boolean,
  lost: boolean,
): JSX.Element {
  const { day, run } = props;
  const last = isLastDay(day, run?.dayCount);
  const [label, go] = failed
    ? [`Try ${weekdayName(day)} again`, props.onRetry]
    : last
      ? [
          (run?.dayCount ?? RUN_DAYS) === RUN_DAYS ? "Play the week again" : "Play again",
          props.onRestart,
        ]
      : [`Start ${weekdayName(day + 1)}`, props.onNextDay];
  return (
    <div class="play__pause-actions">
      <Button variant="primary" onClick={go} autoFocus>
        {label}
      </Button>
      {lost ? (
        // On Monday, trying the day again already is the whole run.
        day > 0 ? (
          <Button variant="secondary" onClick={props.onRestart}>
            Restart the run
          </Button>
        ) : null
      ) : (
        <Button variant="secondary" onClick={props.onEndRun}>
          End run
        </Button>
      )}
    </div>
  );
}

/** A section of the results, closed until asked for (SCR-1451). */
function Fold(props: {
  readonly title: string;
  readonly count?: string;
  readonly children: ComponentChildren;
}): JSX.Element {
  return (
    <details class="scorecard__fold">
      <summary>
        {props.title}
        {props.count === undefined ? null : <span class="ilog__total">{props.count}</span>}
      </summary>
      <div class="scorecard__fold-body">{props.children}</div>
    </details>
  );
}

/** How the week ends, after a passed last day (SCR-572). */
function EndingText(props: { readonly run: WorkWeekRun | undefined }): JSX.Element | null {
  if (!props.run) return null;
  const ending = props.run.ending();
  return (
    <section class="scorecard__ending" aria-label="Ending">
      {ending ? <h3>{ending.title}</h3> : null}
      {ending?.text === undefined ? null : <p>{ending.text}</p>}
      {ending?.lines.map((l, i) => (
        <p key={i}>{l}</p>
      ))}
      {props.run.gainsOff ? null : (
        <Bonuses totals={weekTotals(props.run)} paysEp={props.run.earnsEp} />
      )}
    </section>
  );
}

/** What the end of the week adds to EP and PP (SCR-1510, SCR-1781). */
function Bonuses({
  totals,
  paysEp,
}: {
  readonly totals: WeekTotals;
  readonly paysEp: boolean;
}): JSX.Element {
  const { epMultiplier: ep, ppMultiplier: pp, reputation } = totals;
  const epPart = paysEp ? `EP ×${String(ep)}, ` : "";
  return (
    <p class="scorecard__multipliers">
      <strong>
        Reputation bonus: +{String(reputation)} {paysEp ? "EP and PP" : "PP"}.
      </strong>
      {(paysEp ? ep : 1) === 1 && pp === 1 ? null : (
        <strong>
          {" "}
          Ending bonus: {epPart}PP ×{String(pp)}.
        </strong>
      )}
    </p>
  );
}

/** Why a day was not passed, in one sentence. */
export function failureText(r: DayReport): string {
  const parts: string[] = [];
  if (r.met < r.need)
    parts.push(
      `you met ${String(r.met)} of the ${String(r.need)} ${r.need === 1 ? "goal" : "goals"} needed`,
    );
  const broken = r.limits.filter((l) => !l.met).length;
  if (broken > 0) parts.push(`you broke ${broken === 1 ? "a limit" : `${String(broken)} limits`}`);
  const why = parts.join(" and ");
  return `${why.charAt(0).toUpperCase()}${why.slice(1)}.`;
}

/** The day's objectives with what was reached and what was asked. */
function DayObjectives(props: { readonly report: DayReport | undefined }): JSX.Element | null {
  if (!props.report) return null;
  return (
    <section class="scorecard__objectives" aria-label="Objectives">
      <h3>Objectives</h3>
      <ObjectiveList report={props.report} view="result" />
    </section>
  );
}

function withUnit(v: number, unit: string | undefined): string {
  return unit ? `${String(v)} ${unit}` : String(v);
}

/** The Game tab's saves: resume at the start of the run or at the morning after a saved day. */
export function SavesList(props: {
  readonly saves: readonly RunSave[];
  readonly onResume: (save: RunSave | undefined) => void;
}): JSX.Element | null {
  return (
    <section class="scorecard__saves" aria-label="Saves">
      <h3>Saves</h3>
      <p class="muted">Go back within this run. Nothing here is kept once you leave the world.</p>
      <ul>
        <li>
          <Button
            variant="secondary"
            onClick={() => {
              props.onResume(undefined);
            }}
          >
            Start of the run (Monday 9:00 AM)
          </Button>
        </li>
        {props.saves.map((s) => (
          <li key={s.day}>
            <Button
              variant="secondary"
              onClick={() => {
                props.onResume(s);
              }}
            >
              {weekdayName(s.day)} 9:00 AM (after {weekdayName(s.day - 1)})
              {s.run?.autoplayed === true ? (
                <span class="scorecard__auto">
                  {" "}
                  <RobotIcon /> Auto play used
                </span>
              ) : null}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ScoreTable(props: {
  readonly day: number;
  readonly rows: readonly ScoreRow[];
  readonly days: number;
}): JSX.Element {
  const { day, rows } = props;
  return (
    <table class="scorecard__table">
      <thead>
        <tr>
          <th scope="col">Stats</th>
          {DAY_LABELS.slice(0, props.days).map((d, i) => (
            <th
              key={d}
              scope="col"
              class={i === Math.min(day, props.days - 1) ? "scorecard__today" : undefined}
            >
              {d}
            </th>
          ))}
          <th scope="col">Total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} class={r.highlight ? "scorecard__hl" : undefined}>
            <th scope="row">{r.label}</th>
            {r.values.map((v, i) => (
              <td key={i}>{v === undefined ? "–" : withUnit(v, r.unit)}</td>
            ))}
            <td class="scorecard__total">
              {r.total === undefined ? "–" : withUnit(r.total, r.unit)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function AutoPlayNote({ run }: { readonly run: WorkWeekRun | undefined }): JSX.Element | null {
  return run?.gainsOff ? (
    <p class="scorecard__banked" role="status">
      Auto play was used: {gainsWords(run)} from this run are not recorded.
    </p>
  ) : null;
}
