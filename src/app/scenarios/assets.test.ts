import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assetDirOf, assetPathFor, glbProblem } from "./AssetsTab";

const GLB_DIR = "content/preset/full-scenario-test/lib/assets/";

describe("Library assets (SCR-102)", () => {
  it("accepts a real GLB and refuses other bytes", () => {
    const name = readdirSync(GLB_DIR).find((n) => n.endsWith(".glb")) ?? "";
    const bytes = new Uint8Array(readFileSync(`${GLB_DIR}${name}`));
    expect(glbProblem(name, bytes)).toBeUndefined();
    expect(glbProblem("notes.glb", new TextEncoder().encode("hello, not a model"))).toMatch(
      /not a valid GLB/,
    );
    expect(glbProblem("empty.glb", new Uint8Array())).toMatch(/not a valid GLB/);
  });

  it("puts new files where the existing ones are, with a safe lower-case name", () => {
    expect(assetDirOf(["lib/assets/chair.glb"])).toBe("lib/assets/");
    expect(assetDirOf(["models/x.glb"])).toBe("models/");
    expect(assetDirOf([])).toBe("lib/assets/");
    expect(assetPathFor("lib/assets/", "My Desk (v2).GLB")).toBe("lib/assets/my-desk-v2-.glb");
  });
});
