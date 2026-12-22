import type { Rng } from "../core";
import { minutesOf, weekMinute } from "./time";
import { WEEKDAYS, type MeetingCandidate, type ScenarioFiles, type TaskDefinition } from "./types";

/**
 * Meetings (round 3 item 27, issues #102 and #103; docs/workweek/gameplay-design.md "Meetings").
 * The week's meetings are resolved once at run start from the Schedule config's per-day candidates
 * and counts, with the run seed. Pure: no DOM, no clock of its own.
 */

/** Where a meeting is in its day: before, the 15-minute joining window, under way, over. */
export type MeetingStatus = "not-started" | "starting" | "started" | "done";

/** How the player learns of a meeting. */
export type MeetingNotice = "invitation" | "calendar";

/** A resolved meeting occurrence of the week. */
export interface Meeting {
  /** The occurrence id (the candidate's id in the Schedule config). */
  readonly id: string;
  /** 0-based weekday. */
  readonly day: number;
  /** The meeting template in the Schedule library. */
  readonly meetingId: string;
  readonly title: string;
  readonly start: string;
  readonly end: string;
  /** Week minutes of start and end (half-open interval). */
  readonly startAt: number;
  readonly endAt: number;
  readonly roomKey: string;
  readonly floorId: string;
  readonly spaceId: string;
  /** The door of the room the player teleports to and joins from. */
  readonly entranceConnectionId: string;
  /** The template's ordered meeting tasks. */
  readonly taskIds: readonly string[];
  /** Reputation questions asked after the tasks (dialogue bank prompt ids). */
  readonly promptIds: readonly string[];
  /** The authored opening dialogue. */
  readonly lines: readonly { readonly speaker: string; readonly text: string }[];
  /** Total rewards of the task chain: EP, and the PP range. */
  readonly reward: { readonly ep: number; readonly ppMin: number; readonly ppMax: number };
  /** "invitation": an Inbox invitation announces it; "calendar": it just shows up on the calendar. */
  readonly notice: MeetingNotice;
  /** The email occurrence id of its invitation, for `notice: "invitation"`. */
  readonly invitationId: string | undefined;
  /**
   * Week minute it appears on the calendar for `notice: "calendar"`: the candidate's `appearsAt`
   * on its day, or 0 (known from the start of the run).
   */
  readonly appearsAt: number;
}

/** Default length of the "starting" window (gameplay rules `meeting.joinCutoffMinutes`). */
export const DEFAULT_JOIN_MINUTES = 15;

/** A Fisher–Yates shuffled copy. */
function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * Picks `count` non-overlapping candidates (half-open intervals; back-to-back is fine): sorted by
 * id, seed-shuffled, then the first feasible combination in that order, backtracking when a greedy
 * choice would block the count (docs/workweek/content-formats.md, "Runtime"). Empty when no
 * combination exists (the scenario check rejects such a pool).
 */
export function selectCandidates(
  candidates: readonly MeetingCandidate[],
  count: number,
  rng: Rng,
): MeetingCandidate[] {
  const order = shuffled(
    [...candidates].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    rng,
  );
  const span = (c: MeetingCandidate): [number, number] => [minutesOf(c.start), minutesOf(c.end)];
  const overlaps = (a: MeetingCandidate, b: MeetingCandidate): boolean => {
    const [s1, e1] = span(a);
    const [s2, e2] = span(b);
    return s1 < e2 && s2 < e1;
  };
  const chosen: MeetingCandidate[] = [];
  const pick = (from: number): boolean => {
    if (chosen.length === count) return true;
    for (let i = from; i < order.length; i += 1) {
      const c = order[i];
      if (!c || chosen.some((x) => overlaps(x, c))) continue;
      chosen.push(c);
      if (pick(i + 1)) return true;
      chosen.pop();
    }
    return false;
  };
  if (count <= 0 || !pick(0)) return [];
  return chosen.sort((a, b) => minutesOf(a.start) - minutesOf(b.start));
}

