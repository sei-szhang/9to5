import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  compileBlueprint,
  nameHasNumber,
  roomNumbers,
  validateBlueprint,
  type Blueprint,
} from "../../src/plan";

/** Revised blueprint v1 contract (docs/blueprint-spec/authoring-handoff.md). */
const TEXT = readFileSync("docs/blueprint-spec/schema-example.json", "utf8");
const load = (): Blueprint => JSON.parse(TEXT) as Blueprint;
const OPTS = { now: "2026-12-18T00:00:00.000Z", appVersion: "test" };
const codes = (plan: unknown): string[] =>
  validateBlueprint(plan).problems.map((p) => `${p.code} ${p.ids.join(",")}`);

describe("regression cases from the schema example", () => {
  const plan = validateBlueprint(load()).plan!;
  const spec = compileBlueprint(plan, OPTS);
  const door = (floor: number, id: string) => spec.floors[floor]!.doors.find((d) => d.id === id)!;

  it("storage doors are secure only because they connect restricted spaces", () => {
    expect(door(0, "f1-door-105").secure).toBe(true);
    expect(door(0, "f1-door-108").secure).toBeUndefined();
  });

  it("car doors know their elevator; other doors are ordinary", () => {
    expect(door(0, "f1-lift-door").elevatorId).toBe("f1-connector-elevator");
    expect(door(1, "f2-lift-door").elevatorId).toBe("f1-connector-elevator");
    expect(door(0, "f1-door-101").elevatorId).toBeUndefined();
  });

  it("elevator-door validation (SCR-037)", () => {
    expect(codes(load()).filter((c) => c.startsWith("elevator-door"))).toEqual([]);
    const lift = (plan: Blueprint) =>
      plan.floors[0]!.connections.find((c) => c.id === "f1-lift-door")!;
    const outside = load();
    lift(outside).connects = ["f1-lift", "outside"];
    expect(codes(outside)).toContain("elevator-door-outside f1-lift-door");
    const none = load();
    lift(none).connects = ["f1-lobby", "f1-corridor"];
    expect(codes(none).some((c) => c.startsWith("elevator-door-no-car f1-lift-door"))).toBe(true);
    const two = load();
    two.connectors.push({
      id: "f1-connector-extra",
      kind: "elevator",
      name: "Extra",
      stops: [
        { floor: "f1-floor", at: [3, 6] },
        { floor: "f2-floor", at: [3, 6] },
      ],
    });
    lift(two).connects = ["f1-lift", "f1-corridor"];
    expect(codes(two).some((c) => c.startsWith("elevator-door-two-cars f1-lift-door"))).toBe(true);
  });

  it("an ordinary door into a car still compiles, with a warning and no elevator assembly", () => {
    const old = load();
    old.floors[0]!.connections.find((c) => c.id === "f1-lift-door")!.kind = "double-door";
    const result = validateBlueprint(old);
    expect(result.problems.map((p) => p.code)).toContain("elevator-door-kind");
    const spec = compileBlueprint(result.plan!, OPTS);
    expect(spec.floors[0]!.doors.find((d) => d.id === "f1-lift-door")!.elevatorId).toBe(undefined);
  });

  it("the lobby exit leads outside; the open workspace opening does not swing", () => {
    expect(door(0, "f1-lobby-exit").leadsOutside).toBe(true);
    expect(door(1, "f2-opening-204").kind).toBe("opening");
  });
});

describe("contract checks", () => {
  it("requires floor-owned prefixes and a served-floor prefix on connectors", () => {
    const plan = load();
    plan.floors[1]!.spaces[0]!.id = "f1-hoteling-moved";
    plan.floors[1]!.connections.find((c) => c.id === "f2-door-201")!.connects[0] =
      "f1-hoteling-moved";
    plan.connectors[0]!.id = "f3-stairs";
    expect(codes(plan)).toEqual(
      expect.arrayContaining([
        "id-wrong-floor-prefix f1-hoteling-moved",
        "id-wrong-floor-prefix f3-stairs",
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
    const paths = validateBlueprint(plan).problems.map((p) => p.ids[0]);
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
    plan.floors[0]!.spaces[2]!.name = "  LOBBY ";
    expect(codes(plan)).toContain("duplicate-name f1-restroom,f1-lobby");
  });

  it("checks room numbers in names as whole identifiers", () => {
    expect(roomNumbers("341/342")).toEqual(["341", "342"]);
    expect(roomNumbers("X-742")).toEqual(["X-742"]);
    expect(nameHasNumber("Lab 3410", "341")).toBe(false);
    expect(nameHasNumber("Lab 341A", "341A")).toBe(true);
    const plan = load();
    plan.floors[0]!.spaces[1]!.name = "Office 1010";
    expect(codes(plan)).toContain("name-missing-room-number f1-office");
  });

  it("finds overlapping spaces and walkable spaces inside a void", () => {
    const plan = load();
    plan.floors[0]!.spaces.find((s) => s.id === "f1-copy")!.polygon = [
      [17, 7],
      [24, 7],
      [24, 12],
      [17, 12],
    ];
    plan.floors[1]!.spaces.push({
      id: "f2-balcony",
      kind: "open",
      name: "Balcony",
      polygon: [
        [19, 8],
        [22, 8],
        [22, 11],
        [19, 11],
      ],
      restricted: false,
    });
    expect(codes(plan)).toEqual(
      expect.arrayContaining([
        "space-overlap f1-unknown,f1-copy",
        "space-in-void f2-balcony,f2-void",
      ]),
    );
  });

  it("warns when stacked elevator stops do not line up", () => {
    const plan = load();
    plan.connectors.find((c) => c.id === "f1-connector-elevator")!.stops[1]!.at = [13, 3.2];
    expect(codes(plan)).toContain("elevator-stops-misaligned f1-connector-elevator");
  });

  it("names the extra space a threshold touches", () => {
    const plan = load();
    plan.floors[0]!.connections.find((c) => c.id === "f1-lift-door")!.at = [12, 5];
    expect(codes(plan)).toContain("connection-ambiguous f1-lift-door,f1-restroom");
  });

  it("separates authorized reachability from gameplay access", () => {
    const plan = load();
    const f1 = plan.floors[0]!;
    // The mail room can now only be entered through the restricted storage room.
    const door = f1.connections.find((c) => c.id === "f1-door-106")!;
    door.connects = ["f1-mail", "f1-storage"];
    door.at = [6, 9.5];
    const result = codes(plan);
    expect(result).toContain("space-needs-badge f1-mail");
    expect(result.some((c) => c.startsWith("space-unreachable"))).toBe(false);
  });
});
