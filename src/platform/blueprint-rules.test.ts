import { describe, expect, it } from "vitest";
import { compareBlueprintNames, isBlueprintImageName } from "./blueprint-rules";

describe("blueprint folder rules", () => {
  it("accepts PNG, WebP and JPEG in any letter case", () => {
    for (const name of ["a.png", "B.WEBP", "c.jpg", "d.JPEG"])
      expect(isBlueprintImageName(name)).toBe(true);
  });

  it("rejects other files and hidden files", () => {
    for (const name of ["notes.txt", "plan.pdf", ".hidden.png", "png", "floor.png.bak"])
      expect(isBlueprintImageName(name)).toBe(false);
  });

  it("sorts names naturally and ignores case", () => {
    const names = ["Floor10.png", "floor2.png", "floor1.png"];
    expect([...names].sort(compareBlueprintNames)).toEqual([
      "floor1.png",
      "floor2.png",
      "Floor10.png",
    ]);
  });
});
