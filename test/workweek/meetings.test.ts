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
  it("resolves the same week for the same seed, all ending by 16:30 with no overlaps", () => {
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
    expect(m?.notice).toBe("invitation");
    expect(m?.taskIds).toEqual(["meeting-purpose", "meeting-delivery"]);
    expect(m?.reward).toEqual({ ep: 8, ppMin: -5, ppMax: 20 });
    expect(run.meetingTasks("wed-planning").map((t) => t.id)).toEqual(m?.taskIds);
  });

  it("knows a meeting from its invitation, its appearsAt time, or the start of the run", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    // Thursday's review is on the calendar from the start; the rest are not known yet.
    expect(run.calendar().map((e) => e.meeting.id)).toEqual(["thu-review"]);
    const revealed: string[] = [];
    run.onMeetingRevealed((m) => revealed.push(m.id));
    run.advance(MON, 9 * 60 + 59);
    expect(revealed).toEqual([]);
    run.advance(MON, 10 * 60);
    expect(revealed).toEqual(["mon-stand-up"]);
    expect(run.calendar(MON).map((e) => e.meeting.id)).toEqual(["mon-stand-up"]);
    run.advance(WED, 9 * 60);
    expect(run.calendar().map((e) => e.meeting.id)).toEqual([
      "mon-stand-up",
      "wed-planning",
      "thu-review",
    ]);
    // An invitation is not a calendar surprise: no second reveal.
    expect(revealed).toEqual(["mon-stand-up"]);
  });

  it("reports status changes: not started, starting (15 min), started, done", () => {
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
    expect(seen).toEqual(["not-started", "starting", "started", "done"]);
  });

  it("teleports once, only while the meeting is starting", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    run.advance(MON, 9 * 60 + 30);
    expect(run.canTeleport("mon-stand-up")).toMatchObject({ ok: false, reason: "unknown" });
    run.advance(MON, 10 * 60 + 50);
    expect(run.canTeleport("mon-stand-up")).toMatchObject({ ok: false, reason: "not-starting" });
    run.advance(MON, 11 * 60 + 5);
    expect(run.teleport("mon-stand-up").ok).toBe(true);
    expect(run.teleport("mon-stand-up")).toMatchObject({ ok: false, reason: "used" });
    expect(run.calendar(MON)[0]?.state.teleported).toBe(true);
  });

  it("answers invitations; a declined meeting cannot be teleported to", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    expect(run.respondToInvitation("wed-planning", true)).toBe(false); // not delivered yet
    run.advance(WED, 9 * 60);
    expect(run.respondToInvitation("thu-review", true)).toBe(false); // no invitation
    expect(run.respondToInvitation("wed-planning", false)).toBe(true);
    run.advance(WED, 14 * 60);
    expect(run.canTeleport("wed-planning")).toMatchObject({ ok: false, reason: "declined" });
    run.advance(WED, 14 * 60 + 15);
    expect(run.respondToInvitation("wed-planning", true)).toBe(false); // too late
  });

  it("keeps answers and teleports in a morning checkpoint", () => {
    const run = new WorkWeekRun(files(), PLANNING_SEED);
    run.advance(THU, 10 * 60 + 1);
    run.teleport("thu-review");
    const snap = run.snapshot();
    const other = new WorkWeekRun(files(), PLANNING_SEED);
    other.restore(snap);
    expect(other.canTeleport("thu-review")).toMatchObject({ ok: false, reason: "used" });
    expect(other.calendar().length).toBe(run.calendar().length);
  });
});
