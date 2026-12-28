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

  it("is said after the opening lines by whoever sent the invitation (SCR-2460)", () => {
    const g = new Playtest(toppleAndCo(), { seed: 1 });
    g.skipTo(TUE, 13 * 60);
    expect(g.run.respondToInvitation("tue-sample", true)).toBe(true);
    g.skipTo(TUE, 14 * 60);
    expect(g.run.joinMeeting("tue-sample")).toBe(true);
    const said: { speaker: string; npcId: string | undefined; text: string }[] = [];
    for (;;) {
      const talk = g.run.meetingView("tue-sample")?.talk;
      if (!talk) break;
      expect(talk.index).toBe(said.length);
      said.push(talk);
      expect(g.run.hearMeetingLine("tue-sample")).toBe(true);
    }
    const opening = g.run.meeting("tue-sample")?.lines ?? [];
    expect(said).toHaveLength(opening.length + 1);
    expect(said.every((l) => l.npcId !== undefined)).toBe(true);
    expect(said.at(-1)?.speaker).toBe("Otto Lindqvist");
    expect(said.at(-1)?.npcId).toBe("otto-at-work");
    expect(said.at(-1)?.text).toContain("what I saw");
    expect(g.run.hearMeetingLine("tue-sample")).toBe(false);
    g.finishMeetingStep("tue-sample");
    expect(g.run.nextMeetingStep("tue-sample")).toBe(true);
    // The next step has only the sender's words: the opening is not said again.
    const next = g.run.meetingView("tue-sample")?.talk;
    expect([next?.index, next?.total]).toEqual([0, 1]);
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
