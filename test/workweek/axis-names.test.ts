import { describe, expect, it } from "vitest";
import { bundledFolders, packageOf } from "../../src/app/scenarios";
import { upgradeAxisNames } from "../../src/workweek";

describe("old social capital names (SCR-870)", () => {
  it("renames keys and the fields that name a capital, and nothing else", () => {
    const old = {
      social: { warmth: 2, competence: -1 },
      capitals: ["assertiveness", "conventionality"],
      goal: { kind: "social", axis: "warmth" },
      text: "warmth",
    };
    expect(upgradeAxisNames(old)).toEqual({
      social: { vibe: 2, skill: -1 },
      capitals: ["power", "rules"],
      goal: { kind: "social", axis: "vibe" },
      text: "warmth",
    });
  });

  it("leaves a current document as it is", () => {
    const doc = { adjust: { social: { vibe: 1 } }, capital: "skill" };
    expect(upgradeAxisNames(doc)).toBe(doc);
  });

  it("loads a scenario whose files still use the old names", () => {
    const folder = bundledFolders().find((f) => f.id === "preset/full-scenario-test");
    if (!folder) throw new Error("the Full Scenario Test is missing");
    const old: Readonly<Record<string, string>> = {
      skill: "competence",
      vibe: "warmth",
      power: "assertiveness",
      rules: "conventionality",
    };
    const files = new Map(
      [...folder.files].map(([name, doc]) => [
        name,
        JSON.parse(
          JSON.stringify(doc).replace(
            /"(skill|vibe|power|rules)"(?=\s*:\s*[-[\d])|("(capital|axis)":)"(skill|vibe|power|rules)"/g,
            (_m, key: string | undefined, field: string, _f, value: string) =>
              key ? `"${old[key] ?? key}"` : `${field}"${old[value] ?? value}"`,
          ),
        ) as unknown,
      ]),
    );
    expect(JSON.stringify([...files])).toContain("warmth");
    expect(packageOf({ ...folder, files })).toEqual(packageOf(folder));
  });
});
