import { describe, expect, it, vi } from "vitest";
import { HELP_PAGES, pageAfter } from "../../src/game/help-pages";
import { FIRST_TIME_HINT } from "../../src/game/intro";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

// Loading both variants with the reachability check is slow under coverage.
vi.setConfig({ testTimeout: 60_000 });

describe("Start-of-run popup and Help! app (round 3b item 7)", () => {
  it("tells a new player to use the computer", () => {
    expect(FIRST_TIME_HINT).toMatch(/click the computer/i);
  });

  it("starts each variant within reach of its computer", () => {
    for (const id of ["alice", "bob"]) {
      const g = new Playtest(demoScenario(id));
      expect(g.canUseComputer(), id).toBe(true);
      expect(g.useComputer(), id).toBeDefined();
    }
  });

  it("pages forward and back through the manual within its bounds", () => {
    const n = HELP_PAGES.length;
    expect(HELP_PAGES.map((p) => p.id)).toEqual([
      "objective",
      "controls",
      "tasks",
      "points",
      "calendar",
      "access",
    ]);
    expect(new Set(HELP_PAGES.map((p) => p.id)).size).toBe(n);
    for (const p of HELP_PAGES) expect(p.points.length).toBeGreaterThan(0);
    let i = 0;
    for (let k = 0; k < n + 2; k += 1) i = pageAfter(i, 1, n);
    expect(i).toBe(n - 1);
    for (let k = 0; k < n + 2; k += 1) i = pageAfter(i, -1, n);
    expect(i).toBe(0);
  });
});
