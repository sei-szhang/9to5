import type { JSX } from "preact";
import { useState } from "preact/hooks";
import {
  formatClock,
  formatStamp,
  minutesOf,
  STATUS_TEXT,
  type CalendarEntry,
  type WorkWeekRun,
} from "../workweek";
import { useRun } from "./ww-hooks";
import { CloseButton } from "../ui";

/** The calendar's time span: 09:00 to 17:00. */
const DAY_FROM = 9 * 60;
const DAY_TO = 17 * 60;
const SPAN = DAY_TO - DAY_FROM;
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17];

/** Moves the player to a meeting's entrance; returns an error text, or undefined when it worked. */
export type TeleportFn = (meetingId: string) => string | undefined;

/** "45 min" or "1 h 30 min". */
export function durationText(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${String(m)} min`;
  return m === 0 ? `${String(h)} h` : `${String(h)} h ${String(m)} min`;
}

/** "Rewards: 8 EP, -5 to 20 PP". */
export function rewardText(e: CalendarEntry): string {
  const r = e.meeting.reward;
  return `${String(r.ep)} EP, ${String(r.ppMin)} to ${String(r.ppMax)} PP`;
}

/** The left edge (percent of the day) of a time of day in minutes, clamped to the calendar. */
function pct(minute: number): number {
  return ((Math.min(Math.max(minute, DAY_FROM), DAY_TO) - DAY_FROM) / SPAN) * 100;
}

/** The row each meeting is drawn in, so that overlapping meetings stay readable (SCR-291). */
function lanes(entries: readonly CalendarEntry[]): number[] {
  const ends: number[] = [];
  return entries.map((e) => {
    const free = ends.findIndex((end) => end <= e.meeting.startAt);
    const lane = free < 0 ? ends.length : free;
    ends[lane] = e.meeting.endAt;
    return lane;
  });
}

/** What the player picked: a meeting and a time of day on it. */
interface Pick {
  readonly id: string;
  readonly minute: number;
}

/** The meetings under the picked time, the clicked one first. */
export function meetingsAt(entries: readonly CalendarEntry[], pick: Pick): CalendarEntry[] {
  const own = entries.find((e) => e.meeting.id === pick.id);
  if (!own) return [];
  const rest = entries.filter(
    (e) =>
      e !== own &&
      e.meeting.day === own.meeting.day &&
      minutesOf(e.meeting.start) <= pick.minute &&
      pick.minute < minutesOf(e.meeting.end),
  );
  return [own, ...rest];
}

/** The time of day under the pointer on a meeting block; its start when used by keyboard. */
function clickedMinute(e: MouseEvent, start: number, end: number): number {
  const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
  if (e.detail === 0 || box.width <= 0) return start;
  const at = start + ((e.clientX - box.left) / box.width) * (end - start);
  return Math.min(Math.max(at, start), end - 1);
}

/** One day as a horizontal 9-to-5 strip: meeting blocks and, today, a line at the current time. */
function DayStrip(props: {
  readonly entries: readonly CalendarEntry[];
  readonly nowMinute: number | undefined;
  readonly selected: ReadonlySet<string>;
  readonly onSelect: (pick: Pick) => void;
}): JSX.Element {
  const rows = lanes(props.entries);
  const count = Math.max(1, ...rows.map((r) => r + 1));
  return (
    <div class="ww-cal__strip" style={{ "--ww-cal-lanes": count }}>
      {HOURS.map((h) => (
        <span key={h} class="ww-cal__hour" style={{ left: `${String(pct(h * 60))}%` }} />
      ))}
      {props.entries.map((e, i) => {
        const s = minutesOf(e.meeting.start);
        const end = minutesOf(e.meeting.end);
        return (
          <button
            key={e.meeting.id}
            type="button"
            class={`ww-cal__block is-${e.status}${props.selected.has(e.meeting.id) ? " is-selected" : ""}`}
            style={{
              left: `${String(pct(s))}%`,
              width: `${String(pct(end) - pct(s))}%`,
              top: `calc(${String(((rows[i] ?? 0) / count) * 100)}% + 2px)`,
              height: `calc(${String(100 / count)}% - 4px)`,
              bottom: "auto",
            }}
            title={`${e.meeting.title}, ${formatClock(s)}–${formatClock(end)}`}
            onClick={(event) => {
              props.onSelect({ id: e.meeting.id, minute: clickedMinute(event, s, end) });
            }}
          >
            {e.meeting.title}
          </button>
        );
      })}
      {props.nowMinute !== undefined && props.nowMinute >= DAY_FROM && props.nowMinute <= DAY_TO ? (
        <span
          class="ww-cal__now"
          style={{ left: `${String(pct(props.nowMinute))}%` }}
          aria-label={`Now, ${formatClock(props.nowMinute)}`}
        />
      ) : null}
    </div>
  );
}

/** The hour labels above the strips. */
function HourScale(): JSX.Element {
  return (
    <div class="ww-cal__scale" aria-hidden="true">
      {HOURS.map((h) => (
        <span key={h} style={{ left: `${String(pct(h * 60))}%` }}>
          {String(((h + 11) % 12) + 1)}
        </span>
      ))}
    </div>
  );
}

const ATTENDANCE_TEXT = {
  none: "Missed",
  joined: "In the meeting",
  attended: "Attended",
  abandoned: "Left early",
} as const;

/** Name, status, day and time, room, tasks, rewards and, once on the calendar, how it went. */
function MeetingFacts(props: { readonly entry: CalendarEntry }): JSX.Element {
  const { entry } = props;
  const m = entry.meeting;
  const s = minutesOf(m.start);
  const e = minutesOf(m.end);
  return (
    <>
      <div class="ww-offer__head">
        <strong>{m.title}</strong>
        <span class={`ww-cal__status is-${entry.status}`}>{STATUS_TEXT[entry.status]}</span>
      </div>
      <dl class="ww-offer__facts">
        <dt>When</dt>
        <dd>
          {DAY_NAMES[m.day]} {formatClock(s)}–{formatClock(e)} ({durationText(e - s)})
        </dd>
        <dt>Room</dt>
        <dd>{entry.room ?? m.spaceId}</dd>
        <dt>Tasks</dt>
        <dd>
          {entry.taskCount} meeting {entry.taskCount === 1 ? "task" : "tasks"}
        </dd>
        <dt>Rewards</dt>
        <dd>{rewardText(entry)}</dd>
        {entry.state.rsvp === "accepted" ? (
          <>
            <dt>Accepted</dt>
            <dd>
              {formatStamp(entry.state.acceptedAt ?? 0)}, from {entry.state.acceptedFrom}
            </dd>
          </>
        ) : null}
        {entry.state.rsvp === "accepted" &&
        (entry.state.attendance !== "none" || entry.status === "done") ? (
          <>
            <dt>Attendance</dt>
            <dd>{ATTENDANCE_TEXT[entry.state.attendance]}</dd>
          </>
        ) : null}
        {entry.result ? (
          <>
            <dt>Result</dt>
            <dd data-testid="meeting-result">
              {entry.result.ep} EP, {entry.result.pp} PP
            </dd>
          </>
        ) : null}
      </dl>
    </>
  );
}

/**
 * A meeting offered in the Inbox or by a coworker: its details with Accept and
 * Decline, or why it can no longer be accepted (SCR-290). Accepted ones move to the calendar.
 */
export function InviteCard(props: {
  readonly run: WorkWeekRun;
  readonly entry: CalendarEntry;
  readonly onRespond: (accept: boolean) => void;
}): JSX.Element {
  const { run, entry, onRespond } = props;
  const open = run.canAcceptMeeting(entry.meeting.id);
  return (
    <div class="ww-offer ww-cal__card" data-meeting={entry.meeting.id}>
      <MeetingFacts entry={entry} />
      {open ? (
        <div class="ww-cal__actions">
          <button
            type="button"
            class="computer__button ww-offer__accept"
            onClick={() => {
              onRespond(true);
            }}
          >
            Accept
          </button>
          <button
            type="button"
            class="computer__button"
            onClick={() => {
              onRespond(false);
            }}
          >
            Decline
          </button>
        </div>
      ) : (
        <p class="ww-offer__status">
          {entry.state.rsvp === "accepted"
            ? "On your calendar."
            : entry.state.rsvp === "declined"
              ? "Declined."
              : "This meeting can no longer be accepted."}
        </p>
      )}
    </div>
  );
}

/** Delete, asking once more in the same place. */
function DeleteButton(props: { readonly onDelete: () => void }): JSX.Element {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button
        type="button"
        class="computer__button ww-cal__delete"
        onClick={() => {
          setAsking(true);
        }}
      >
        Delete
      </button>
    );
  return (
    <>
      <span>Delete this meeting for good?</span>
      <button type="button" class="computer__button" onClick={props.onDelete}>
        Delete meeting
      </button>
      <button
        type="button"
        class="computer__button"
        onClick={() => {
          setAsking(false);
        }}
      >
        Keep
      </button>
    </>
  );
}

/**
 * A calendar meeting's details (see {@link MeetingFacts}), Delete and, while it is starting, the
 * one-time teleport to the room's door.
 */
export function MeetingCard(props: {
  readonly run: WorkWeekRun;
  readonly entry: CalendarEntry;
  readonly onTeleport?: TeleportFn | undefined;
}): JSX.Element {
  const { run, entry, onTeleport } = props;
  const m = entry.meeting;
  const [error, setError] = useState<string | undefined>(undefined);
  const teleport = run.canTeleport(m.id);
  return (
    <div class="ww-offer ww-cal__card" data-meeting={m.id}>
      <MeetingFacts entry={entry} />
      <div class="ww-cal__actions">
        {onTeleport && entry.status === "starting" ? (
          <button
            type="button"
            class="computer__button ww-cal__teleport"
            disabled={!teleport.ok}
            title={
              teleport.ok ? "Go straight to the room's door (once per meeting)" : teleport.message
            }
            onClick={() => {
              setError(onTeleport(m.id));
            }}
          >
            {entry.state.teleported ? "Teleport used" : "Teleport to the door"}
          </button>
        ) : null}
        <DeleteButton
          onDelete={() => {
            run.removeMeeting(m.id);
          }}
        />
      </div>
      {error ? <p class="ww-offer__status">{error}</p> : null}
    </div>
  );
}

/** The window's title bar: Day and Week switch, and Close. */
function CalendarBar(props: {
  readonly view: "day" | "week";
  readonly setView: (v: "day" | "week") => void;
  readonly onClose: () => void;
}): JSX.Element {
  const viewButton = (v: "day" | "week", label: string): JSX.Element => (
    <button
      type="button"
      class={`computer__button${props.view === v ? " is-on" : ""}`}
      aria-pressed={props.view === v}
      onClick={() => {
        props.setView(v);
      }}
    >
      {label}
    </button>
  );
  return (
    <div class="computer__bar">
      <span>Calendar</span>
      <span class="computer__bar-actions">
        {viewButton("day", "Day")}
        {viewButton("week", "Week")}
        <CloseButton onClose={props.onClose} />
      </span>
    </div>
  );
}

/** Monday to Friday tabs of the Day view. */
function DayTabs(props: {
  readonly day: number;
  readonly today: number;
  readonly setDay: (d: number) => void;
}): JSX.Element {
  return (
    <div class="ww-cal__days" role="tablist" aria-label="Day">
      {DAY_NAMES.map((n, i) => (
        <button
          key={n}
          type="button"
          role="tab"
          aria-selected={i === props.day}
          class={`ww-cal__day${i === props.day ? " is-on" : ""}${i === props.today ? " is-today" : ""}`}
          onClick={() => {
            props.setDay(i);
          }}
        >
          {n.slice(0, 3)}
        </button>
      ))}
    </div>
  );
}

/** The picked time (at first the focused or next meeting) and the meetings under it. */
function useSelection(
  shown: readonly CalendarEntry[],
  focused: CalendarEntry["meeting"] | undefined,
): [CalendarEntry[], (p: Pick) => void] {
  const [picked, setPicked] = useState<Pick | undefined>(
    focused ? { id: focused.id, minute: minutesOf(focused.start) } : undefined,
  );
  const first = shown.find((e) => e.status !== "done") ?? shown[0];
  const chosen = picked && shown.some((e) => e.meeting.id === picked.id) ? picked : undefined;
  const pick =
    chosen ?? (first && { id: first.meeting.id, minute: minutesOf(first.meeting.start) });
  return [pick ? meetingsAt(shown, pick) : [], setPicked];
}

/**
 * The Calendar (round 3 item 27, #103): a Day view (one 9-to-5 strip with a line at the current
 * time) and a Week view (Monday to Friday) of the accepted meetings, and the details of every
 * meeting under the picked time. Opens with C, from the Menu or from a notification's Details.
 */
export function CalendarPanel(props: {
  readonly run: WorkWeekRun;
  readonly onClose: () => void;
  readonly onTeleport?: TeleportFn | undefined;
  /** The meeting to show and select first. */
  readonly focus?: string | undefined;
}): JSX.Element {
  const { run } = props;
  useRun(run);
  // Like the task list, the calendar has no key trap of its own: C and Esc close it through the
  // Work Week layer's hotkey (WorkWeekLayer `useTasksHotkey`). With a trap that swallows every key,
  // the first key press right after closing was lost on CI's Chrome (G did not open Settings).
  const today = Math.min(4, Math.floor(run.now / 1440));
  const nowMinute = run.now % 1440;
  const all = run.calendar();
  const focused = all.find((e) => e.meeting.id === props.focus)?.meeting;
  const [view, setView] = useState<"day" | "week">("day");
  const [day, setDay] = useState(focused?.day ?? today);
  const shown = view === "day" ? all.filter((e) => e.meeting.day === day) : all;
  const [selected, setPicked] = useSelection(shown, focused);
  const selectedIds = new Set(selected.map((e) => e.meeting.id));
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label="Calendar">
      <div class="computer__screen computer__screen--task ww-panel ww-cal">
        <CalendarBar view={view} setView={setView} onClose={props.onClose} />
        <div class="ww-panel__body">
          {run.invitations().map((e) => (
            <p key={e.meeting.id} class="ww-cal__invite">
              <strong aria-hidden="true">! </strong>
              Invitation in your Inbox: {e.meeting.title} ({DAY_NAMES[e.meeting.day]}{" "}
              {e.meeting.start})
            </p>
          ))}
          {view === "day" ? <DayTabs day={day} today={today} setDay={setDay} /> : null}
          <div class="ww-cal__grid">
            <span />
            <HourScale />
            {(view === "day" ? [day] : [0, 1, 2, 3, 4]).map((d) => (
              <div key={d} class="ww-cal__row">
                <span class={`ww-cal__label${d === today ? " is-today" : ""}`}>
                  {DAY_NAMES[d]?.slice(0, 3)}
                </span>
                <DayStrip
                  entries={all.filter((e) => e.meeting.day === d)}
                  nowMinute={d === today ? nowMinute : undefined}
                  selected={selectedIds}
                  onSelect={setPicked}
                />
              </div>
            ))}
          </div>
          {shown.length === 0 ? (
            <p class="computer__note">
              {view === "day"
                ? "No meetings on your calendar for this day."
                : "No meetings on your calendar yet. Accept invitations in your Inbox or from coworkers."}
            </p>
          ) : null}
          {selected.map((e) => (
            <MeetingCard key={e.meeting.id} run={run} entry={e} onTeleport={props.onTeleport} />
          ))}
        </div>
      </div>
    </div>
  );
}
