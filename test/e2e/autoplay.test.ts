import { describe, expect, it } from "vitest";
import { LaunchWeekBot, launchWeek } from "../helpers/launch-week";
import { testScenario } from "../helpers/test-scenario";
import { autoPlay } from "../helpers/autoplay";

const ALL_DAYS = [true, true, true, true, true];

describe("auto play", () => {
  for (const avatar of ["juno", "milo", "amara", "kit"])
    it(`passes every day of Launch Week as ${avatar}`, () => {
      const r = autoPlay(launchWeek(avatar));
      expect(r.passed).toEqual(ALL_DAYS);
    });

  it("scores at least what the script that does every task scores", () => {
    const script = new LaunchWeekBot({ paths: ["make", "dream", "sell"], extras: true });
    script.week();
    const { g } = autoPlay(launchWeek());
    expect(g.run.ep - g.run.discoveryEp).toBeGreaterThanOrEqual(
      script.g.run.ep - script.g.run.discoveryEp,
    );
    expect(g.run.pp).toBeGreaterThanOrEqual(script.g.run.pp);
  });

  it("leaves a task for the day whose objective needs its points", () => {
    const r = autoPlay(testScenario("test-objectives", "nia"));
    expect([...r.plan.hold]).toEqual([["sudoku-random", 2]]);
    expect(r.passed).toEqual(ALL_DAYS);
  });

  it("plays each object's rewarded game once a day and never practices", () => {
    const { g } = autoPlay(testScenario("test-object-games"));
    const games = g.run.files.setup.objectTasks ?? [];
    const week = games.flatMap((t) => t.days).reduce((sum, d) => sum + d.ep, 0);
    const snap = g.run.snapshot();
    expect([...(snap.objectGames?.keys() ?? [])].filter((k) => k.startsWith("practice"))).toEqual(
      [],
    );
    expect(g.run.ep).toBeGreaterThanOrEqual(week);
  });
});
