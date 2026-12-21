import { describe, expect, it, vi } from "vitest";
import { groupInteractions, interactionCount, placeName } from "../../src/game/interactions";
import { RunStats, scorecardRows } from "../../src/game/run-stats";
import { barFraction } from "../../src/game/StatBar";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 30_000 });

describe("Character sheet data (round-3 item 22, 30)", () => {
  it("lists two conversations newest first with place, count and stats, and survives a save", () => {
    const g = new Playtest(demoScenario("alice"));
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    g.talkTo("mira-at-office");
    expect(g.walkToCoworker("devon-at-office")).toBe(true);
    g.wait(5);
    g.talkTo("devon-at-office");

    const log = g.stats.interactionLog();
    expect(interactionCount(log)).toBe("2 conversations");
    expect(log.map((e) => e.personId)).toEqual(["devon-at-office", "mira-at-office"]);
    expect(log[0]?.name).toMatch(/\S/);
    expect(log[0]?.place).toMatch(/·/);
    expect(log[0]?.minute).toBeGreaterThan(log[1]?.minute ?? Infinity);

    const rows = new Map(scorecardRows(g.stats, 0, g.run).map((r) => [r.id, r]));
    expect(rows.get("people")?.total).toBe(2);

    // The checkpoint keeps the log; an older save without one reads as empty.
    const restored = new RunStats();
    restored.restore(g.stats.snapshot());
    expect(restored.interactionLog()).toEqual(log);
    const { interactions: _drop, ...old } = g.stats.snapshot();
    restored.restore(old);
    expect(restored.interactionLog()).toEqual([]);
  });

  it("groups consecutive talks with one coworker into the latest time and a count", () => {
    const g = new Playtest(demoScenario("alice"));
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    g.talkTo("mira-at-office");
    g.wait(2);
    g.talkTo("mira-at-office");
    g.wait(2);
    g.talkTo("mira-at-office");
    expect(g.walkToCoworker("devon-at-office")).toBe(true);
    g.talkTo("devon-at-office");
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    g.talkTo("mira-at-office");

    const log = g.stats.interactionLog();
    const groups = groupInteractions(log);
    expect(groups.map((x) => [x.latest.personId, x.count])).toEqual([
      ["mira-at-office", 1],
      ["devon-at-office", 1],
      ["mira-at-office", 3],
    ]);
    // The group shows the latest time of its run.
    const run = log.filter((e) => e.personId === "mira-at-office");
    expect(groups[2]?.latest.minute).toBe(run[1]?.minute);
    expect(interactionCount(log)).toBe("5 conversations");
  });

  it("names the place and positions the bar marker", () => {
    const s = demoScenario("alice");
    const f = s.plan.floors[0];
    const sp = f?.spaces[0];
    expect(placeName(s, f?.id ?? "", sp?.id)).toContain(f?.name ?? "?");
    expect(placeName(undefined, "x", "y")).toBe("");
    expect(barFraction(50, 0, 100)).toBe(0.5);
    expect(barFraction(-100, -100, 100)).toBe(0);
    expect(barFraction(500, 0, 100)).toBe(1);
    expect(interactionCount([])).toBe("0 conversations");
  });
});
