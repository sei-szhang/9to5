import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkBuildingInvariants } from "../../src/core";
import { compileBlueprint, validateBlueprintText } from "../../src/plan";
import { FloorModelCache } from "../../src/world";

const SCHEMA = JSON.parse(
  readFileSync("docs/blueprint-spec/9to5-blueprint.v3.schema.json", "utf8"),
) as unknown;
const TEXT = readFileSync("docs/blueprint-spec/schema-example.json", "utf8");
const EXAMPLE = JSON.parse(TEXT) as unknown;

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** Schema enum fields that hold one value per file, so a single example cannot show them all. */
const ONE_PER_FILE = new Set(["building.scale.method"]);

/** Walks the schema beside the data and records which values each enum field takes. */
function collect(
  schema: unknown,
  data: unknown,
  path: string,
  out: Map<string, { allowed: unknown[]; seen: Set<unknown> }>,
): void {
  if (!isObj(schema)) return;
  if (Array.isArray(schema.enum)) {
    const entry = out.get(path) ?? { allowed: schema.enum as unknown[], seen: new Set() };
    if (data !== undefined) entry.seen.add(data);
    out.set(path, entry);
  }
  if (isObj(schema.properties))
    for (const [key, sub] of Object.entries(schema.properties))
      collect(sub, isObj(data) ? data[key] : undefined, path ? `${path}.${key}` : key, out);
  if (isObj(schema.items))
    for (const item of Array.isArray(data) && data.length > 0 ? data : [undefined])
      collect(schema.items, item, `${path}[]`, out);
}

describe("schema example", () => {
  it("uses every kind and type value of the schema at least once", () => {
    const fields = new Map<string, { allowed: unknown[]; seen: Set<unknown> }>();
    collect(SCHEMA, EXAMPLE, "", fields);
    // A new enum field in the schema must show up here, so the example cannot silently go stale.
    expect([...fields.keys()].sort()).toEqual([
      "building.scale.method",
      "connectors[].kind",
      "floors[].connections[].kind",
      "floors[].obstacles[].kind",
      "floors[].pois[].kind",
      "floors[].spaces[].kind",
      "floors[].spaces[].type",
      "floors[].walls[].kind",
    ]);
    const missing = [...fields]
      .filter(([path]) => !ONE_PER_FILE.has(path))
      .map(([path, f]) => [path, f.allowed.filter((v) => !f.seen.has(v))] as const)
      .filter(([, values]) => values.length > 0);
    expect(missing).toEqual([]);
  });

  it("validates cleanly and compiles to a valid building", () => {
    const check = validateBlueprintText(TEXT);
    expect(check.problems).toEqual([]);
    const spec = compileBlueprint(check.plan!, {
      now: "2026-12-19T00:00:00.000Z",
      appVersion: "t",
    });
    expect(checkBuildingInvariants(spec)).toEqual([]);
  });

  it("draws the stairs in the stairwell like the hallway stairs of the presets (SCR-044)", () => {
    const check = validateBlueprintText(TEXT);
    const spec = {
      ...compileBlueprint(check.plan!, { now: "2026-12-19T00:00:00.000Z", appVersion: "t" }),
      worldScale: 1,
    };
    const cache = new FloorModelCache(spec);
    for (const id of ["f1-floor", "f2-floor"]) {
      const treads = spec.floors
        .find((f) => f.id === id)!
        .obstacles.filter((o) => o.kind === "stair-treads");
      expect(treads).toHaveLength(1);
      // The stairs rise from floor 1 and lead down from floor 2 (D-106).
      const kind = id === "f1-floor" ? "stair" : "stair-down";
      const boxes = cache.get(id).geometry.boxes.find((b) => b.kind === kind)!.instances;
      expect(boxes).toHaveLength(8);
      // The treads stay inside the stairwell (x 20 to 24, y 0 to 5 m) and clear of its stop.
      for (const b of boxes) {
        expect(b.position[0]).toBeGreaterThan(20);
        expect(b.position[0]).toBeLessThan(24);
        expect(b.position[2] + b.size[2] / 2).toBeLessThan(4.2);
      }
      // The run faces the stairwell door in the south wall (human feedback 7, D-101): the steps
      // are thin along y, spread along y, and the lowest step is the one nearest the door.
      const sorted = [...boxes].sort((a, b) => a.position[2] - b.position[2]);
      for (const b of boxes) expect(b.size[2]).toBeLessThan(b.size[0]);
      const [near, far] = [sorted[sorted.length - 1]!, sorted[0]!];
      if (kind === "stair") expect(near.size[1]).toBeLessThan(far.size[1]);
      else expect(near.size[1]).toBeGreaterThan(far.size[1]);
    }
  });
});
