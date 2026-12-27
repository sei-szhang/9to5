import { describe, expect, it } from "vitest";
import { checkWorld, indexPlan } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { toppleAndCo } from "../helpers/topple-and-co";

const TUE = 1;

describe("A meeting's briefing (SCR-1941)", () => {
  it("has the sender's words for every step of every Topple & Co. meeting", () => {
    for (const m of toppleAndCo().files.scheduleBank.meetings)
      expect(Object.keys(m.briefing ?? {}).sort(), m.id).toEqual(
        [...m.taskIds, ...(m.promptIds ?? [])].sort(),
      );
  });

  it("is said at each step by whoever sent the invitation", () => {
    const g = new Playtest(toppleAndCo(), { seed: 1 });
    g.skipTo(TUE, 13 * 60);
    expect(g.run.respondToInvitation("tue-sample", true)).toBe(true);
    g.skipTo(TUE, 14 * 60);
    expect(g.run.joinMeeting("tue-sample")).toBe(true);
    const first = g.run.meetingView("tue-sample")?.briefing;
    expect(first?.from).toBe("Otto Lindqvist");
    expect(first?.npcId).toBe("otto-at-work");
    expect(first?.text).toContain("what I saw");
  });

  it("may only speak of the meeting's own steps", () => {
    const { files, plan } = toppleAndCo();
    const meetings = files.scheduleBank.meetings.map((m, i) =>
      i === 0 ? { ...m, briefing: { "no-such-step": "Hello." } } : m,
    );
    const broken = { ...files, scheduleBank: { ...files.scheduleBank, meetings } };
    expect(checkWorld(broken, indexPlan(plan)).map((p) => p.message)).toContain(
      'Briefing for "no-such-step", which is not a step of this meeting.',
    );
  });
});
