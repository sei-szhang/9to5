import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateBlueprintText } from "../../src/plan";

/** Preset blueprints must be spotless: no errors and no warnings (round 3b, 17). */
const PRESETS = ["content/test", "content/premade"].flatMap((list) =>
  readdirSync(list, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => ({ name: e.name, dir: `${list}/${e.name}` })),
);

describe("preset blueprints", () => {
  it("finds the presets", () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(2);
  });

  it.each(PRESETS)("$name has no errors and no warnings", ({ dir }) => {
    const text = readFileSync(`${dir}/bp/blueprint.json`, "utf8");
    const check = validateBlueprintText(text);
    const lines = check.problems.map(
      (p) => `${p.severity} ${p.code} ${p.ids.join(",")}: ${p.message}`,
    );
    expect(lines).toEqual([]);
    expect(check.playable).toBe(true);
  });

  it("the Full Scenario Test has stairs that go both up and down (round 3b, 17)", () => {
    const plan = JSON.parse(
      readFileSync("content/test/full-scenario-test/bp/blueprint.json", "utf8"),
    ) as {
      floors: { id: string; pois: { kind: string }[] }[];
      connectors: { kind: string; stops: { floor: string }[] }[];
    };
    expect(plan.floors.map((f) => f.id)).toEqual(["f1-floor", "f2-floor", "f3-floor"]);
    const stairs = plan.connectors.find((c) => c.kind === "stairs");
    expect(stairs?.stops.map((s) => s.floor)).toEqual(["f1-floor", "f2-floor", "f3-floor"]);
    const kinds = (id: string): string[] =>
      plan.floors.find((f) => f.id === id)?.pois.map((p) => p.kind) ?? [];
    expect(kinds("f1-floor")).toContain("stairs-up");
    expect(kinds("f2-floor")).toEqual(expect.arrayContaining(["stairs-up", "stairs-down"]));
    expect(kinds("f3-floor")).toContain("stairs-down");
  });
});
