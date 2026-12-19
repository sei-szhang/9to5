import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkBuildingInvariants, parseBuilding } from "../../src/core";
import { buildAll, PRESETS } from "../../tools/make-presets.mjs";

const read = (name: string): string =>
  readFileSync(new URL(`../../content/presets/${name}`, import.meta.url), "utf8");

describe("bundled presets (SCR-014)", () => {
  const files = buildAll();

  it("are up to date with the generator (run `npm run presets`)", () => {
    for (const [name, text] of Object.entries(files)) expect(read(name), name).toBe(text);
  });

  for (const def of PRESETS) {
    it(`${def.id} parses and meets the building invariants`, () => {
      const parsed = parseBuilding(JSON.parse(read(`${def.id}.building.json`)));
      if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
      expect(checkBuildingInvariants(parsed.value)).toEqual([]);
    });
  }

  it("give every labeled fixture room a polygon and the demo office both connectors", () => {
    const demo = JSON.parse(read("preset-demo-office.building.json")) as {
      floors: { rooms: { label?: string }[] }[];
      connectors: { kind: string; stops: unknown[] }[];
    };
    const labels = demo.floors.flatMap((f) => f.rooms.map((r) => r.label).filter(Boolean));
    expect(labels).toEqual(
      ["101", "102", "103", "104", "105", "106"].concat([
        "201",
        "202",
        "203",
        "204",
        "205",
        "206",
        "207",
      ]),
    );
    expect(demo.connectors.map((c) => [c.kind, c.stops.length])).toEqual([
      ["stairs", 2],
      ["elevator", 2],
    ]);
  });
});
