import { describe, expect, it } from "vitest";
import { accessNames, minutesOf, WorkWeekRun } from "../../src/workweek";
import { aimsOf } from "../../src/workweek/aims";
import { launchWeek } from "../helpers/launch-week";

describe("what the objectives ask for", () => {
  it("keeps a social goal in view beside a Reputation goal that may not come", () => {
    // Thursday of Launch Week asks for two of six, and PP and Reputation are the easiest two.
    const s = launchWeek();
    const run = new WorkWeekRun(s.files, 7, new Map(), undefined, accessNames(s.plan), s.variant);
    run.advance(3, minutesOf("09:00"));
    const aims = aimsOf(run);
    expect(aims.reputation).toBe(true);
    expect(Object.keys(aims.social)).toHaveLength(1);
  });
});
