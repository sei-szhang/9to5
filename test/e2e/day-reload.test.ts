import { describe, expect, it } from "vitest";
import { daySave } from "../../src/game/day-end";
import { mailNeedsAction } from "../../src/game/WorkWeekUi";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

const TUE = 1;
const WED = 2;

describe("Reloading a day and inbox actions (SCR-780, SCR-781)", () => {
  it("puts the events back to the morning, so new mail is announced once", () => {
    const g = new Playtest(demoScenario(), { seed: 1 });
    g.skipTo(0, 9 * 60);
    g.endDay();
    // The same save the Play screen keeps, whether or not this day's objectives were met.
    const logs = { events: [...g.events.entries], chat: [], ai: [] };
    const save = daySave(0, g.run, g.stats, g.discovery.toJSON(), logs);
    g.nextDay();
    g.skipTo(TUE, 11 * 60);
    const listed = (): string[] => g.events.entries.map((e) => `${e.kind}:${e.text}`);
    const first = listed();
    expect(first.some((t) => t.startsWith("mail:New mail"))).toBe(true);
    for (let i = 0; i < 2; i += 1) {
      g.resume(save);
      g.skipTo(TUE, 11 * 60);
    }
    expect(listed()).toEqual(first);
  });

  it("marks mail that has something to do, and a declined invitation is final", () => {
    const g = new Playtest(demoScenario(), { seed: 1 });
    g.skipTo(WED, 9 * 60);
    const invite = g.run.inbox.find((m) => m.meetingId === "wed-planning");
    if (!invite) throw new Error("No invitation.");
    expect(mailNeedsAction(g.run, invite)).toBe(true);
    expect(g.run.respondToInvitation("wed-planning", false)).toBe(true);
    expect(g.run.canAcceptMeeting("wed-planning")).toBe(false);
    expect(g.run.respondToInvitation("wed-planning", true)).toBe(false);
    expect(mailNeedsAction(g.run, invite)).toBe(invite.offerIds.some((id) => g.run.canAccept(id)));
  });
});
