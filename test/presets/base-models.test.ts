import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { builtinProp } from "../../src/game/props";
import { tintGlb } from "../../src/game/props/tint";
import { BASE_MODELS, glbProblem, glbVariants } from "../../src/workweek";

const BASE = "src/game/props/base";
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

const glbs = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((n) => n.endsWith(".glb"))
    .map((n) => join(dir, n));

describe("base library of models (SCR-2200)", () => {
  it("lists every file with its palettes", () => {
    const files = glbs(BASE).map((f) => `base-${f.slice(BASE.length + 1, -".glb".length)}`);
    expect([...BASE_MODELS.keys()].sort()).toEqual(files.sort());
    for (const [key, palettes] of BASE_MODELS) {
      const bytes = builtinProp(key);
      expect(bytes, key).toBeDefined();
      expect(glbVariants(new Uint8Array(bytes!)), key).toEqual(palettes);
    }
  });

  it("tints a model into a valid GLB with other colors", () => {
    const desk = new Uint8Array(readFileSync(`${BASE}/desk.glb`));
    const tinted = tintGlb(desk, "#7f93ad");
    expect(glbProblem(tinted)).toBeUndefined();
    expect(glbVariants(tinted)).toEqual(["warm", "cool"]);
    expect(hash(tinted)).not.toBe(hash(desk));
  });

  it("is not copied into any shipped world, and no world repeats another's model", () => {
    const base = new Set(glbs(BASE).map((f) => hash(readFileSync(f))));
    const own = glbs("content").map((f) => [f, hash(readFileSync(f))] as const);
    expect(own.filter(([, h]) => base.has(h))).toEqual([]);
    expect(own.length - new Set(own.map(([, h]) => h)).size).toBe(0);
  });
});
