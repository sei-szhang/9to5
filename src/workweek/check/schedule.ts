import { dayCount, type MeetingCandidate, type Weekday, type WorldFiles } from "../types";
import { minutesOf, weekMinute } from "../time";
import { DAY_END, DAY_START, deadline, duplicates, gate, type Out, weekdays } from "./shared";

/** An NPC's meeting offer names a meeting candidate of that same day (SCR-290). */
export function checkMeetingOffer(
  f: WorldFiles,
  npc: string,
  day: Weekday,
  offer: { meetingCandidateId: string; reputation?: { min?: number; max?: number } },
  out: Out,
): void {
  const file = f.setup.files.setup;
  gate(file, npc, offer.reputation, out);
  const today = f.playerSchedule.days.find((d) => d.day === day);
  if (!today?.meetingCandidates.some((c) => c.id === offer.meetingCandidateId))
    out.push({
      file,
      id: npc,
      message: `No meeting "${offer.meetingCandidateId}" on ${day}.`,
    });
}

/** Problems of meetings and the schedule. */
export function checkSchedule(f: WorldFiles, out: Out): void {
  const file = f.setup.files.playerSchedule;
  const days = f.playerSchedule.days;
  weekdays(file, "days", days, dayCount(f), out);
  const emails = new Set(f.scheduleBank.emails.map((e) => e.id));
  const tasks = new Set(f.taskBank.tasks.map((t) => t.id));
  const ids: string[] = [];
  for (const d of days) {
    for (const e of d.emails) {
      ids.push(e.id, ...(e.offers ?? []).map((o) => o.id));
      if (!emails.has(e.emailId))
        out.push({ file, id: e.id, message: `Unknown email "${e.emailId}".` });
      const at = minutesOf(e.at);
      if (!(at >= minutesOf(DAY_START) && at < minutesOf(DAY_END))) {
        out.push({ file, id: e.id, message: `Mail time ${e.at} is outside 09:00–16:59.` });
      }
      for (const o of e.offers ?? []) {
        if (!tasks.has(o.taskId))
          out.push({ file, id: o.id, message: `Unknown task "${o.taskId}".` });
        deadline(file, o.id, o.deadline, weekMinute(d.day, e.at), dayCount(f), out);
      }
      inviteCheck(file, e, d.meetingCandidates, out);
    }
    ids.push(...d.meetingCandidates.map((c) => c.id));
    const offered = f.setup.npcPlacements.flatMap((c) =>
      c.days.flatMap((x) =>
        x.day === d.day && x.meetingOffer ? [x.meetingOffer.meetingCandidateId] : [],
      ),
    );
    appearsCheck(file, d.meetingCandidates, d.emails, offered, out);
    checkCandidates(f, d.day, d.meetingCandidates, d.meetingsToSelect, out);
  }
  duplicates(file, ids, "occurrence", out);
  briefingCheck(f, out);
}

/** A meeting's briefing speaks only of the meeting's own steps (SCR-1941). */
function briefingCheck(f: WorldFiles, out: Out): void {
  const picture = f.scheduleBank.meetingImageId;
  if (picture !== undefined && !f.imageBank?.images.some((i) => i.id === picture))
    out.push({
      file: f.setup.files.scheduleBank,
      id: "meetingImageId",
      message: `Unknown image "${picture}".`,
    });
  for (const m of f.scheduleBank.meetings) {
    const steps = new Set([...m.taskIds, ...(m.promptIds ?? [])]);
    for (const id of Object.keys(m.briefing ?? {}))
      if (!steps.has(id))
        out.push({
          file: f.setup.files.scheduleBank,
          id: m.id,
          message: `Briefing for "${id}", which is not a step of this meeting.`,
        });
  }
}

/** `appearsAt` is in the workday, before the start, and only on a meeting nothing offers. */
function appearsCheck(
  file: string,
  cands: readonly MeetingCandidate[],
  emails: readonly { meetingCandidateId?: string }[],
  offered: readonly string[],
  out: Out,
): void {
  for (const c of cands) {
    if (c.appearsAt === undefined) continue;
    if (emails.some((e) => e.meetingCandidateId === c.id) || offered.includes(c.id))
      out.push({
        file,
        id: c.id,
        message: "A meeting that an email or an NPC offers cannot also have appearsAt.",
      });
    const at = minutesOf(c.appearsAt);
    if (!(at >= minutesOf(DAY_START) && at < minutesOf(c.start)))
      out.push({
        file,
        id: c.id,
        message: `appearsAt ${c.appearsAt} must be from 09:00 and before the meeting starts (${c.start}).`,
      });
  }
}

function inviteCheck(
  file: string,
  e: { id: string; at: string; meetingCandidateId?: string },
  cands: readonly MeetingCandidate[],
  out: Out,
): void {
  if (e.meetingCandidateId === undefined) return;
  const c = cands.find((x) => x.id === e.meetingCandidateId);
  if (!c) out.push({ file, id: e.id, message: `No same-day meeting "${e.meetingCandidateId}".` });
  else if (minutesOf(e.at) >= minutesOf(c.start)) {
    out.push({ file, id: e.id, message: "The invitation arrives after the meeting starts." });
  }
}

function checkCandidates(
  f: WorldFiles,
  day: Weekday,
  cands: readonly MeetingCandidate[],
  count: number,
  out: Out,
): void {
  const file = f.setup.files.playerSchedule;
  const meetings = new Set(f.scheduleBank.meetings.map((m) => m.id));
  const rooms = new Set(f.setup.roomBindings.map((r) => r.key));
  const latest = minutesOf(f.rules.meeting.latestEnd);
  for (const c of cands) {
    if (!meetings.has(c.meetingId))
      out.push({ file, id: c.id, message: `Unknown meeting "${c.meetingId}".` });
    if (!rooms.has(c.roomKey))
      out.push({ file, id: c.id, message: `Unknown room key "${c.roomKey}".` });
    const s = minutesOf(c.start);
    const e = minutesOf(c.end);
    if (!(s >= minutesOf(DAY_START) && e > s && e <= latest)) {
      out.push({
        file,
        id: c.id,
        message: `Meeting ${c.start}–${c.end} must start by 09:00 and end by ${f.rules.meeting.latestEnd}.`,
      });
    }
  }
  if (count > cands.length) {
    out.push({
      file,
      id: day,
      message: `${String(count)} meetings cannot be picked from ${String(cands.length)}.`,
    });
  }
}
