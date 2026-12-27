import { MINIGAME_TYPES } from "./minigames";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadListOf, packageFiles, packageName, pickScenario, readPackage } from "./package";

const DIR = "content/tutorial/full-world-test/";
const doc = (): Record<string, unknown> =>
  JSON.parse(readFileSync(`${DIR}full-world-test.world`, "utf8")) as Record<string, unknown>;
/** Reads a file of the preset folder, as a world reader does. */
const read = (path: string): unknown => {
  try {
    return JSON.parse(readFileSync(DIR + path, "utf8")) as unknown;
  } catch {
    return undefined;
  }
};

describe("the .world package (SCR-050)", () => {
  it("reads the Full World Test with scenarios Alice and Bob", () => {
    const { pkg, problems } = readPackage("full-world-test.world", doc(), read);
    expect(problems).toEqual([]);
    expect(pkg?.characters.map((a) => a.id)).toEqual(["alice", "bob", "joy", "sol", "wren", "pip"]);
    expect(pkg?.scenarios.map((v) => [v.id, v.character, v.startRoom?.spaceId])).toEqual([
      ["alice", "alice", "f1-office-west"],
      ["bob", "bob", "f1-office-east"],
    ]);
    expect(pkg && pickScenario(pkg)?.id).toBe("alice");
    expect(pkg && pickScenario(pkg, "bob")?.id).toBe("bob");
    expect(pkg && pickScenario(pkg, "nobody")?.id).toBe("alice");
  });

  it("names every file of the folder, and each one exists at its path", () => {
    const pkg = readPackage("x.world", doc(), read).pkg;
    const files = pkg ? packageFiles(pkg) : [];
    expect(files).toContain("bp/blueprint.json");
    expect(files.filter((f) => f.startsWith("lib/")).length).toBe(20);
    expect(files).toContain("cfg/scenarios.json");
    expect(files).toContain("cfg/characters.json");
    expect(files.filter((f) => f.startsWith("cfg/")).length).toBe(14);
    for (const f of files) expect(() => readFileSync(DIR + f), f).not.toThrow();
  });

  it("builds a scenario's file list from the Library and Manifest", () => {
    const pkg = readPackage("x.world", doc(), read).pkg;
    const bob = pkg && pickScenario(pkg, "bob");
    const m = pkg && bob ? loadListOf(pkg, bob) : undefined;
    expect(m?.paths).toMatchObject({
      setup: "cfg/setup.json",
      blueprint: "bp/blueprint.json",
      furnishingBank: "lib/furnishing-bank.json",
      furnishingLayout: "cfg/furnishings.json",
      decorationBank: "lib/decoration-bank.json",
    });
    // One puzzle bank per game (SCR-500).
    expect(m?.puzzleBanks.map((b) => b.gameType)).toEqual(["sudoku-4x4", ...MINIGAME_TYPES]);
    expect(m?.puzzleBanks[0]?.file).toBe("lib/sudoku-puzzles-bank.json");
  });

  it("accepts a blueprint alone and rejects broken packages", () => {
    expect(
      readPackage(
        "a.world",
        {
          format: "9to5-world",
          version: 3,
          simplename: "Package",
          name: "A",
          blueprint: "a.json",
        },
        read,
      ).problems,
    ).toEqual([]);
    const bad = (d: Record<string, unknown>, r = read): string[] =>
      readPackage("a.world", d, r).problems.map((p) => p.message);
    expect(bad({ ...doc(), version: 2 }).join()).toMatch(/version/);
    expect(bad({ ...doc(), blueprint: "../x.json" }).join()).toMatch(/blueprint/);
    expect(bad({ ...doc(), library: undefined })).toEqual(["Scenarios need a library of banks."]);
    expect(bad({ ...doc(), scenarios: undefined })).toEqual(["A library needs a scenarios file."]);
    expect(bad({ ...doc(), scenarios: "cfg/nope.json" })).toEqual([
      "The scenarios file is missing.",
    ]);
    expect(bad({ ...doc(), extra: 1 }).join()).toMatch(/extra|Unrecognized/);
  });

  it("rejects a scenarios file with a duplicate id or no scenarios", () => {
    const file = read("cfg/scenarios.json") as { scenarios: { id: string }[] };
    const dup = structuredClone(file);
    dup.scenarios[1]!.id = "alice";
    const withFile = (v: unknown) => (p: string) => (p === "cfg/scenarios.json" ? v : read(p));
    expect(readPackage("a.world", doc(), withFile(dup)).problems.map((p) => p.message)).toEqual([
      "Duplicate scenario id.",
    ]);
    const none = { ...file, scenarios: [] };
    expect(readPackage("a.world", doc(), withFile(none)).pkg).toBeUndefined();
  });

  it("checks the scenario's help cooldown: 1 to 8 hours, default 2 (SCR-130)", () => {
    const file = read("cfg/scenarios.json") as { scenarios: Record<string, unknown>[] };
    const withHours = (h: unknown) => {
      const v = structuredClone(file);
      if (h === undefined) delete v.scenarios[0]!.helpCooldownHours;
      else v.scenarios[0]!.helpCooldownHours = h;
      return (p: string) => (p === "cfg/scenarios.json" ? v : read(p));
    };
    const hours = (h: unknown) =>
      readPackage("a.world", doc(), withHours(h)).pkg?.scenarios[0]?.helpCooldownHours;
    expect(hours(1)).toBe(1);
    expect(hours(8)).toBe(8);
    expect(hours(undefined)).toBe(2);
    expect(hours(0.5)).toBeUndefined();
    expect(hours(9)).toBeUndefined();
    expect(hours("2")).toBeUndefined();
    expect(readPackage("a.world", doc(), withHours(0)).problems.length).toBeGreaterThan(0);
  });

  it("lets a scenario require only one listed before it (SCR-1511)", () => {
    const file = read("cfg/scenarios.json") as { scenarios: { requires?: string }[] };
    const problems = (at: number, requires: string): string[] => {
      const v = structuredClone(file);
      delete v.scenarios[1]!.requires;
      v.scenarios[at]!.requires = requires;
      const r = (p: string) => (p === "cfg/scenarios.json" ? v : read(p));
      return readPackage("a.world", doc(), r).problems.map((p) => p.message);
    };
    expect(problems(1, "alice")).toEqual([]);
    expect(problems(0, "bob").join()).toMatch(/listed before/);
    expect(problems(1, "bob").join()).toMatch(/listed before/);
    expect(problems(1, "nobody").join()).toMatch(/listed before/);
  });

  it("is named after its folder", () => {
    expect(packageName("preset/full-world-test")).toBe("full-world-test.world");
  });
});
