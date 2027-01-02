import { fillStation } from "../../src/workweek";
import { describe, expect, it } from "vitest";
import { HELP_PAGES, pageAfter } from "../../src/game/help-pages";
import { FIRST_TIME_HINT } from "../../src/game/intro";
import { demoWorld } from "../helpers/demo-world";
import { Playtest } from "../helpers/playtest";

describe("Start-of-run popup and Help! app (round 3b item 7)", () => {
  it("tells a new player to use the computer", () => {
    expect(fillStation(FIRST_TIME_HINT)).toMatch(/click the computer/i);
  });

  it("starts each scenario within reach of its computer", () => {
    for (const id of ["alice", "bob"]) {
      const g = new Playtest(demoWorld(id));
      expect(g.canUseComputer(), id).toBe(true);
      expect(g.useComputer(), id).toBeDefined();
    }
  });

  it("pages forward and back through the manual within its bounds", () => {
    const n = HELP_PAGES.length;
    expect(HELP_PAGES.map((p) => p.id)).toEqual([
      "objective",
      "screen",
      "controls",
      "tasks",
      "talk",
      "points",
      "calendar",
      "access",
      "explore",
      "tips",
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
