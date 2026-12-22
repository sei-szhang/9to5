import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, WorkWeekRun, type ScenarioFiles } from "../../src/workweek";

const DIR = "content/preset/full-scenario-test/";
let cached: ScenarioFiles | undefined;
function files(): ScenarioFiles {
  if (cached) return cached;
  const r = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "full-scenario-test.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!r.scenario) throw new Error("fixture");
  cached = r.scenario.files;
  return cached;
}
const MON = 0;
const WED = 2;
const THU = 3;
/** Seed 1 picks Wednesday Sprint Planning; seed 7 picks the check-in. */
const PLANNING_SEED = 1;
const CHECK_IN_SEED = 7;

describe("Meetings in the run (#102, #103, SCR-140)", () => {
  it("resolves the same week for the same seed, all ending by 16:30", () => {
    const a = new WorkWeekRun(files(), PLANNING_SEED).meetings;
    const b = new WorkWeekRun(files(), PLANNING_SEED).meetings;
    expect(a).toEqual(b);
    expect(a.map((m) => m.id)).toEqual(["mon-stand-up", "wed-planning", "thu-review"]);
    for (const m of a) expect(m.endAt % 1440).toBeLessThanOrEqual(16 * 60 + 30);
    expect(new WorkWeekRun(files(), CHECK_IN_SEED).meetings.map((m) => m.id)).toContain(
      "wed-check-in",
    );
  });

  it("a known seed picks Wednesday Sprint Planning and only its invitation arrives", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    run.advance(WED, 9 * 60);
    const invites = run.inbox.filter((m) => m.meetingId !== undefined);
    expect(invites.map((m) => m.meetingId)).toEqual(["wed-planning"]);
    const m = run.meeting("wed-planning");
    expect(m?.title).toBe("Sprint Planning");
    expect(m?.invitationId).toBe("wed-invite-a");
    expect(m?.taskIds).toEqual(["meeting-purpose", "meeting-delivery"]);
    expect(m?.reward).toEqual({ ep: 8, ppMin: -5, ppMax: 20 });
    expect(run.meetingTasks("wed-planning").map((t) => t.id)).toEqual(m?.taskIds);
  });

  it("puts nothing on the calendar until it is accepted (SCR-290)", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    run.advance(WED, 9 * 60);
    expect(run.calendar()).toEqual([]);
    expect(run.invitations().map((e) => e.meeting.id)).toContain("wed-planning");
    expect(run.respondToInvitation("wed-planning", true)).toBe(true);
    expect(run.calendar().map((e) => e.meeting.id)).toEqual(["wed-planning"]);
    expect(run.calendar()[0]?.state).toMatchObject({
      rsvp: "accepted",
      acceptedAt: WED * 1440 + 9 * 60,
    });
    expect(run.calendar()[0]?.state.acceptedFrom).toBeTruthy();
    // The invitation leaves the Inbox and cannot be answered again.
    expect(run.inbox.some((m) => m.meetingId === "wed-planning")).toBe(false);
    expect(run.respondToInvitation("wed-planning", false)).toBe(false);
  });

  it("invites by mail to a meeting that no email or coworker offers", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    expect(run.meeting("thu-review")?.automatic).toBe(true);
    const fresh = run.advance(THU, 9 * 60 + 30);
    expect(fresh.map((m) => m.subject)).toContain("Meeting invitation: Weekly review");
    expect(run.respondToInvitation("thu-review", true)).toBe(true);
    expect(run.calendar(THU)[0]?.state.acceptedFrom).toBe("Calendar");
  });

  it("takes an invitation from the coworker who offers it", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    run.advance(MON, 9 * 60);
    expect(run.invitations()).toEqual([]);
    expect(run.view("mira-at-office")?.meetingOffer?.meeting.id).toBe("mon-stand-up");
    expect(run.respondToMeetingOffer("mira-at-office", true)).toBe(true);
    expect(run.calendar(MON)[0]?.state.acceptedFrom).toBe("Mira Chen");
    expect(run.view("mira-at-office")?.meetingOffer).toBeUndefined();
  });

  it("reports status changes: starting (15 min), started, done", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    const seen: string[] = [];
    run.onMeetingStatus((c) => {
      if (c.meeting.id === "mon-stand-up") seen.push(c.status);
    });
    run.advance(MON, 10 * 60);
    run.advance(MON, 11 * 60);
    expect(run.statusOf("mon-stand-up")).toBe("starting");
    run.advance(MON, 11 * 60 + 14);
    run.advance(MON, 11 * 60 + 15);
    run.advance(MON, 11 * 60 + 30);
    expect(seen).toEqual(["starting", "started", "done"]);
  });

  it("teleports once, only while an accepted meeting is starting", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    run.advance(MON, 10 * 60 + 50);
    expect(run.canTeleport("mon-stand-up")).toMatchObject({ ok: false, reason: "unknown" });
    run.respondToMeetingOffer("mira-at-office", true);
    expect(run.canTeleport("mon-stand-up")).toMatchObject({ ok: false, reason: "not-starting" });
    run.advance(MON, 11 * 60 + 5);
    expect(run.teleport("mon-stand-up").ok).toBe(true);
    expect(run.teleport("mon-stand-up")).toMatchObject({ ok: false, reason: "used" });
    expect(run.calendar(MON)[0]?.state.teleported).toBe(true);
  });

  it("accepts while starting but not after, and a deleted meeting stays gone", () => {
    const late = new WorkWeekRun(files(), PLANNING_SEED);
    late.advance(WED, 14 * 60 + 15);
    expect(late.respondToInvitation("wed-planning", true)).toBe(false);
    expect(late.invitations().map((e) => e.meeting.id)).not.toContain("wed-planning");

    const run = new WorkWeekRun(files(), PLANNING_SEED);
    run.advance(WED, 14 * 60 + 14);
    expect(run.respondToInvitation("wed-planning", false)).toBe(true);
    expect(run.respondToInvitation("wed-planning", true)).toBe(true);
    expect(run.removeMeeting("wed-planning")).toBe(true);
    expect(run.calendar()).toEqual([]);
    expect(run.canAcceptMeeting("wed-planning")).toBe(false);
    expect(run.canJoin("wed-planning")).toBe(false);
  });

  it("keeps answers and teleports in a morning checkpoint", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    run.advance(THU, 10 * 60 + 1);
    run.respondToInvitation("thu-review", true);
    run.teleport("thu-review");
    const snap = run.snapshot();
    const other = new WorkWeekRun(files(), PLANNING_SEED);
    other.restore(snap);
    expect(other.canTeleport("thu-review")).toMatchObject({ ok: false, reason: "used" });
    expect(other.calendar().length).toBe(run.calendar().length);
  });
});
