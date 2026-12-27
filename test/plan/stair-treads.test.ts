/** Stair treads stay inside their stairwell, whatever its shape (SCR-2192). */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { polygonContains, type Vec2 } from "../../src/core";
import { PX_PER_M, compileBlueprint, validateBlueprintText } from "../../src/plan";
import { MARGIN_M } from "../../src/plan/compile";

const worlds = ["story", "tutorial", "challenge"].flatMap((kind) =>
  readdirSync(`content/${kind}`)
    .map((w) => `content/${kind}/${w}/bp/blueprint.json`)
    .filter((f) => existsSync(f)),
);

describe.each(worlds)("stair treads of %s", (file) => {
  it("lie inside their stairwells", () => {
    const { plan } = validateBlueprintText(readFileSync(file, "utf8"));
    const spec = compileBlueprint(plan!, { now: "2000-01-01T00:00:00.000Z", appVersion: "test" });
    for (const floor of spec.floors) {
      const source = plan!.floors.find((f) => f.id === floor.id)!;
      for (const o of floor.obstacles) {
        if (o.kind !== "stair-treads") continue;
        const corners = o.polygon.map(([x, y]): Vec2 => [
          x / PX_PER_M - MARGIN_M,
          y / PX_PER_M - MARGIN_M,
        ]);
        const held = source.spaces.some((s) => corners.every((c) => polygonContains(s.polygon, c)));
        expect(held, `${floor.id} ${JSON.stringify(corners)}`).toBe(true);
      }
    }
  });
});
