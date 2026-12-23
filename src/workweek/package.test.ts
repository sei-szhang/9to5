import { MINIGAME_TYPES } from "./minigames";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadListOf, packageFiles, packageName, pickVariant, readPackage } from "./package";

const DIR = "content/test/full-scenario-test/";
const doc = (): Record<string, unknown> =>
  JSON.parse(readFileSync(`${DIR}full-scenario-test.scnr`, "utf8")) as Record<string, unknown>;
/** Reads a file of the preset folder, as a scenario reader does. */
const read = (path: string): unknown => {
  try {
    return JSON.parse(readFileSync(DIR + path, "utf8")) as unknown;
  } catch {
    return undefined;
  }
};

describe("the .scnr package (SCR-050)", () => {
  it("reads the Full Scenario Test with variants Alice and Bob", () => {
    const { pkg, problems } = readPackage("full-scenario-test.scnr", doc(), read);
    expect(problems).toEqual([]);
    expect(pkg?.avatars.map((a) => a.id)).toEqual(["alice", "bob", "joy", "sol", "wren", "pip"]);
    expect(pkg?.variants.map((v) => [v.id, v.avatar, v.startRoom?.spaceId])).toEqual([
      ["alice", "alice", "f1-office-west"],
      ["bob", "bob", "f1-office-east"],
    ]);
    expect(pkg && pickVariant(pkg)?.id).toBe("alice");
    expect(pkg && pickVariant(pkg, "bob")?.id).toBe("bob");
    expect(pkg && pickVariant(pkg, "nobody")?.id).toBe("alice");
  });

  it("names every file of the folder, and each one exists at its path", () => {
    const pkg = readPackage("x.scnr", doc(), read).pkg;
    const files = pkg ? packageFiles(pkg) : [];
    expect(files).toContain("bp/blueprint.json");
    expect(files.filter((f) => f.startsWith("lib/")).length).toBe(20);
    expect(files).toContain("cfg/variants.json");
    expect(files).toContain("cfg/avatars.json");
    expect(files.filter((f) => f.startsWith("cfg/")).length).toBe(14);
    for (const f of files) expect(() => readFileSync(DIR + f), f).not.toThrow();
  });

  it("builds a variant's file list from the Library and Manifest", () => {
    const pkg = readPackage("x.scnr", doc(), read).pkg;
    const bob = pkg && pickVariant(pkg, "bob");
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
        "a.scnr",
        { format: "9to5-scenario", version: 3, name: "A", blueprint: "a.json" },
        read,
      ).problems,
    ).toEqual([]);
    const bad = (d: Record<string, unknown>, r = read): string[] =>
      readPackage("a.scnr", d, r).problems.map((p) => p.message);
    expect(bad({ ...doc(), version: 2 }).join()).toMatch(/version/);
    expect(bad({ ...doc(), blueprint: "../x.json" }).join()).toMatch(/blueprint/);
    expect(bad({ ...doc(), library: undefined })).toEqual(["Variants need a library of banks."]);
    expect(bad({ ...doc(), variants: undefined })).toEqual(["A library needs a variants file."]);
    expect(bad({ ...doc(), variants: "cfg/nope.json" })).toEqual(["The variants file is missing."]);
    expect(bad({ ...doc(), extra: 1 }).join()).toMatch(/extra|Unrecognized/);
  });

  it("rejects a variants file with a duplicate id or no variants", () => {
    const file = read("cfg/variants.json") as { variants: { id: string }[] };
    const dup = structuredClone(file);
    dup.variants[1]!.id = "alice";
    const withFile = (v: unknown) => (p: string) => (p === "cfg/variants.json" ? v : read(p));
    expect(readPackage("a.scnr", doc(), withFile(dup)).problems.map((p) => p.message)).toEqual([
      "Duplicate variant id.",
    ]);
    const none = { ...file, variants: [] };
    expect(readPackage("a.scnr", doc(), withFile(none)).pkg).toBeUndefined();
  });

  it("checks the variant's help cooldown: 1 to 8 hours, default 2 (SCR-130)", () => {
    const file = read("cfg/variants.json") as { variants: Record<string, unknown>[] };
    const withHours = (h: unknown) => {
      const v = structuredClone(file);
      if (h === undefined) delete v.variants[0]!.helpCooldownHours;
      else v.variants[0]!.helpCooldownHours = h;
      return (p: string) => (p === "cfg/variants.json" ? v : read(p));
    };
    const hours = (h: unknown) =>
      readPackage("a.scnr", doc(), withHours(h)).pkg?.variants[0]?.helpCooldownHours;
    expect(hours(1)).toBe(1);
    expect(hours(8)).toBe(8);
    expect(hours(undefined)).toBe(2);
    expect(hours(0.5)).toBeUndefined();
    expect(hours(9)).toBeUndefined();
    expect(hours("2")).toBeUndefined();
    expect(readPackage("a.scnr", doc(), withHours(0)).problems.length).toBeGreaterThan(0);
  });

  it("lets a variant require only one listed before it (SCR-1511)", () => {
    const file = read("cfg/variants.json") as { variants: { requires?: string }[] };
    const problems = (at: number, requires: string): string[] => {
      const v = structuredClone(file);
      delete v.variants[1]!.requires;
      v.variants[at]!.requires = requires;
      const r = (p: string) => (p === "cfg/variants.json" ? v : read(p));
      return readPackage("a.scnr", doc(), r).problems.map((p) => p.message);
    };
    expect(problems(1, "alice")).toEqual([]);
    expect(problems(0, "bob").join()).toMatch(/listed before/);
    expect(problems(1, "bob").join()).toMatch(/listed before/);
    expect(problems(1, "nobody").join()).toMatch(/listed before/);
  });

  it("is named after its folder", () => {
    expect(packageName("preset/full-scenario-test")).toBe("full-scenario-test.scnr");
  });
});
