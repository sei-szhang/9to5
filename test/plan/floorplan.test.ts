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

  it("validates with no problems and round-trips through the serializer", () => {
    expect(formatProblemList(check.problems)).toBe(
      "Floorplan spec check: 0 error(s), 0 warning(s).",
    );
    expect(check.playable).toBe(true);
    // The handoff example is kept as delivered; the serializer round-trips it without loss.
    const text = serializeFloorPlan(check.plan!);
    expect(validateFloorPlanText(text).plan).toEqual(check.plan);
    expect(serializeFloorPlan(validateFloorPlanText(text).plan!)).toBe(text);
  });

  it("compiles to a valid BuildingSpec", () => {
    const spec = compileFloorPlan(check.plan!, OPTS);
    expect(parseBuilding(spec).ok).toBe(true);
    expect(checkBuildingInvariants(spec)).toEqual([]);
    expect(compileFloorPlan(check.plan!, OPTS)).toEqual(spec);
  });

  it("swings doors into the room, not the corridor", () => {
    const spec = compileFloorPlan(check.plan!, OPTS);
    const door = (id: string) => spec.floors[0]!.doors.find((d) => d.id === id)!;
    expect(door("f1-door-X-701").swingSide).toBe(-1); // X-701 lies north (-y) of its wall
    expect(door("f1-archive-door").swingSide).toBe(1); // the archive lies south (+y)
    expect(door("f1-lobby-opening").swingSide).toBe(0);
  });

  it("lets the player walk from X-701 through the corridor to the stairs and on floor 2", () => {
    // k = 1 so plan meters are world meters (the game derives k > 1 for narrow corridors).
    const cache = new FloorModelCache({ ...compileFloorPlan(check.plan!, OPTS), worldScale: 1 });
    const f1 = cache.get("f1-floor");
    const f2 = cache.get("f2-floor");
    expect(roomAt(f1, [4, 2.5])?.label).toBe("X-701");
    expect(roomAt(f1, [3, 6.5])?.type).toBe("corridor");
    expect(pathDistance(f1, [4, 2.5], [20, 11])).toBeGreaterThan(16);
    expect(pathDistance(f1, [20, 11], [2, 11])).toBeDefined(); // lobby via the open passage
    expect(pathDistance(f2, [20, 11], [4, 2.5])).toBeDefined();
  });

  it("reports a wrong connection as exactly one precise problem", () => {
    const plan = load();
    const copy = plan.floors[0]!.connections.find((c) => c.id === "f1-copy-room-door")!;
    copy.connects = ["f1-X-703", "f1-cross-corridor"]; // it sits on the copy room's wall
    const result = validateFloorPlan(plan);
    expect(result.playable).toBe(false);
    const errors = result.problems.filter((p) => p.severity === "error");
    expect(errors.map((p) => [p.severity, p.code, p.floorId, p.ids])).toEqual([
      ["error", "connection-space-mismatch", "f1-floor", ["f1-copy-room-door", "f1-X-703"]],
    ]);
    expect(formatProblemList(result.problems)).toContain(
      "ERROR connection-space-mismatch f1-floor/f1-copy-room-door,f1-X-703: Declared to connect f1-X-703 and f1-cross-corridor",
    );
  });
});

describe("floor-plan validator", () => {
  it("keeps a room with no connection and warns", () => {
    const plan = load();
    plan.floors[1]!.connections = plan.floors[1]!.connections.filter(
      (c) => c.id !== "f2-copy-room-door",
    );
    const result = validateFloorPlan(plan);
    expect(result.playable).toBe(true);
    expect(result.problems.map((p) => [p.code, p.ids[0]])).toEqual([
      ["space-no-connection", "f2-Y-804"],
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
    f1.connections.find((c) => c.id === "f1-door-X-701")!.at = [4, 3.2];
    plan.connectors[0]!.stops[1]!.at = [25, 8];
    plan.connectors = plan.connectors.filter((c) => c.kind !== "elevator");
    plan.starts.push({ floor: "f2-floor", at: [30, 30] });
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
