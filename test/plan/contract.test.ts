import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  compileFloorPlan,
  nameHasNumber,
  roomNumbers,
  validateFloorPlan,
  type FloorPlan,
} from "../../src/plan";

/** Revised floorplan v1 contract (docs/floorplan-spec/authoring-handoff.md). */
const TEXT = readFileSync("docs/floorplan-spec/example-two-floor.json", "utf8");
const load = (): FloorPlan => JSON.parse(TEXT) as FloorPlan;
const OPTS = { now: "2026-12-18T00:00:00.000Z", appVersion: "test" };
const codes = (plan: unknown): string[] =>
  validateFloorPlan(plan).problems.map((p) => `${p.code} ${p.ids.join(",")}`);

describe("regression cases from the handoff example", () => {
  const plan = validateFloorPlan(load()).plan!;
  const spec = compileFloorPlan(plan, OPTS);
  const door = (floor: number, id: string) => spec.floors[floor]!.doors.find((d) => d.id === id)!;

  it("archive doors are secure only because they connect restricted spaces", () => {
    expect(door(0, "f1-archive-door").secure).toBe(true);
    expect(door(1, "f2-archive-door").secure).toBe(true);
    expect(door(0, "f1-copy-room-door").secure).toBeUndefined();
  });

  it("car doors know their elevator; foyer doors are ordinary", () => {
    expect(door(0, "f1-lift-2-door").elevatorId).toBe("f1-connector-elevator-2");
    expect(door(1, "f2-lift-3-door").elevatorId).toBe("f1-connector-elevator-3");
    expect(door(0, "f1-foyer-west-door").elevatorId).toBeUndefined();
  });

  it("elevator-door validation (SCR-037)", () => {
    expect(codes(load()).filter((c) => c.startsWith("elevator-door"))).toEqual([]);
    const lift = (plan: FloorPlan) =>
      plan.floors[0]!.connections.find((c) => c.id === "f1-lift-1-door")!;
    const outside = load();
    lift(outside).connects = ["f1-elevator-1", "outside"];
    expect(codes(outside)).toContain("elevator-door-outside f1-lift-1-door");
    const none = load();
    lift(none).connects = ["f1-elevator-foyer", "f1-cross-corridor"];
    expect(codes(none).some((c) => c.startsWith("elevator-door-no-car f1-lift-1-door"))).toBe(true);
    const two = load();
    lift(two).connects = ["f1-elevator-1", "f1-elevator-2"];
    expect(codes(two).some((c) => c.startsWith("elevator-door-two-cars f1-lift-1-door"))).toBe(
      true,
    );
  });

  it("an ordinary door into a car still compiles, with a warning and no elevator assembly", () => {
    const old = load();
    old.floors[0]!.connections.find((c) => c.id === "f1-lift-1-door")!.kind = "double-door";
    const result = validateFloorPlan(old);
    expect(result.problems.map((p) => p.code)).toContain("elevator-door-kind");
    const spec = compileFloorPlan(result.plan!, OPTS);
    expect(spec.floors[0]!.doors.find((d) => d.id === "f1-lift-1-door")!.elevatorId).toBe(
      undefined,
    );
  });

  it("the café court door leads outside; the lobby opening does not swing", () => {
    expect(door(0, "f1-cafe-court-exit").leadsOutside).toBe(true);
    expect(door(0, "f1-lobby-opening").kind).toBe("opening");
  });
});

describe("contract checks", () => {
  it("requires floor-owned prefixes and a served-floor prefix on connectors", () => {
    const plan = load();
    plan.floors[1]!.spaces[0]!.id = "f1-Y-801-moved";
    plan.floors[1]!.connections.find((c) => c.id === "f2-door-Y-801")!.connects[0] =
      "f1-Y-801-moved";
    plan.connectors[0]!.id = "f3-east-stair";
    expect(codes(plan)).toEqual(
      expect.arrayContaining([
        "id-wrong-floor-prefix f1-Y-801-moved",
        "id-wrong-floor-prefix f3-east-stair",
      ]),
    );
  });

  it("rejects unprefixed IDs, blank names and a connection with two outside ends in the schema", () => {
    const plan = load() as unknown as {
      floors: { spaces: { id: string; name: string }[]; connections: { connects: string[] }[] }[];
    };
    plan.floors[0]!.spaces[0]!.id = "office";
    plan.floors[0]!.spaces[1]!.name = "   ";
    plan.floors[0]!.connections[0]!.connects = ["outside", "outside"];
    const paths = validateFloorPlan(plan).problems.map((p) => p.ids[0]);
    expect(paths).toEqual(
      expect.arrayContaining([
        "floors.0.spaces.0.id",
        "floors.0.spaces.1.name",
        "floors.0.connections.0.connects",
      ]),
    );
  });

  it("flags duplicate names on a floor, ignoring case and spacing", () => {
    const plan = load();
    plan.floors[0]!.spaces[2]!.name = "  elevator   FOYER ";
    expect(codes(plan)).toContain("duplicate-name f1-elevator-1,f1-elevator-foyer");
  });

  it("checks room numbers in names as whole identifiers", () => {
    expect(roomNumbers("341/342")).toEqual(["341", "342"]);
    expect(roomNumbers("X-742")).toEqual(["X-742"]);
    expect(nameHasNumber("Lab 3410", "341")).toBe(false);
    expect(nameHasNumber("Lab 341A", "341A")).toBe(true);
    const plan = load();
    plan.floors[0]!.spaces[0]!.name = "Office X-7010";
    expect(codes(plan)).toContain("name-missing-room-number f1-X-701");
  });

  it("finds overlapping spaces and walkable spaces inside a void", () => {
    const plan = load();
    plan.floors[0]!.spaces.find((s) => s.id === "f1-X-704")!.polygon = [
      [10, 8],
      [18, 8],
      [18, 14],
      [10, 14],
    ];
    plan.floors[1]!.spaces.push({
      id: "f2-balcony",
      kind: "open",
      name: "Balcony",
      polygon: [
        [16, 1],
        [20, 1],
        [20, 4],
        [16, 4],
      ],
      restricted: false,
    });
    expect(codes(plan)).toEqual(
      expect.arrayContaining([
        "space-overlap f1-X-703,f1-X-704",
        "space-in-void f2-balcony,f2-atrium-void",
      ]),
    );
  });

  it("warns when stacked elevator stops do not line up", () => {
    const plan = load();
    plan.connectors.find((c) => c.id === "f1-connector-elevator-1")!.stops[1]!.at = [10, 1.6];
    expect(codes(plan)).toContain("elevator-stops-misaligned f1-connector-elevator-1");
  });

  it("names the extra space a threshold touches", () => {
    const plan = load();
    plan.floors[0]!.connections.find((c) => c.id === "f1-lift-1-door")!.at = [11, 2];
    expect(codes(plan)).toContain("connection-ambiguous f1-lift-1-door,f1-elevator-2");
  });

  it("separates authorized reachability from gameplay access", () => {
    const plan = load();
    const f1 = plan.floors[0]!;
    // The copy room can now only be entered through the archive.
    f1.connections.find((c) => c.id === "f1-copy-room-door")!.connects = ["f1-X-704", "f1-X-703"];
    f1.connections.find((c) => c.id === "f1-copy-room-door")!.at = [11, 11];
    f1.walls.push({
      id: "f1-test-wall",
      kind: "interior",
      points: [
        [11, 8],
        [11, 14],
      ],
    });
    const result = codes(plan);
    expect(result).toContain("space-needs-badge f1-X-704");
    expect(result.some((c) => c.startsWith("space-unreachable"))).toBe(false);
  });
});
