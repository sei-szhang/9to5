import type { JSX } from "preact";
import { SocialBars } from "./SocialBars";
import { useMemo, useState } from "preact/hooks";
import { Button } from "../ui";
import type { RunSnapshot, WorkWeekRun } from "../workweek";
import type { DiscoveryState } from "./discovery";
import { InteractionLog } from "./InteractionLog";
import { RUN_DAYS, RunStats, scorecardRows, type ScoreRow, type StatsSnapshot } from "./run-stats";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

/** "Monday" for 0; days past Friday read as Friday. */
export function weekdayName(day: number): string {
  return DAY_NAMES[Math.min(Math.max(0, day), RUN_DAYS - 1)] ?? "Monday";
}

/**
 * A save made on the scorecard (SCR-039): the state at the start of `day` (the next morning).
 * Saves live only as long as the run on screen; quitting to the menu drops them.
 */
export interface RunSave {
  /** The 0-based weekday the save resumes at 9:00. */
  readonly day: number;
  readonly run: RunSnapshot | undefined;
  readonly stats: StatsSnapshot;
  /** Explored rooms (map symbols, D-089); undefined before the 3D view exists. */
  readonly discovery: DiscoveryState | undefined;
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
): RunSaves {
  const start = useMemo<RunSave>(
    () => ({
      day: 0,
      run: run?.snapshot(),
      stats: new RunStats().snapshot(),
      discovery: { rooms: [] },
    }),
    [run],
  );
  const [list, setList] = useState<readonly RunSave[]>([]);
  const save = (endedDay: number): RunSave => {
    const next: RunSave = {
      day: endedDay + 1,
      run: run?.snapshot(),
      stats: stats.snapshot(),
      discovery: discovery(),
    };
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
 * banked so far.
 */
export function Scorecard(props: {
  readonly day: number;
  readonly stats: RunStats;
  readonly run: WorkWeekRun | undefined;
  readonly onNextDay: () => void;
  readonly onRestart: () => void;
  readonly onEndRun: () => void;
}): JSX.Element {
  const { day } = props;
  const last = day >= RUN_DAYS - 1;
  const rows = scorecardRows(props.stats, day, props.run);
  const title = last ? "The week is over" : `End of ${weekdayName(day)}`;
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
          {last
            ? "Your week, day by day. Your EP and PP are banked."
            : `Your day so far. Saved: ${weekdayName(day + 1)} morning is your checkpoint, and your EP and PP are banked.`}
        </p>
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
          {last ? (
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
    <div class="scorecard__confirm" role="alertdialog" aria-label="Quit to the menu?">
      <span>
        You have {String(props.ep)} EP and {String(props.pp)} PP in this run. EP and PP are banked
        when a day ends, so quitting now drops what you earned since. Your last morning checkpoint
        stays.
      </span>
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
        The start of the run is always here. Each day end saves the next morning by itself.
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
              {weekdayName(s.day)} 9:00 AM (saved after {weekdayName(s.day - 1)})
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
