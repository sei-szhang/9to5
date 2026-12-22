import { describe, expect, it } from "vitest";
import { layoutFiles, summarizeScenario } from "./analyze";
import { bundledFolder } from "./bundled";
import { referenceCheck } from "./references";
import { linkNewFiles, SLOTS } from "./slots";
import { textsOfFolder } from "./store";

const ID = "preset/full-scenario-test";
const META = "full-scenario-test.scnr";
const folder = bundledFolder(ID);
if (!folder) throw new Error("no preset");
const all = textsOfFolder(folder);
const json = (text: string | undefined): unknown => JSON.parse(text ?? "null");

describe("files added in empty editor tabs (SCR-471)", () => {
  it("gives a blank tab to each element the scenario lacks", () => {
    const files = new Map(folder.files);
    files.delete("cfg/access.json");
    const variants = structuredClone(files.get("cfg/variants.json")) as {
      variants: { config: Record<string, string> }[];
    };
    for (const v of variants.variants) delete v.config.access;
    files.set("cfg/variants.json", variants);
    const row = summarizeScenario({ id: ID, source: "user", files });
    const layout = layoutFiles(row, files);
    expect([...layout.blanks]).toEqual([["cfg/access.json", "9to5-access"]]);
    expect(layout.setup).toContain("cfg/access.json");
  });

  it("gives a blueprint-only scenario a tab for every Manifest and Library format", () => {
    const files = new Map<string, unknown>([
      ["solo.scnr", { format: "9to5-scenario", version: 3, name: "Solo", blueprint: "a.json" }],
    ]);
    const row = summarizeScenario({ id: "user/solo", source: "user", files });
    const layout = layoutFiles(row, files);
    expect(layout.library).toHaveLength(10);
    expect(layout.blanks.size).toBe(Object.keys(SLOTS).length);
  });

  it("names a saved config in the variants that lack it, and a saved bank in the .scnr", () => {
    const texts = new Map(all);
    const pkg = json(texts.get(META)) as { library: Record<string, unknown> };
    delete pkg.library.decorationBank;
    texts.set(META, JSON.stringify(pkg));
    const variants = json(texts.get("cfg/variants.json")) as {
      variants: { config: Record<string, string> }[];
    };
    for (const v of variants.variants) delete v.config.access;
    texts.set("cfg/variants.json", JSON.stringify(variants));

    const linked = linkNewFiles(texts, ["cfg/access.json", "lib/decoration-bank.json"], META);

    expect(linked.unnamed).toEqual([]);
    const merged = new Map([...texts, ...linked.changed]);
    expect(json(merged.get(META))).toEqual(json(all.get(META)));
    expect(json(merged.get("cfg/variants.json"))).toEqual(json(all.get("cfg/variants.json")));
    expect(referenceCheck(merged, folder.assets).problems).toEqual([]);
  });

  it("keeps a bank unnamed until a scenario without a library has them all", () => {
    const solo = {
      format: "9to5-scenario",
      version: 3,
      name: "Full Scenario Test",
      blueprint: "bp/blueprint.json",
    };
    const one = new Map([
      [META, JSON.stringify(solo)],
      ["lib/people-bank.json", all.get("lib/people-bank.json") ?? ""],
    ]);
    const early = linkNewFiles(one, ["lib/people-bank.json"], META);
    expect(early.unnamed).toEqual(["lib/people-bank.json"]);
    expect(early.changed.size).toBe(0);

    const whole = new Map(all).set(META, JSON.stringify(solo));
    const done = linkNewFiles(whole, ["lib/task-bank.json"], META);
    expect(done.unnamed).toEqual([]);
    const merged = new Map([...whole, ...done.changed]);
    expect(referenceCheck(merged, folder.assets).problems).toEqual([]);
  });
});
