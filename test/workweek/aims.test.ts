import { describe, expect, it } from "vitest";
import { accessNames, minutesOf, WorkWeekRun } from "../../src/workweek";
import { aimsOf } from "../../src/workweek/aims";
import { toppleAndCo } from "../helpers/topple-and-co";

describe("what the objectives ask for", () => {
  it("keeps a social goal in view beside a Reputation goal that may not come", () => {
    // Thursday of Topple & Co. asks for two of six, and PP and Reputation are the easiest two.
    const s = toppleAndCo();
    const run = new WorkWeekRun(s.files, 7, new Map(), undefined, accessNames(s.plan), s.scenario);
    run.advance(3, minutesOf("09:00"));
    const aims = aimsOf(run);
    expect(aims.reputation).toBe(true);
    expect(Object.keys(aims.social)).toHaveLength(1);
  });
});
