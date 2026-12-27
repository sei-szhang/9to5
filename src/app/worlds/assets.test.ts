import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { glbProblem } from "../../workweek";

const GLB_DIR = "content/tutorial/full-world-test/lib/assets/";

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
});
