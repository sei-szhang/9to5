import { describe, expect, it } from "vitest";
import { demoAssets, loadDemoScenario } from "./workweek-bundle";

describe("Work Week Demo bundle (WW1.1-01)", () => {
  it("embeds the seven GLBs and loads with no problems", () => {
    const assets = demoAssets();
    expect(assets.size).toBe(7);
    const r = loadDemoScenario(assets);
    expect(r.problems).toEqual([]);
    expect(r.scenario?.world.starts.length).toBe(2);
  });
});
