import type { JSX } from "preact";
import { useState } from "preact/hooks";
import {
  formatClock,
  minutesOf,
  STATUS_TEXT,
  type CalendarEntry,
  type WorkWeekRun,
} from "../workweek";
import { useRun } from "./ww-hooks";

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

/** One day as a horizontal 9-to-5 strip: meeting blocks and, today, a line at the current time. */
function DayStrip(props: {
  readonly entries: readonly CalendarEntry[];
  readonly nowMinute: number | undefined;
  readonly selected: string | undefined;
  readonly onSelect: (id: string) => void;
}): JSX.Element {
  return (
    <div class="ww-cal__strip">
      {HOURS.map((h) => (
        <span key={h} class="ww-cal__hour" style={{ left: `${String(pct(h * 60))}%` }} />
      ))}
      {props.entries.map((e) => {
        const s = minutesOf(e.meeting.start);
        const end = minutesOf(e.meeting.end);
        return (
          <button
            key={e.meeting.id}
            type="button"
            class={`ww-cal__block is-${e.status}${props.selected === e.meeting.id ? " is-selected" : ""}`}
            style={{ left: `${String(pct(s))}%`, width: `${String(pct(end) - pct(s))}%` }}
            title={`${e.meeting.title}, ${formatClock(s)}–${formatClock(end)}`}
            onClick={() => {
              props.onSelect(e.meeting.id);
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

const RSVP_TEXT = { none: "Not answered", accepted: "Accepted", declined: "Declined" } as const;

const ATTENDANCE_TEXT = {
  none: "Missed",
  joined: "In the meeting",
  attended: "Attended",
  abandoned: "Left early",
} as const;

/** Name, status, day and time, room, meeting tasks, rewards and the invitation answer. */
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
        {entry.state.attendance !== "none" || entry.status === "done" ? (
          <>
            <dt>Attendance</dt>
            <dd>{ATTENDANCE_TEXT[entry.state.attendance]}</dd>
          </>
        ) : null}
        {m.invitationId !== undefined ? (
          <>
            <dt>Invite</dt>
            <dd>{RSVP_TEXT[entry.state.rsvp]}</dd>
          </>
        ) : null}
      </dl>
    </>
  );
}

/** Accept and Decline while an invitation can still be answered. */
function InviteButtons(props: {
  readonly run: WorkWeekRun;
  readonly entry: CalendarEntry;
}): JSX.Element | null {
  const { run, entry } = props;
  const m = entry.meeting;
  const open =
    m.invitationId !== undefined &&
    entry.state.attendance === "none" &&
    (entry.status === "not-started" || entry.status === "starting");
  if (!open) return null;
  return (
    <>
      {entry.state.rsvp !== "accepted" ? (
        <button
          type="button"
          class="computer__button ww-offer__accept"
          onClick={() => {
            run.respondToInvitation(m.id, true);
          }}
        >
          Accept
        </button>
      ) : null}
      {entry.state.rsvp !== "declined" ? (
        <button
          type="button"
          class="computer__button"
          onClick={() => {
            run.respondToInvitation(m.id, false);
          }}
        >
          Decline
        </button>
      ) : null}
    </>
  );
}

/**
 * A meeting's details (see {@link MeetingFacts}), Accept/Decline for an invitation and, while it is
 * starting, the one-time teleport to the room's door.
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
        <InviteButtons run={run} entry={entry} />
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
        <button type="button" class="computer__button" onClick={props.onClose}>
          Close
        </button>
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

/**
 * The Calendar (round 3 item 27, #103): a Day view (one 9-to-5 strip with a line at the current
 * time) and a Week view (Monday to Friday) of the meetings known so far, and the selected
 * meeting's details. Opens with C or from the Menu, anywhere.
 */
export function CalendarPanel(props: {
  readonly run: WorkWeekRun;
  readonly onClose: () => void;
  readonly onTeleport?: TeleportFn | undefined;
}): JSX.Element {
  const { run } = props;
  useRun(run);
  // Like the task list, the calendar has no key trap of its own: C and Esc close it through the
  // Work Week layer's hotkey (WorkWeekLayer `useTasksHotkey`). With a trap that swallows every key,
  // the first key press right after closing was lost on CI's Chrome (G did not open Settings).
  const today = Math.min(4, Math.floor(run.now / 1440));
  const nowMinute = run.now % 1440;
  const [view, setView] = useState<"day" | "week">("day");
  const [day, setDay] = useState(today);
  const all = run.calendar();
  const shown = view === "day" ? all.filter((e) => e.meeting.day === day) : all;
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const selected =
    shown.find((e) => e.meeting.id === picked) ??
    shown.find((e) => e.status !== "done") ??
    shown[0];
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label="Calendar">
      <div class="computer__screen computer__screen--task ww-panel ww-cal">
        <CalendarBar view={view} setView={setView} onClose={props.onClose} />
        <div class="ww-panel__body">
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
                  selected={selected?.meeting.id}
                  onSelect={setPicked}
                />
              </div>
            ))}
          </div>
          {shown.length === 0 ? (
            <p class="computer__note">
              {view === "day"
                ? "No meetings on your calendar for this day yet."
                : "No meetings on your calendar yet. Invitations and new meetings can still arrive."}
            </p>
          ) : null}
          {selected ? (
            <MeetingCard run={run} entry={selected} onTeleport={props.onTeleport} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
