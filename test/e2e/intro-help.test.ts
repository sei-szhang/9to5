import { describe, expect, it } from "vitest";
import { HELP_PAGES, pageAfter } from "../../src/game/help-pages";
import { FIRST_TIME_HINT, introOf } from "../../src/game/intro";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

describe("Start-of-run popup and Help! app (round 3b item 7)", () => {
  it("shows each variant's own background, level, role and goal", () => {
    const alice = introOf(demoScenario("alice"), "Full Scenario Test");
    const bob = introOf(demoScenario("bob"), "Full Scenario Test");
    const headings = alice.sections.map((s) => s.heading);
    expect(headings).toEqual(["Background", "This level", "Who you are", "Your goal"]);
    expect(alice.sections.find((s) => s.heading === "Who you are")?.text).toContain("Alice");
    expect(bob.sections.find((s) => s.heading === "Who you are")?.text).toContain("Bob");
    expect(alice.sections.map((s) => s.text)).not.toEqual(bob.sections.map((s) => s.text));
    expect(alice.firstTime).toBe(FIRST_TIME_HINT);
    expect(alice.firstTime).toMatch(/click the computer/i);
  });

  it("falls back to the player's name and title without an intro", () => {
    const s = demoScenario("alice");
    if (!s.variant) throw new Error("no variant");
    const bare = { ...s, variant: { id: s.variant.id, player: s.variant.player } };
    const intro = introOf(bare, "X");
    expect(intro.sections.map((x) => x.heading)).toEqual(["Who you are"]);
    expect(intro.sections[0]?.text).toContain("Analyst");
    expect(introOf(undefined, "X").sections).toEqual([]);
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
