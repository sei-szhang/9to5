import { SOCIAL_AXES, SOCIAL_AXIS_INFO, type WorkWeekRun } from "../workweek";

/** Days in the run: Monday to Friday (docs/spec/05-gameplay.md). */
export const RUN_DAYS = 5;

/** True for the run's last day (Friday unless the world is shorter): its day end ends the run. */
export const isLastDay = (day: number, days: number = RUN_DAYS): boolean => day >= days - 1;

/** What the session counts for one day (the run counts tasks, mail, EP and PP). */
interface DayTally {
  distanceM: number;
  floorChanges: number;
  aiMessages: number;
  /** Seconds the office clock ran, and how many of them the player stood still. */
  clockS: number;
  idleS: number;
  readonly people: string[];
  readonly rooms: string[];
  /** Reputation when the day ended (Work Week only). */
  reputation?: number;
}

const emptyDay = (): DayTally => ({
  distanceM: 0,
  floorChanges: 0,
  aiMessages: 0,
  clockS: 0,
  idleS: 0,
  people: [],
  rooms: [],
});

/** One conversation with an NPC: a dialog opened or a chat answered (round-3 item 30). */
export interface Interaction {
  readonly personId: string;
  readonly name: string;
  /** Where it happened, e.g. "Floor 2 · 2.14". */
  readonly place: string;
  /** Week minute in game time; undefined without a clock. */
  readonly minute: number | undefined;
}

/** A copy of {@link RunStats}, kept with a save (SCR-039). */
export interface StatsSnapshot {
  readonly day: number;
  readonly days: readonly DayTally[];
  /** Every interaction of the run, oldest first (absent in older saves). */
  readonly interactions?: readonly Interaction[];
}

/**
 * Per-day counters of one run for the end-of-day scorecard (human feedback 26): distance walked,
 * people talked to, rooms visited, floor changes and AI replies. Days past Friday count on Friday.
 */
export class RunStats {
  private days: DayTally[] = Array.from({ length: RUN_DAYS }, emptyDay);
  /** 0-based weekday being played. */
  day = 0;
  private interactions: Interaction[] = [];

  private get today(): DayTally {
    return this.days[Math.min(this.day, RUN_DAYS - 1)] ?? emptyDay();
  }

  /** Adds meters walked today. */
  walk(meters: number): void {
    if (meters > 0) this.today.distanceM += meters;
  }

  /** Adds time the office clock ran; `still` when the player did nothing but stand. */
  pass(seconds: number, still: boolean): void {
    this.today.clockS += seconds;
    if (still) this.today.idleS += seconds;
  }

  /** Counts an NPC talked to (each person once a day). */
  talkedTo(id: string): void {
    if (!this.today.people.includes(id)) this.today.people.push(id);
  }

  /** Logs a conversation with an NPC (every one counts, not once a day). */
  interacted(entry: Interaction): void {
    this.interactions.push(entry);
  }

  /** Every interaction of the run, newest first. */
  interactionLog(): readonly Interaction[] {
    return [...this.interactions].reverse();
  }

  /** Counts a room entered (each room once a day). */
  enteredRoom(key: string): void {
    if (!this.today.rooms.includes(key)) this.today.rooms.push(key);
  }

  /** Counts a trip by stairs or elevator. */
  changedFloor(): void {
    this.today.floorChanges += 1;
  }

  /** Counts AI Chat replies shown. */
  aiReplies(n: number): void {
    if (n > 0) this.today.aiMessages += n;
  }

  /** Notes the Reputation at the end of the day. */
  endDay(reputation: number | undefined): void {
    if (reputation === undefined) delete this.today.reputation;
    else this.today.reputation = reputation;
  }

  /** The counters of `day` (0-based). */
  of(day: number): Readonly<DayTally> {
    return this.days[day] ?? emptyDay();
  }

  snapshot(): StatsSnapshot {
    return structuredClone({ day: this.day, days: this.days, interactions: this.interactions });
  }

  restore(s: StatsSnapshot): void {
    const copy = structuredClone(s);
    this.day = copy.day;
    this.days = [...copy.days];
    this.interactions = [...(copy.interactions ?? [])];
  }
}

/** One scorecard row: a value per day (undefined = not played yet) and the total. */
export interface ScoreRow {
  readonly id: string;
  readonly label: string;
  readonly values: readonly (number | undefined)[];
  readonly total: number | undefined;
  /** EP and PP stand out (human feedback 26). */
  readonly highlight?: boolean;
  /** Shown with a unit, e.g. "m". */
  readonly unit?: string;
}

const sum = (xs: readonly (number | undefined)[]): number =>
  xs.reduce<number>((s, x) => s + (x ?? 0), 0);

