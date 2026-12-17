import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkBuildingInvariants, parseBuilding } from "../../src/core";
import {
  compileFloorPlan,
  formatProblemList,
  serializeFloorPlan,
  validateFloorPlan,
  validateFloorPlanText,
  type FloorPlan,
} from "../../src/plan";
import { FloorModelCache, pathDistance, roomAt } from "../../src/world";

const TEXT = readFileSync("docs/floorplan-spec/example-two-floor.json", "utf8");
const OPTS = { now: "2026-12-17T00:00:00.000Z", appVersion: "test" };
const load = (): FloorPlan => JSON.parse(TEXT) as FloorPlan;

describe("two-floor synthetic plan (SCR-028 acceptance)", () => {
  const check = validateFloorPlanText(TEXT);

  it("validates with no problems and exports with no diff", () => {
    expect(formatProblemList(check.problems)).toBe(
      "Floorplan spec check: 0 error(s), 0 warning(s).",
    );
    expect(check.playable).toBe(true);
    expect(serializeFloorPlan(check.plan!)).toBe(TEXT);
  });

  it("compiles to a valid BuildingSpec", () => {
    const spec = compileFloorPlan(check.plan!, OPTS);
    expect(parseBuilding(spec).ok).toBe(true);
    expect(checkBuildingInvariants(spec)).toEqual([]);
    expect(compileFloorPlan(check.plan!, OPTS)).toEqual(spec);
  });

  it("swings doors into the room, not the corridor", () => {
    const spec = compileFloorPlan(check.plan!, OPTS);
    const d101 = spec.floors[0]!.doors.find((d) => d.id === "d101")!;
    const d203 = spec.floors[1]!.doors.find((d) => d.id === "d203")!;
    expect(d101.swingSide).toBe(-1); // r101 lies north (-y) of its wall
    expect(d203.swingSide).toBe(1); // r203 lies south (+y)
    expect(spec.floors[0]!.doors.find((d) => d.id === "o101")!.swingSide).toBe(0);
  });

  it("lets the player walk from room 101 through the corridor to the stairs and on floor 2", () => {
    // k = 1 so plan meters are world meters (the game derives k > 1 for narrow corridors).
    const cache = new FloorModelCache({ ...compileFloorPlan(check.plan!, OPTS), worldScale: 1 });
    const f1 = cache.get("f1");
    const f2 = cache.get("f2");
    expect(roomAt(f1, [3, 2])?.label).toBe("101");
    expect(roomAt(f1, [3, 5])?.type).toBe("corridor");
    expect(pathDistance(f1, [3, 2], [17, 8])).toBeGreaterThan(14);
    expect(pathDistance(f1, [17, 8], [16, 1])).toBeDefined(); // lobby via the open passage
    expect(pathDistance(f2, [17, 8], [5, 2])).toBeDefined();
  });

  it("reports a wrong connection as exactly one precise problem", () => {
    const plan = load();
    plan.floors[0]!.connections[1]!.connects = ["r101", "cor1"]; // d102 sits on r102's wall
    const result = validateFloorPlan(plan);
    expect(result.playable).toBe(false);
    const errors = result.problems.filter((p) => p.severity === "error");
    expect(errors.map((p) => [p.severity, p.code, p.floorId, p.ids])).toEqual([
      ["error", "connection-space-mismatch", "f1", ["d102", "r101"]],
    ]);
    expect(formatProblemList(result.problems)).toContain(
      "ERROR connection-space-mismatch f1/d102,r101: Declared to connect r101 and cor1",
    );
  });
});

describe("floor-plan validator", () => {
  it("keeps a room with no connection and warns", () => {
    const plan = load();
    plan.floors[1]!.connections = plan.floors[1]!.connections.filter((c) => c.id !== "d203");
    const result = validateFloorPlan(plan);
    expect(result.playable).toBe(true);
    expect(result.problems.map((p) => [p.code, p.ids[0]])).toEqual([
      ["space-no-connection", "r203"],
    ]);
  });

  it("lists schema problems with their paths", () => {
    const plan = load() as unknown as { floors: { spaces: { kind: string }[] }[] };
    plan.floors[0]!.spaces[0]!.kind = "office";
    const result = validateFloorPlan(plan);
    expect(result.problems[0]).toMatchObject({ code: "schema", ids: ["floors.0.spaces.0.kind"] });
  });

  it("flags doors off walls, bad stair stops, starts outside and unreachable spaces", () => {
    const plan = load();
    const f1 = plan.floors[0]!;
    f1.connections[0]!.at = [3, 3.2];
    plan.connectors[0]!.stops[1]!.at = [25, 8];
    plan.starts.push({ floor: "f2", at: [30, 30] });
    const codes = validateFloorPlan(plan).problems.map((p) => p.code);
    expect(codes).toEqual(
      expect.arrayContaining([
        "connection-off-wall",
        "connector-stop-outside",
        "start-outside",
        "space-unreachable",
      ]),
    );
  });

  it("reports invalid JSON", () => {
    expect(validateFloorPlanText("{").problems[0]?.code).toBe("not-json");
  });
});