/** Total EP and PP range of a task chain (unknown task ids count as nothing). */
export function chainReward(
  taskIds: readonly string[],
  tasks: ReadonlyMap<string, TaskDefinition>,
): Meeting["reward"] {
  let ep = 0;
  let ppMin = 0;
  let ppMax = 0;
  for (const id of taskIds) {
    const r = tasks.get(id)?.reward;
    if (!r) continue;
    ep += r.ep;
    ppMin += r.ppMin;
    ppMax += r.ppMax;
  }
  return { ep, ppMin, ppMax };
}

/**
 * The week's meetings, in time order. `rngFor(event)` gives the run's random stream for an event
 * name; each day draws from `meetings:<day>`, so nothing else in the run changes the draw.
 */
export function resolveMeetings(files: ScenarioFiles, rngFor: (event: string) => Rng): Meeting[] {
  const templates = new Map(files.scheduleBank.meetings.map((m) => [m.id, m]));
  const rooms = new Map(files.setup.roomBindings.map((r) => [r.key, r]));
  const tasks = new Map(files.taskBank.tasks.map((t) => [t.id, t]));
  const out: Meeting[] = [];
  for (const d of files.playerSchedule.days) {
    const day = WEEKDAYS.indexOf(d.day);
    if (day < 0) continue;
    const picked = selectCandidates(
      d.meetingCandidates,
      d.meetingsToSelect,
      rngFor(`meetings:${d.day}`),
    );
    for (const c of picked) {
      const t = templates.get(c.meetingId);
      const room = rooms.get(c.roomKey);
      if (!t || !room) continue;
      const invite = d.emails.find((e) => e.meetingCandidateId === c.id);
      out.push({
        id: c.id,
        day,
        meetingId: c.meetingId,
        title: t.title,
        start: c.start,
        end: c.end,
        startAt: weekMinute(day, c.start),
        endAt: weekMinute(day, c.end),
        roomKey: c.roomKey,
        floorId: room.floorId,
        spaceId: room.spaceId,
        entranceConnectionId: room.entranceConnectionId,
        taskIds: t.taskIds,
        promptIds: t.promptIds ?? [],
        lines: t.dialogue ?? [],
        reward: chainReward(t.taskIds, tasks),
        notice: invite ? "invitation" : "calendar",
        invitationId: invite?.id,
        appearsAt: invite
          ? weekMinute(day, invite.at)
          : c.appearsAt !== undefined
            ? weekMinute(day, c.appearsAt)
            : 0,
      });
    }
  }
  return out.sort((a, b) => a.startAt - b.startAt);
}

/**
 * The status at week minute `now`: not started before the start, starting for the first
 * `joinMinutes` (never past the end), started until the end, then done.
 */
export function meetingStatus(
  m: Pick<Meeting, "startAt" | "endAt">,
  now: number,
  joinMinutes: number = DEFAULT_JOIN_MINUTES,
): MeetingStatus {
  if (now < m.startAt) return "not-started";
  if (now >= m.endAt) return "done";
  return now < Math.min(m.startAt + joinMinutes, m.endAt) ? "starting" : "started";
}

/** Display text of a status. */
export const STATUS_TEXT: Readonly<Record<MeetingStatus, string>> = {
  "not-started": "Not started",
  starting: "Starting",
  started: "Started",
  done: "Done",
};

/**
 * Decides when to offer joining (SCR-210): once each time the player is in the room of a meeting
 * that is starting and not yet joined. Leaving the room arms it again, so walking back in through
 * the door asks again.
 */
export class MeetingRoomWatcher {
  private readonly asked = new Set<string>();

  update(
    entries: readonly {
      readonly meeting: Pick<Meeting, "id" | "floorId" | "spaceId">;
      readonly status: MeetingStatus;
      readonly state: { readonly attendance: string };
    }[],
    floorId: string,
    roomId: string | undefined,
  ): string | undefined {
    let ask: string | undefined;
    for (const e of entries) {
      const m = e.meeting;
      if (m.floorId !== floorId || m.spaceId !== roomId) this.asked.delete(m.id);
      else if (
        ask === undefined &&
        e.status === "starting" &&
        e.state.attendance === "none" &&
        !this.asked.has(m.id)
      ) {
        this.asked.add(m.id);
        ask = m.id;
      }
    }
    return ask;
  }
}

/** The notification when a known meeting opens for joining. */
export function startingNotice(title: string, room: string): string {
  return `${title} is starting in room ${room}. Go there, or press C to teleport to its door.`;
}
