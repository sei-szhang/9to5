import { describe, expect, it } from "vitest";
import { offeredPerks, tierOpen } from "../../src/workweek";
import { paying } from "../helpers/paying";
import { Playtest } from "../helpers/playtest";
import { testWorld } from "../helpers/test-world";

describe("EP only where perks are enabled with it (SCR-1962)", () => {
  const world = testWorld("tutorial-collectibles");
  const explore = (pays: boolean) => {
    const g = new Playtest(pays ? paying(world) : world);
    g.walkToComputer();
    for (const room of g.run.exploredOn("f1-floor")?.left ?? []) g.walkToRoom("f1-floor", room);
    return g.run;
  };

  it("pays nothing for discovery where there are no perks", () => {
    expect(explore(true).discoveryEp).toBeGreaterThan(0);
    const run = explore(false);
    expect(run.earnsEp).toBe(false);
    expect(run.ep).toBe(0);
  });
});

describe("a perk asks for the earlier tiers of its theme (SCR-1961)", () => {
  const offered = offeredPerks({ format: "9to5-perks", version: 1, id: "p", enabled: true });

  it("opens a tier once every perk below it is enabled", () => {
    expect(tierOpen(offered, new Set(), "brisk-walk")).toBe(true);
    expect(tierOpen(offered, new Set(["first-impression"]), "thick-skin")).toBe(false);
    const all = new Set(["first-impression", "projecting-voice", "people-greeter"]);
    expect(tierOpen(offered, all, "thick-skin")).toBe(true);
    expect(tierOpen(offered, all, "networker")).toBe(false);
  });
});
