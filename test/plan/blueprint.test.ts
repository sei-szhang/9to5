import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkBuildingInvariants, parseBuilding } from "../../src/core";
import {
  compileBlueprint,
  formatProblemList,
  serializeBlueprint,
  validateBlueprint,
  validateBlueprintText,
  type Blueprint,
} from "../../src/plan";
import { FloorModelCache, pathDistance, roomAt } from "../../src/world";

const TEXT = readFileSync("docs/blueprint-spec/schema-example.json", "utf8");
const OPTS = { now: "2026-12-17T00:00:00.000Z", appVersion: "test" };
const load = (): Blueprint => JSON.parse(TEXT) as Blueprint;

describe("schema example plan (SCR-028 acceptance)", () => {
  const check = validateBlueprintText(TEXT);

  it("validates with no problems and round-trips through the serializer", () => {
    expect(formatProblemList(check.problems)).toBe(
      "Blueprint spec check: 0 error(s), 0 warning(s).",
    );
    expect(check.playable).toBe(true);
    // The handoff example is kept as delivered; the serializer round-trips it without loss.
    const text = serializeBlueprint(check.plan!);
    expect(validateBlueprintText(text).plan).toEqual(check.plan);
    expect(serializeBlueprint(validateBlueprintText(text).plan!)).toBe(text);
  });

  it("compiles to a valid BuildingSpec", () => {
    const spec = compileBlueprint(check.plan!, OPTS);
    expect(parseBuilding(spec).ok).toBe(true);
    expect(checkBuildingInvariants(spec)).toEqual([]);
    expect(compileBlueprint(check.plan!, OPTS)).toEqual(spec);
  });

  it("swings doors into the room, not the corridor", () => {
    const spec = compileBlueprint(check.plan!, OPTS);
    const door = (id: string) => spec.floors[0]!.doors.find((d) => d.id === id)!;
    expect(door("f1-door-101").swingSide).toBe(-1); // office 101 lies north (-y) of its wall
    expect(door("f1-door-105").swingSide).toBe(1); // storage 105 lies south (+y)
    expect(spec.floors[1]!.doors.find((d) => d.id === "f2-opening-204")!.swingSide).toBe(0);
  });

  it("lets the player walk from office 101 through the corridor to the stairs and on floor 2", () => {
    // k = 1 so plan meters are office meters (the game derives k > 1 for narrow corridors).
    const cache = new FloorModelCache({ ...compileBlueprint(check.plan!, OPTS), worldScale: 1 });
    const f1 = cache.get("f1-floor");
    const f2 = cache.get("f2-floor");
    expect(roomAt(f1, [6, 2.5])?.label).toBe("101");
    expect(roomAt(f1, [3, 6])?.type).toBe("corridor");
    expect(pathDistance(f1, [6, 2.5], [22, 3.5])).toBeGreaterThan(14);
    expect(pathDistance(f1, [22, 3.5], [2, 2.5])).toBeDefined(); // lobby
    expect(pathDistance(f2, [22, 3.5], [4, 9])).toBeDefined(); // open workspace via the opening
  });

  it("reports a wrong connection as exactly one precise problem", () => {
    const plan = load();
    const copy = plan.floors[0]!.connections.find((c) => c.id === "f1-door-108")!;
    copy.connects = ["f1-storage", "f1-corridor"]; // it sits on the copy room's wall
    const result = validateBlueprint(plan);
    expect(result.playable).toBe(false);
    const errors = result.problems.filter((p) => p.severity === "error");
    expect(errors.map((p) => [p.severity, p.code, p.floorId, p.ids])).toEqual([
      ["error", "connection-space-mismatch", "f1-floor", ["f1-door-108", "f1-storage"]],
    ]);
    expect(formatProblemList(result.problems)).toContain(
      "ERROR connection-space-mismatch f1-floor/f1-door-108,f1-storage: Declared to connect f1-storage and f1-corridor",
    );
  });
});

describe("floor-plan validator", () => {
  it("keeps a room with no connection and warns", () => {
    const plan = load();
    plan.floors[1]!.connections = plan.floors[1]!.connections.filter((c) => c.id !== "f2-door-205");
    const result = validateBlueprint(plan);
    expect(result.playable).toBe(true);
    expect(result.problems.map((p) => [p.code, p.ids[0]])).toEqual([
      ["space-no-connection", "f2-utility"],
    ]);
  });

  it("lists schema problems with their paths", () => {
    const plan = load() as unknown as { floors: { spaces: { kind: string }[] }[] };
    plan.floors[0]!.spaces[0]!.kind = "office";
    const result = validateBlueprint(plan);
    expect(result.problems[0]).toMatchObject({ code: "schema", ids: ["floors.0.spaces.0.kind"] });
  });

  it("flags doors off walls, bad stair stops, starts outside and unreachable spaces", () => {
    const plan = load();
    const f1 = plan.floors[0]!;
    f1.connections.find((c) => c.id === "f1-door-101")!.at = [6, 3.2];
    plan.connectors[0]!.stops[1]!.at = [30, 8];
    plan.connectors = plan.connectors.filter((c) => c.kind !== "elevator");
    plan.starts.push({ floor: "f2-floor", at: [30, 30] });
    const codes = validateBlueprint(plan).problems.map((p) => p.code);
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
    expect(validateBlueprintText("{").problems[0]?.code).toBe("not-json");
  });
});
