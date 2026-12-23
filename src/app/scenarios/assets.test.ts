import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { glbProblem } from "../../workweek";
import { assetDirOf, assetPathFor } from "./AssetsTab";

const GLB_DIR = "content/test/full-scenario-test/lib/assets/";

describe("Library assets (SCR-102)", () => {
  it("accepts a real GLB and refuses other bytes", () => {
    const name = readdirSync(GLB_DIR).find((n) => n.endsWith(".glb")) ?? "";
    const bytes = new Uint8Array(readFileSync(`${GLB_DIR}${name}`));
    expect(glbProblem(bytes)).toBeUndefined();
    expect(glbProblem(new TextEncoder().encode("hello, not a model"))).toBe(
      "is not a valid GLB file",
    );
    expect(glbProblem(new Uint8Array())).toBe("is not a valid GLB file");
  });

  it("puts new files where the existing ones are, with a safe lower-case name", () => {
    expect(assetDirOf(["lib/assets/chair.glb"])).toBe("lib/assets/");
    expect(assetDirOf(["models/x.glb"])).toBe("models/");
    expect(assetDirOf([])).toBe("lib/assets/");
    expect(assetPathFor("lib/assets/", "My Desk (v2).GLB")).toBe("lib/assets/my-desk-v2-.glb");
  });
});
