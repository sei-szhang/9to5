import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { manifestOf, packageFiles, packageName, pickVariant, readPackage } from "./package";

const DIR = "content/preset/full-scenario-test/";
const doc = (): Record<string, unknown> =>
  JSON.parse(readFileSync(`${DIR}full-scenario-test.scnr`, "utf8")) as Record<string, unknown>;

describe("the .scnr package (SCR-050)", () => {
  it("reads the Full Scenario Test with variants Alice and Bob", () => {
    const { pkg, problems } = readPackage("full-scenario-test.scnr", doc());
    expect(problems).toEqual([]);
    expect(pkg?.variants.map((v) => [v.id, v.player.name, v.player.startRoom?.spaceId])).toEqual([
      ["alice", "Alice", "f1-office-west"],
      ["bob", "Bob", "f1-office-east"],
    ]);
    expect(pkg && pickVariant(pkg)?.id).toBe("alice");
    expect(pkg && pickVariant(pkg, "bob")?.id).toBe("bob");
    expect(pkg && pickVariant(pkg, "nobody")?.id).toBe("alice");
  });

  it("names every file of the folder, and each one exists at its path", () => {
    const pkg = readPackage("x.scnr", doc()).pkg;
    const files = pkg ? packageFiles(pkg) : [];
    expect(files).toContain("floor-spec.json");
    expect(files.filter((f) => f.startsWith("lib/")).length).toBe(8);
    expect(files.filter((f) => f.startsWith("cfg/")).length).toBe(6);
    for (const f of files) expect(() => readFileSync(DIR + f), f).not.toThrow();
  });

  it("builds a variant's manifest from the library and its configs", () => {
    const pkg = readPackage("x.scnr", doc()).pkg;
    const bob = pkg && pickVariant(pkg, "bob");
    const m = pkg && bob ? manifestOf(pkg, bob) : undefined;
    expect(m?.paths).toMatchObject({
      setup: "cfg/setup.json",
      floorplan: "floor-spec.json",
      furnishingBank: "lib/furnishing-bank.json",
      furnishingLayout: "cfg/furnishing-layout-palettes.json",
      decorationBank: "lib/decoration-bank.json",
    });
    expect(m?.puzzleBanks).toEqual([
      { gameType: "sudoku-4x4", file: "lib/sudoku-puzzles-bank.json" },
    ]);
  });

  it("accepts a floor spec alone and rejects broken packages", () => {
    expect(
      readPackage("a.scnr", { format: "9to5-scenario", version: 2, name: "A", floorSpec: "a.json" })
        .problems,
    ).toEqual([]);
    const bad = (d: Record<string, unknown>): string[] =>
      readPackage("a.scnr", d).problems.map((p) => p.message);
    expect(bad({ ...doc(), version: 1 }).join()).toMatch(/version/);
    expect(bad({ ...doc(), floorSpec: "../x.json" }).join()).toMatch(/floorSpec/);
    expect(bad({ ...doc(), library: undefined })).toEqual(["Variants need a library of banks."]);
    expect(bad({ ...doc(), variants: [] })).toEqual(["A library needs at least one variant."]);
    expect(bad({ ...doc(), extra: 1 }).join()).toMatch(/extra|Unrecognized/);
  });

  it("is named after its folder", () => {
    expect(packageName("preset/full-scenario-test")).toBe("full-scenario-test.scnr");
  });
});
