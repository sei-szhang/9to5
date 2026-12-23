import type { JSX } from "preact";
import { SocialBars } from "./SocialBars";
import { useMemo, useState } from "preact/hooks";
import { Button } from "../ui";
import type { DayReport, WorkWeekRun } from "../workweek";
import { ObjectiveList } from "./Objectives";
import type { DiscoveryState } from "./discovery";
import {
  bankingText,
  daySave,
  NO_LOGS,
  type EpBanking,
  type RunLogs,
  type RunSave,
} from "./day-end";
export type { RunSave } from "./day-end";
import { InteractionLog } from "./InteractionLog";
import { isLastDay, RUN_DAYS, RunStats, scorecardRows, type ScoreRow } from "./run-stats";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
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
  return { list, save, start };
}

/** Puts the run and the counters back to a save. */
export function applySave(save: RunSave, run: WorkWeekRun | undefined, stats: RunStats): void {
  if (run && save.run) run.restore(save.run);
  stats.restore(save.stats);
  stats.day = save.day;
}

/**
 * The end-of-day scorecard (human feedback 26): one row per metric, a column per weekday and a
 * total, EP and PP highlighted. The day is saved on its own (round-3b 12): Monday–Thursday offer
 * the next day, Friday offers a new week, and "End run" goes back to the menu with the EP and PP
 * banked so far. The run is not saved (SCR-310).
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
  const { day } = props;
  const last = isLastDay(day);
  const rows = scorecardRows(props.stats, day, props.run);
  const objectives = props.run?.dayReport(day);
  const failed = objectives?.passed === false;
  const title = failed
    ? `Run over: ${weekdayName(day)} not passed`
    : last
      ? "The week is over"
      : `End of ${weekdayName(day)}`;
  return (
    <div class="play__scrim">
      <div
        class="play__dialog play__dialog--pause scorecard"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <h2>{title}</h2>
        <p class="play__dialog-sub">
          {failed
            ? `${failureText(objectives)} ${last ? "The week is not passed" : `You can't start ${weekdayName(day + 1)}`}. Try ${weekdayName(day)} again, or end the run.`
            : last
              ? "Your week, day by day. Your results are recorded."
              : "Your day so far. It is recorded; ending the run or leaving drops the rest of the run."}
        </p>
        {last && !failed ? <EndingText run={props.run} /> : null}
        {props.banking ? (
          <p class="scorecard__banked" role="status">
            {bankingText(props.banking, weekdayName(day))}
          </p>
        ) : null}
        <AutoPlayNote run={props.run} />
        <DayObjectives report={objectives} />
        <ScoreTable day={day} rows={rows} />
        {props.run ? (
          <section class="scorecard__social" aria-label="Social capital">
            <h3>Social capital</h3>
            <SocialBars
              values={props.run.social}
              change={props.run.socialOnDay(day)}
              variant="full"
            />
          </section>
        ) : null}
        <InteractionLog log={props.stats.interactionLog()} />
        <div class="play__pause-actions">
          {failed ? (
            <Button variant="primary" onClick={props.onRetry} autoFocus>
              Try {weekdayName(day)} again
            </Button>
          ) : last ? (
            <Button variant="primary" onClick={props.onRestart} autoFocus>
              Play the week again
            </Button>
          ) : (
            <Button variant="primary" onClick={props.onNextDay} autoFocus>
              Start {weekdayName(day + 1)}
            </Button>
          )}
          <Button variant="secondary" onClick={props.onEndRun}>
            End run
          </Button>
        </div>
      </div>
    </div>
  );
}

/** How the week ends, after a passed last day (SCR-572). */
function EndingText(props: { readonly run: WorkWeekRun | undefined }): JSX.Element | null {
  const ending = props.run?.ending();
  if (!ending) return null;
  return (
    <section class="scorecard__ending" aria-label="Ending">
      <h3>{ending.title}</h3>
      {ending.text === undefined ? null : <p>{ending.text}</p>}
      {ending.lines.map((l, i) => (
        <p key={i}>{l}</p>
      ))}
    </section>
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

/** True when quitting mid-run would drop EP or PP (those are banked at each day end). */
export function quitNeedsConfirm(
  run: { readonly ep: number; readonly pp: number } | undefined,
): boolean {
  return run !== undefined && (run.ep > 0 || run.pp > 0);
}

/** "Quit to menu", which asks first while the run has EP or PP (round-3b 12). */
export function QuitButton(props: {
  readonly ep: number;
  readonly pp: number;
  readonly onQuit: () => void;
}): JSX.Element {
  const [asking, setAsking] = useState(false);
  const risky = quitNeedsConfirm(props);
  if (!asking || !risky) {
    return (
      <Button
        variant="secondary"
        onClick={() => {
          if (risky) setAsking(true);
          else props.onQuit();
        }}
      >
        Quit to menu
      </Button>
    );
  }
  return (
    <div class="play__quit" role="alertdialog" aria-label="Quit to the menu?">
      <p>
        You have {String(props.ep)} EP and {String(props.pp)} PP in this run. This run is not saved.
        EP and PP are banked when a day ends, so quitting now drops what you earned since.
      </p>
      <Button variant="danger" onClick={props.onQuit} autoFocus>
        Quit anyway
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          setAsking(false);
        }}
      >
        Stay
      </Button>
    </div>
  );
}

/** The Game tab's saves: resume at the start of the run or at the morning after a saved day. */
export function SavesList(props: {
  readonly saves: readonly RunSave[];
  readonly onResume: (save: RunSave | undefined) => void;
}): JSX.Element | null {
  return (
    <section class="scorecard__saves" aria-label="Saves">
      <h3>Saves</h3>
      <p class="muted">
        Go back within this run. Nothing here is kept once you leave the scenario.
      </p>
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
}): JSX.Element {
  const { day, rows } = props;
  return (
    <table class="scorecard__table">
      <thead>
        <tr>
          <th scope="col">Metric</th>
          {DAY_LABELS.map((d, i) => (
            <th
              key={d}
              scope="col"
              class={i === Math.min(day, RUN_DAYS - 1) ? "scorecard__today" : undefined}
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
  return run?.autoplayed ? (
    <p class="scorecard__banked" role="status">
      Auto play was used: EP and PP from this run are not recorded.
    </p>
  ) : null;
}
