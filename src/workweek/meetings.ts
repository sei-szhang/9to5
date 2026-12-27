import type { Rng } from "../core";
import { minutesOf, weekMinute } from "./time";
import { WEEKDAYS, type MeetingCandidate, type WorldFiles, type TaskDefinition } from "./types";

/**
 * Meetings (round 3 item 27, issues #102 and #103; docs/spec/05-gameplay.md "Meetings").
 * The week's meetings are resolved once at run start from the Schedule element's per-day candidates
 * and counts, with the run seed. Pure: no DOM, no clock of its own.
 */

/** Where a meeting is in its day: before, the 15-minute joining window, under way, over. */
export type MeetingStatus = "not-started" | "starting" | "started" | "done";

/** A resolved meeting occurrence of the week. */
export interface Meeting {
  /** The occurrence id (the candidate's id in the Schedule element). */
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
  /** What the sender says at a step, by task or prompt id (SCR-1941). */
  readonly briefing: Readonly<Record<string, string>>;
  /** The authored opening dialogue. */
  readonly lines: readonly { readonly speaker: string; readonly text: string }[];
  /** Total rewards of the task chain: EP, and the PP range. */
  readonly reward: { readonly ep: number; readonly ppMin: number; readonly ppMax: number };
  /**
   * The Inbox invitation's occurrence id: the email's, `auto:<meeting id>` for a meeting nothing
   * offers (SCR-290), or undefined when only an NPC offers it.
   */
  readonly invitationId: string | undefined;
  /** Week minute the invitation arrives (0 when there is none). */
  readonly invitationAt: number;
  /** The invitation is one the game writes, because no email or NPC offers the meeting. */
  readonly automatic: boolean;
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
 * Picks `count` candidates: sorted by id, then seed-shuffled. Meetings may overlap (SCR-291).
 * Returned in start order.
 */
export function selectCandidates(
  candidates: readonly MeetingCandidate[],
  count: number,
  rng: Rng,
): MeetingCandidate[] {
  if (count <= 0 || count > candidates.length) return [];
  const order = shuffled(
    [...candidates].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    rng,
  );
  return order.slice(0, count).sort((a, b) => minutesOf(a.start) - minutesOf(b.start));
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

/** How meeting `c` of day `d` is offered: by email, by an NPC or by the game (SCR-290). */
function invitation(
  files: WorldFiles,
  d: WorldFiles["playerSchedule"]["days"][number],
  c: MeetingCandidate,
  day: number,
): Pick<Meeting, "invitationId" | "invitationAt" | "automatic"> {
  const email = d.emails.find((e) => e.meetingCandidateId === c.id);
  const offered = files.setup.npcPlacements.some((p) =>
    p.days.some((x) => x.day === d.day && x.meetingOffer?.meetingCandidateId === c.id),
  );
  const automatic = !email && !offered;
  const at = email?.at ?? (automatic ? (c.appearsAt ?? "09:00") : undefined);
  return {
    invitationId: email?.id ?? (automatic ? `auto:${c.id}` : undefined),
    invitationAt: at === undefined ? 0 : weekMinute(day, at),
    automatic,
  };
}

/**
 * The week's meetings, in time order. `rngFor(event)` gives the run's random stream for an event
 * name; each day draws from `meetings:<day>`, so nothing else in the run changes the draw.
 */
export function resolveMeetings(files: WorldFiles, rngFor: (event: string) => Rng): Meeting[] {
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
        briefing: t.briefing ?? {},
        reward: chainReward(t.taskIds, tasks),
        ...invitation(files, d, c, day),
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
 * the door asks again; with overlapping meetings in one room it offers the one asked about least.
 */
export class MeetingRoomWatcher {
  private readonly asked = new Set<string>();
  private readonly times = new Map<string, number>();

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
        e.status === "starting" &&
        e.state.attendance === "none" &&
        !this.asked.has(m.id) &&
        (ask === undefined || (this.times.get(m.id) ?? 0) < (this.times.get(ask) ?? 0))
      )
        ask = m.id;
    }
    if (ask !== undefined) {
      this.asked.add(ask);
      this.times.set(ask, (this.times.get(ask) ?? 0) + 1);
    }
    return ask;
  }
}

/** The notification when a known meeting opens for joining. */
export function startingNotice(title: string, room: string): string {
  return `${title} is starting in room ${room}. Go there, or press C to teleport to its door.`;
}
