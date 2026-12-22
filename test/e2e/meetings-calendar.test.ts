import { describe, expect, it, vi } from "vitest";
import { meetingsAt } from "../../src/game/Calendar";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

const MON = 0;
const WED = 2;
/** Seed 1 picks Wednesday Sprint Planning over the check-in. */
const SEED = 1;

// Building the demo world is slow on a busy CI runner (issue #112): allow 30 s a test.
vi.setConfig({ testTimeout: 30_000 });

describe("Calendar and meetings (SCR-290, SCR-291)", () => {
  it("shows a coworker's meeting only once accepted, and teleports once while starting", () => {
    const g = new Playtest(demoScenario(), { seed: SEED });
    expect(g.calendar()).toEqual([]);
    expect(g.run.badge("mira-at-office")).toBe("task");

    g.skipTo(MON, 10 * 60);
    expect(g.run.respondToMeetingOffer("mira-at-office", true)).toBe(true);
    const [entry] = g.calendar(MON);
    expect(entry?.meeting.title).toBe("Team stand-up");
    expect(entry?.status).toBe("not-started");
    expect(entry?.taskCount).toBe(1);
    expect(entry?.meeting.floorId).toBe("f2-floor");
    expect(g.teleportToMeeting("mon-stand-up")).toMatch(/only while the meeting is starting/);

    g.skipTo(MON, 11 * 60 + 5);
    expect(g.calendar(MON)[0]?.status).toBe("starting");
    expect(g.notifications.map((n) => n.text).join(" ")).toContain("Team stand-up is starting");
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

  it("an unaccepted meeting is neither announced nor on the calendar", () => {
    const g = new Playtest(demoScenario(), { seed: SEED });
    g.skipTo(MON, 11 * 60 + 5);
    expect(g.calendar()).toEqual([]);
    expect(g.notifications.map((n) => n.text).join(" ")).not.toContain("is starting");
    expect(g.teleportToMeeting("mon-stand-up")).toMatch(/not on your calendar/);
  });

  it("a meeting invitation arrives by mail and moves to the calendar when accepted", () => {
    const g = new Playtest(demoScenario(), { seed: SEED });
    g.skipTo(WED, 9 * 60);
    expect(g.notifications.at(-1)?.text).toContain("Planning invitation");
    const invite = g.run.inbox.filter((m) => m.meetingId !== undefined);
    expect(invite.map((m) => m.meetingId)).toContain("wed-planning");
    expect(g.calendar()).toEqual([]);
    expect(g.run.respondToInvitation("wed-planning", true)).toBe(true);
    const wed = g.calendar(WED);
    expect(wed.map((e) => e.meeting.id)).toEqual(["wed-planning"]);
    expect(wed[0]?.meeting.reward).toEqual({ ep: 8, ppMin: -5, ppMax: 20 });
    expect(g.run.inbox.some((m) => m.meetingId === "wed-planning")).toBe(false);
  });
});

describe("Test: Meetings preset", () => {
  it("has two overlapping meetings, one from mail and one from Devon, and shows the result", async () => {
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
    expect(g.calendar(MON)).toEqual([]);
    expect(g.run.respondToInvitation("mon-sync", true)).toBe(true);
    expect(g.run.respondToMeetingOffer("devon-at-office", true)).toBe(true);
    const day = g.calendar(MON);
    expect(day.map((e) => e.meeting.id)).toEqual(["mon-sync", "mon-huddle"]);
    // 9:25 is under both.
    expect(
      meetingsAt(day, { id: "mon-huddle", minute: 9 * 60 + 25 }).map((e) => e.meeting.id),
    ).toEqual(["mon-huddle", "mon-sync"]);
    expect(meetingsAt(day, { id: "mon-sync", minute: 9 * 60 + 12 })).toHaveLength(1);

    g.skipTo(MON, 9 * 60 + 12);
    expect(g.teleportToMeeting("mon-sync")).toBeUndefined();
    expect(g.floorId()).toBe("f1-floor");
    const sync = g.run.meeting("mon-sync");
    expect(g.walkToRoom(sync?.floorId ?? "", sync?.spaceId ?? "")).toBe(true);
    expect(g.joinMeeting()).toBe(true);
    expect(g.calendar(MON)[0]?.result).toBeUndefined();
    do g.finishMeetingStep("mon-sync");
    while (g.run.nextMeetingStep("mon-sync"));
    g.leaveMeeting("mon-sync");
    expect(g.calendar(MON)[0]?.result).toEqual({ ep: g.run.ep, pp: g.run.pp });
    // The overlapping huddle is still starting at 9:30.
    expect(g.run.statusOf("mon-huddle")).toBe("starting");
  });
});