/** The share of the clock's time spent standing still, each day and over the days played. */
function idleRow(
  stats: RunStats,
  days: readonly number[],
  played: (d: number) => boolean,
): ScoreRow {
  const share = (idle: number, all: number): number =>
    all > 0 ? Math.round((100 * idle) / all) : 0;
  const values = days.map((d) =>
    played(d) ? share(stats.of(d).idleS, stats.of(d).clockS) : undefined,
  );
  const seen = days.filter(played).map((d) => stats.of(d));
  const total = share(sum(seen.map((s) => s.idleS)), sum(seen.map((s) => s.clockS)));
  return { id: "idle", label: "Idle time", values, total, unit: "%" };
}

/**
 * The scorecard rows after `lastDay` (0-based, the day that just ended): one column per weekday
 * and a total. Days after `lastDay` are blank. Work Week rows appear only with a run.
 */
export function scorecardRows(
  stats: RunStats,
  lastDay: number,
  run: WorkWeekRun | undefined,
): ScoreRow[] {
  const days = Array.from({ length: run?.dayCount ?? RUN_DAYS }, (_, d) => d);
  const played = (d: number): boolean => d <= lastDay;
  const row = (
    id: string,
    label: string,
    value: (d: number) => number,
    extra: Partial<Pick<ScoreRow, "highlight" | "unit">> = {},
  ): ScoreRow => {
    const values = days.map((d) => (played(d) ? value(d) : undefined));
    return { id, label, values, total: sum(values), ...extra };
  };
  const rows: ScoreRow[] = [];
  if (run) {
    const earned = (d: number, key: "ep" | "pp"): number =>
      run.earnings.filter((e) => e.day === d).reduce((s, e) => s + e[key], 0);
    const attempts = [...run.attempts.values()];
    const dayOf = (weekMinute: number): number => Math.floor(weekMinute / 1440);
    rows.push(
      ...(run.earnsEp ? [row("ep", "EP earned", (d) => earned(d, "ep"), { highlight: true })] : []),
      row("pp", "PP earned", (d) => earned(d, "pp"), { highlight: true }),
      row(
        "completed",
        "Tasks completed",
        (d) =>
          attempts.filter((a) => a.completedAt !== undefined && dayOf(a.completedAt) === d).length,
      ),
      row(
        "accepted",
        "Tasks accepted",
        (d) => attempts.filter((a) => dayOf(a.acceptedAt) === d).length,
      ),
      row("mail", "Emails received", (d) => run.inbox.filter((m) => m.day === d).length),
      row("people", "People talked to", (d) => stats.of(d).people.length),
    );
  }
  rows.push(
    row("distance", "Distance walked", (d) => Math.round(stats.of(d).distanceM), { unit: "m" }),
    idleRow(stats, days, played),
    row("rooms", "Rooms visited", (d) => stats.of(d).rooms.length),
    row("floors", "Floor changes", (d) => stats.of(d).floorChanges),
    row("ai", "AI messages", (d) => stats.of(d).aiMessages),
  );
  if (run) {
    for (const axis of SOCIAL_AXES)
      rows.push(row(axis, SOCIAL_AXIS_INFO[axis].label, (d) => run.socialOnDay(d)[axis]));
    // Reputation is a level, not a count: the total column shows the latest value.
    const values = days.map((d) => (played(d) ? stats.of(d).reputation : undefined));
    const latest = [...values].reverse().find((v) => v !== undefined);
    rows.push({ id: "reputation", label: "Reputation (end of day)", values, total: latest });
  }
  return rows;
}

/**
 * The rows a passed week adds under the days: the Reputation bonus, the ending bonus and the final
 * EP and PP. Only the total column is filled (SCR-1781).
 */
export function bonusRows(
  days: number,
  t: {
    readonly reputation: number;
    readonly endingEp: number;
    readonly endingPp: number;
    readonly ep: number;
    readonly pp: number;
  },
  /** The run pays EP (SCR-1962). */
  paysEp = true,
): ScoreRow[] {
  const values = Array.from({ length: days }, () => undefined);
  const row = (id: string, label: string, total: number, highlight = false): ScoreRow => ({
    id,
    label,
    values,
    total,
    highlight,
  });
  const rows = [
    row("bonus-reputation", `Reputation bonus (${paysEp ? "EP and PP" : "PP"})`, t.reputation),
    row("bonus-ending-ep", "Ending bonus EP", t.endingEp),
    row("bonus-ending-pp", "Ending bonus PP", t.endingPp),
    row("final-ep", "Final EP", t.ep, true),
    row("final-pp", "Final PP", t.pp, true),
  ];
  return paysEp ? rows : rows.filter((r) => !r.id.endsWith("-ep"));
}
