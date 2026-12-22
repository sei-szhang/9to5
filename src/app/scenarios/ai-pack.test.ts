import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildAiPack } from "./ai-pack";

const DIR = "content/test/full-scenario-test/";
const read = (p: string): string => readFileSync(`${DIR}${p}`, "utf8");
const FILES = new Map<string, string>(
  [
    "bp/blueprint.json",
    "lib/furnishing-bank.json",
    "lib/people-bank.json",
    "lib/dialogue-bank.json",
    "lib/task-bank.json",
    "lib/trivia-bank.json",
    "lib/schedule-bank.json",
    "cfg/furnishings.json",
    "cfg/setup.json",
    "full-scenario-test.scnr",
  ].map((p) => [p, read(p)]),
);
const paths = (scope: Parameters<typeof buildAiPack>[0]): string[] =>
  (buildAiPack(scope, FILES)?.entries ?? []).map((e) => e.path).sort();

describe("Create from AI packs (SCR-054)", () => {
  it("zips a layout with its schema, example, current JSON and the files it depends on", () => {
    const pack = buildAiPack({ kind: "file", name: "cfg/furnishings.json" }, FILES);
    expect(pack?.zipName).toBe("9to5-create-from-ai-furnishings.zip");
    expect(paths({ kind: "file", name: "cfg/furnishings.json" })).toEqual([
      "INSTRUCTIONS.md",
      "current/bp/blueprint.json",
      "current/cfg/furnishings.json",
      "current/lib/furnishing-bank.json",
      "example/blueprint.example.json",
      "example/furnishing-bank.example.json",
      "example/furnishing-layout.example.json",
      "schema/9to5-blueprint.v2.schema.json",
      "schema/furnishing-bank.v2.schema.json",
      "schema/furnishing-layout.v2.schema.json",
    ]);
    const current = pack?.entries.find((e) => e.path === "current/cfg/furnishings.json");
    expect(new TextDecoder().decode(current?.data)).toBe(read("cfg/furnishings.json"));
  });

  it("gives a bank without dependencies only its own files", () => {
    const scope = { kind: "file", name: "lib/trivia-bank.json" } as const;
    expect(paths(scope)).toEqual([
      "INSTRUCTIONS.md",
      "current/lib/trivia-bank.json",
      "example/trivia-bank.example.json",
      "schema/trivia-bank.v1.schema.json",
    ]);
  });

  it("updates a blueprint that still has its old format id (SCR-380)", () => {
    const old = new Map([["bp/blueprint.json", '{"format":"9to5-floorplan","version":1}']]);
    const pack = buildAiPack(
      { kind: "file", name: "bp/blueprint.json", format: "9to5-blueprint" },
      old,
    );
    expect(pack?.entries.map((e) => e.path)).toContain("current/bp/blueprint.json");
    expect(pack?.instructions).toContain("bring it up to date");
  });

  it("gives the package pack every file it has to list", () => {
    const all = paths({ kind: "file", name: "full-scenario-test.scnr" });
    for (const name of FILES.keys()) expect(all).toContain(`current/${name}`);
  });

  it("builds the blueprint pack even when the file does not exist yet", () => {
    const pack = buildAiPack(
      { kind: "file", name: "bp/blueprint.json", format: "9to5-blueprint" },
      new Map(),
    );
    expect(pack?.entries.map((e) => e.path)).toContain("schema/9to5-blueprint.v2.schema.json");
    expect(pack?.entries.some((e) => e.path.startsWith("current/"))).toBe(false);
  });

  it("zips every schema and example plus all current files for the whole scenario", () => {
    const all = paths({ kind: "all" });
    expect(all.filter((p) => p.startsWith("schema/")).length).toBeGreaterThanOrEqual(13);
    expect(all.filter((p) => p.startsWith("example/")).length).toBeGreaterThanOrEqual(13);
    expect(all).toContain("current/full-scenario-test.scnr");
    expect(all).toContain("schema/scenario.v3.schema.json");
    expect(all).toContain("example/scenario.example.json");
    expect(all).toContain("INSTRUCTIONS.md");
    expect(all).toContain("BEST-PRACTICES.md");
  });

  it("has no pack for a file of an unknown format", () => {
    const files = new Map([["x.json", '{"format":"nope","version":1}']]);
    expect(buildAiPack({ kind: "file", name: "x.json" }, files)).toBeUndefined();
  });

  it("carries the optional person field of people-bank entries in schema and example", () => {
    const pack = buildAiPack({ kind: "file", name: "lib/people-bank.json" }, FILES);
    const text = (path: string): string =>
      new TextDecoder().decode(pack?.entries.find((e) => e.path === path)?.data);
    expect(text("schema/people-bank.v1.schema.json")).toContain('"person"');
    expect(text("example/people-bank.example.json")).toContain('"person"');
  });

  it("hands over every file of a dependency's format and every dependency present (SCR-100)", () => {
    const two = new Map(FILES);
    two.set("cfg/furnishings-b.json", read("cfg/furnishings.json"));
    const pack = buildAiPack({ kind: "file", name: "cfg/setup.json" }, two);
    const names = (pack?.entries ?? []).map((e) => e.path);
    for (const dep of [
      "bp/blueprint.json",
      "lib/people-bank.json",
      "lib/dialogue-bank.json",
      "lib/task-bank.json",
    ]) {
      expect(names).toContain(`current/${dep}`);
    }
    const layout = buildAiPack({ kind: "file", name: "lib/furnishing-bank.json" }, two);
    expect(layout?.entries.some((e) => e.path.startsWith("current/lib/furnishing-bank"))).toBe(
      true,
    );
    // Two layouts: both reach a pack that depends on the layout format.
    const withBoth = new Map(two);
    withBoth.set(
      "cfg/variants.json",
      JSON.stringify({ format: "9to5-variants", version: 1, variants: [] }),
    );
    const variants = buildAiPack({ kind: "file", name: "cfg/variants.json" }, withBoth);
    const got = (variants?.entries ?? []).map((e) => e.path);
    expect(got).toContain("current/cfg/furnishings.json");
    expect(got).toContain("current/cfg/furnishings-b.json");
  });
});
