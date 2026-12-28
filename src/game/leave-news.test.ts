import { describe, expect, it } from "vitest";
import { leaveNews, type LeaveState, type LeaveTold } from "./leave-news";

const state = (s: Partial<LeaveState>): LeaveState => ({
  day: 0,
  now: 600,
  passed: true,
  ready: true,
  auto: false,
  waiting: [],
  ...s,
});

/** The texts said over a run of moments. */
function said(...moments: Partial<LeaveState>[]): (string | undefined)[] {
  let told: LeaveTold | undefined;
  return moments.map((m) => {
    const news = leaveNews(told, state(m), "till");
    told = news.told;
    return news.text;
  });
}

const DONE = "Primary objectives done. You can leave work early at the till.";

describe("leaveNews (SCR-2362)", () => {
  it("says it once a day, also after an objective is lost and met again", () => {
    const lost = { passed: false, ready: false, now: 610 };
    expect(said({}, lost, { now: 620 }, { day: 1, now: 2040 })).toEqual([
      DONE,
      undefined,
      undefined,
      DONE,
    ]);
  });

  it("names the main task still to do, then says when leaving is possible", () => {
    const waiting = { ready: false, waiting: ['Finish the task "Post"', "x"] };
    expect(said({ passed: false, ready: false }, waiting, waiting, { now: 700 })).toEqual([
      undefined,
      'Primary objectives done. To leave early: Finish the task "Post" (+1 more).',
      undefined,
      "You can leave work early at the till.",
    ]);
  });

  it("says it again when the morning is played again, and is brief for a day that ends itself", () => {
    expect(said({}, { now: 540 })).toEqual([DONE, DONE]);
    expect(said({ auto: true })).toEqual(["Objective met."]);
  });
});
