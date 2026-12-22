import { describe, expect, it, vi } from "vitest";
import { placeWindows } from "../../src/world";
import { demoScenario } from "../helpers/demo-scenario";

// Building the demo world is slow on a busy CI runner (issue #112): allow 30 s a test.
vi.setConfig({ testTimeout: 30_000 });

/** Windows of the Full Scenario Test per floor (SCR-180): procedural plus the manual four. */
describe("Full Scenario Test windows", () => {
  const scenario = demoScenario();
  const count = (floorId: string) => {
    const m = scenario.world.models.get(floorId);
    const r = placeWindows(
      floorId,
      m.geometry.walls,
      m.rooms,
      scenario.finishes.windows,
      m.wallHeightM,
    );
    expect(r.problems).toEqual([]);
    return r.placements;
  };

  it("has the expected window count on every floor", () => {
    expect(count("f1-floor")).toHaveLength(EXPECTED.f1);
    expect(count("f2-floor")).toHaveLength(EXPECTED.f2);
    expect(count("f3-floor")).toHaveLength(EXPECTED.f3);
  });

  it("places every manual window of the finishes exactly once", () => {
    const manual = count("f1-floor").filter((p) => p.source === "manual");
    expect(manual.map((p) => p.id).sort()).toEqual([
      "win-conference-south",
      "win-conference-west",
      "win-copy-east",
      "win-west-office-north",
    ]);
  });

  it("has no problems for any floor in the scenario check", () => {
    for (const f of ["f1-floor", "f2-floor", "f3-floor"]) {
      expect(
        scenario.world.checkFloor(f).filter((p) => p.file === "building-finishes.json"),
      ).toEqual([]);
    }
  });
});

const EXPECTED = { f1: 13, f2: 9, f3: 5 };
