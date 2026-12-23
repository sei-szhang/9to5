import { describe, expect, it } from "vitest";
import { launchWeek } from "../helpers/launch-week";
import { testScenario } from "../helpers/test-scenario";
import { autoPlay } from "../helpers/autoplay";

const ALL_DAYS = [true, true, true, true, true];

describe("auto play", () => {
  for (const avatar of ["juno", "milo", "amara", "kit"])
    it(`passes every day of Launch Week as ${avatar}`, () => {
      const r = autoPlay(launchWeek(avatar));
      expect(r.passed).toEqual(ALL_DAYS);
    });

  it("gets Launch Week's points", () => {
    const { g } = autoPlay(launchWeek());
    expect([g.run.ep - g.run.discoveryEp, g.run.pp]).toEqual([239, 483]);
  });

  it("leaves a task for the day whose objective needs its points", () => {
    const r = autoPlay(testScenario("test-objectives", "nia"));
    expect([...r.plan.hold]).toEqual([["sudoku-random", 2]]);
    expect(r.passed).toEqual(ALL_DAYS);
  });
});
