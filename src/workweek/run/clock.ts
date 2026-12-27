import { calendarWord } from "../starting-point";
import { dayName, deadlineMinute, formatClock, minutesOf, weekMinute } from "../time";
import { WEEKDAYS, type DayTime, type ScheduledEmail } from "../types";
import { DEFAULT_JOIN_MINUTES } from "../meetings";
import { RunPerks } from "./perks";
import { type InboxMessage } from "./types";
import { DAY_END } from "./shared";

/** "09:05" for 545. */
function clockText(minute: number): string {
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${two(Math.floor(minute / 60))}:${two(minute % 60)}`;
}

/** The passing of time: mail, meeting status and expiry. */
export abstract class RunClock extends RunPerks {
  /**
   * Moves time to `day` (0 = Monday) at `minute` of the day: delivers mail and expires offers and
   * tasks whose deadline passed, in time order. Returns the newly delivered messages.
   */
  advance(day: number, minute: number): InboxMessage[] {
    const target = weekMinute(day, minute);
    if (target < this.now) return [];
    // Help and the teleports are ready again at the start of every day.
    if (Math.floor(target / 1440) > Math.floor(this.now / 1440)) this.newDayPerks();
    this.now = target;
    const fresh = this.deliver(day, minute);
    this.expire();
    const unlocked = this.announce(this.access.advance(target));
    const meetingsChanged = this.syncMeetings(true);
    if (fresh.length > 0 || meetingsChanged || unlocked) this.changed();
    this.checkIn();
    return fresh;
  }

  private deliver(day: number, minute: number): InboxMessage[] {
    const fresh: InboxMessage[] = [];
    this.files.playerSchedule.days.forEach((d, i) => {
      if (i > day) return;
      for (const e of d.emails) {
        if (this.delivered.has(e.id) || (i === day && minutesOf(e.at) > minute)) continue;
        this.delivered.add(e.id);
        // An invitation to a meeting the seed did not pick is never sent (content-formats "Runtime").
        if (e.meetingCandidateId !== undefined && !this.meeting(e.meetingCandidateId)) continue;
        // Already answered through an NPC: the invitation has nothing left to offer.
        const rsvp = this.meetingStates.get(e.meetingCandidateId ?? "")?.rsvp;
        const answered = rsvp === "accepted";
        if (answered && (e.offers ?? []).length === 0) continue;
        const msg = this.message(e, i);
        if (answered) delete msg.meetingId;
        this.inbox.unshift(msg);
        fresh.push(msg);
      }
    });
    this.deliverAutomatic(day * 1440 + minute, fresh);
    return fresh;
  }

  /** Invitations to meetings that no email or NPC offers (SCR-290). */
  private deliverAutomatic(now: number, fresh: InboxMessage[]): void {
    for (const m of this.meetings) {
      const id = m.invitationId;
      if (!m.automatic || id === undefined || this.delivered.has(id) || m.invitationAt > now)
        continue;
      this.delivered.add(id);
      const day = dayName(WEEKDAYS[m.day] ?? "mon");
      const msg: InboxMessage = {
        id,
        day: m.day,
        at: clockText(m.invitationAt % 1440),
        sender: this.words.apps.calendar,
        subject: `Meeting invitation: ${m.title}`,
        body: `You are invited to ${m.title} on ${day}, ${formatClock(minutesOf(m.start))} to ${formatClock(minutesOf(m.end))}, in room ${this.roomLabel(m.floorId, m.spaceId) ?? m.spaceId}. Accept to put it on your ${calendarWord(this.words)}.`,
        offerIds: [],
        meetingId: m.id,
        read: false,
      };
      this.inbox.unshift(msg);
      fresh.push(msg);
    }
  }

  /** A task's deadline as this run has it: Grace Period moves it to the end of the day. */
  protected graced(d: DayTime): DayTime {
    if (!this.hasPerk("grace-period")) return d;
    const at = Math.max(minutesOf(d.at), DAY_END);
    return { day: d.day, at: clockText(at) };
  }

  /** Builds a delivered message and opens its offers. */
  private message(e: ScheduledEmail, day: number): InboxMessage {
    const text = this.files.scheduleBank.emails.find((t) => t.id === e.emailId);
    const offerIds: string[] = [];
    for (const o of e.offers ?? []) {
      const task = this.tasks.get(o.taskId);
      if (!task) continue;
      this.offers.set(o.id, {
        id: o.id,
        task,
        deadline: this.graced(o.deadline),
        source: "mail",
        origin: text?.sender ?? "",
        status: "open",
      });
      offerIds.push(o.id);
    }
    return {
      id: e.id,
      day,
      at: e.at,
      sender: text?.sender ?? "",
      subject: text?.subject ?? e.emailId,
      body: text?.body ?? "",
      offerIds,
      ...(e.meetingCandidateId !== undefined ? { meetingId: e.meetingCandidateId } : {}),
      read: false,
    };
  }

  // ---- Meetings (round 3 item 27, #102, #103; SCR-140) ------------------------------------

  /** Length of the "starting" window in minutes (gameplay rules `meeting.joinCutoffMinutes`). */
  get joinMinutes(): number {
    return this.files.rules.meeting.joinCutoffMinutes || DEFAULT_JOIN_MINUTES;
  }

  private expire(): void {
    let changed = false;
    for (const o of this.offers.values()) {
      if (o.status === "open" && deadlineMinute(o.deadline) <= this.now) {
        o.status = "expired";
        changed = true;
      }
    }
    for (const a of this.attempts.values()) {
      if (a.status === "active" && deadlineMinute(a.offer.deadline) <= this.now) {
        a.status = "expired";
        this.drop(a);
        changed = true;
      }
    }
    for (const a of this.objectGames.values()) {
      if (a.status === "active" && deadlineMinute(a.offer.deadline) <= this.now) {
        a.status = "expired";
        changed = true;
      }
    }
    if (changed) this.changed();
  }

  /** Number of unread Inbox messages. */
  unread(): number {
    return this.inbox.filter((m) => !m.read).length;
  }

  /** Marks a message read. */
  markRead(id: string): void {
    const m = this.inbox.find((x) => x.id === id);
    if (m && !m.read) {
      m.read = true;
      this.changed();
    }
  }
}
