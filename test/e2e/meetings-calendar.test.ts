import { describe, expect, it, vi } from "vitest";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

const MON = 0;
const WED = 2;
/** Seed 1 picks Wednesday Sprint Planning over the check-in. */
const SEED = 1;

// Building the demo world is slow on a busy CI runner (issue #112): allow 30 s a test.
vi.setConfig({ testTimeout: 30_000 });

describe("Calendar and meetings (round 3 item 27, #102, #103)", () => {
  it("an unannounced meeting appears on the calendar and the teleport works once while starting", () => {
    const g = new Playtest(demoScenario(), { seed: SEED });
    // Known from the start of the run: Thursday's review only.
    expect(g.calendar().map((e) => e.meeting.id)).toEqual(["thu-review"]);
    expect(g.calendar(MON)).toEqual([]);

    g.skipTo(MON, 10 * 60);
    expect(g.notifications.map((n) => n.text)).toContain(
      "New on your calendar: Team stand-up, Monday 11:00 AM.",
    );
    const [entry] = g.calendar(MON);
    expect(entry?.meeting.title).toBe("Team stand-up");
    expect(entry?.status).toBe("not-started");
    expect(entry?.taskCount).toBe(1);
    expect(entry?.meeting.floorId).toBe("f2-floor");
    expect(g.teleportToMeeting("mon-stand-up")).toMatch(/only while the meeting is starting/);

    g.skipTo(MON, 11 * 60 + 5);
    expect(g.calendar(MON)[0]?.status).toBe("starting");
    expect(g.floorId()).toBe("f1-floor");
    expect(g.teleportToMeeting("mon-stand-up")).toBeUndefined();
    // Outside the upstairs conference room, by its door.
    expect(g.floorId()).toBe("f2-floor");
    expect(g.roomId()).not.toBe("f2-conference");
    const door = g.models.get("f2-floor").doors.find((d) => d.id === "f2-door-conference");
    expect(door).toBeDefined();
    expect(g.distanceTo(door?.position ?? [0, 0])).toBeLessThan(1.6);

    // The second teleport is refused, even while it is still starting.
    expect(g.teleportToMeeting("mon-stand-up")).toMatch(/already used/);
    g.skipTo(MON, 11 * 60 + 15);
    expect(g.calendar(MON)[0]?.status).toBe("started");
  });

  it("a meeting invitation arrives by mail and the calendar shows only the chosen meeting", () => {
    const g = new Playtest(demoScenario(), { seed: SEED });
    g.skipTo(WED, 9 * 60);
    expect(g.notifications.at(-1)?.text).toContain("Planning invitation");
    const invite = g.run.inbox.find((m) => m.meetingId !== undefined);
    expect(invite?.meetingId).toBe("wed-planning");
    expect(g.run.inbox.filter((m) => m.meetingId !== undefined)).toHaveLength(1);
    const wed = g.calendar(WED);
    expect(wed.map((e) => e.meeting.id)).toEqual(["wed-planning"]);
    expect(wed[0]?.meeting.notice).toBe("invitation");
    expect(wed[0]?.meeting.reward).toEqual({ ep: 8, ppMin: -5, ppMax: 20 });
    expect(g.run.respondToInvitation("wed-planning", true)).toBe(true);
    expect(g.calendar(WED)[0]?.state.rsvp).toBe("accepted");
  });
});

describe("Test: Meetings preset", () => {
  it("has an invitation meeting and an unannounced one soon after 9:00, near the start", async () => {
    const { readFileSync } = await import("node:fs");
    const { loadPackage } = await import("../../src/workweek");
    const dir = "content/preset/test-meetings/";
    const load = loadPackage(
      (n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown,
      "test-meetings.scnr",
      {
        asset: (p) => new Uint8Array(readFileSync(dir + p)),
        now: "2000-01-01T00:00:00.000Z",
        appVersion: "test",
      },
    );
    if (!load.scenario) throw new Error(JSON.stringify(load.problems));
    const g = new Playtest(load.scenario);
    g.skipTo(MON, 9 * 60 + 5);
    const ids = g.calendar(MON).map((e) => [e.meeting.id, e.meeting.notice]);
    expect(ids).toEqual([
      ["mon-sync", "invitation"],
      ["mon-huddle", "calendar"],
    ]);
    g.skipTo(MON, 9 * 60 + 12);
    expect(g.teleportToMeeting("mon-sync")).toBeUndefined();
    expect(g.floorId()).toBe("f1-floor");
  });
});
