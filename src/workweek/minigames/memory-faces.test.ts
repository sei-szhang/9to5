import { describe, expect, it } from "vitest";
import { Rng } from "../../core";
import { memoryFaces, memoryFacesProblem } from "./rules";
import type { MemoryFace } from "./types";

const coworkers = ["Ada Reed", "Ben Holt", "Cy Vale", "Dee Marsh", "Eli Stone"].map((name, i) => ({
  id: name.split(" ")[0]?.toLowerCase() ?? "",
  name,
  person: { clothingColor: `#00000${String(i)}` },
}));
const level = (people?: readonly MemoryFace[]) => ({
  id: "faces",
  difficulty: "easy" as const,
  seconds: 30,
  ...(people ? { people } : {}),
});
const visitors: readonly MemoryFace[] = [
  { personId: "dee" },
  { name: "Mr. Pym", person: { hair: false } },
  { name: "Ms. Osgood" },
  { personId: "ada" },
];

describe("Meeting Memory faces (SCR-711)", () => {
  it("shows the four faces the level names, whatever the seed", () => {
    for (const seed of [1, 2, 3])
      expect(memoryFaces(level(visitors), coworkers, new Rng(seed))).toEqual([
        { label: "Dee", look: { clothingColor: "#000003" } },
        { label: "Mr. Pym", look: { hair: false } },
        { label: "Ms. Osgood", look: undefined },
        { label: "Ada", look: { clothingColor: "#000000" } },
      ]);
  });

  it("draws four different coworkers when the level names none", () => {
    const labels = memoryFaces(level(), coworkers, new Rng(5)).map((f) => f?.label);
    expect(new Set(labels).size).toBe(4);
  });

  it("reports an unknown person and two faces with one name", () => {
    expect(memoryFacesProblem(level(), coworkers)).toBeUndefined();
    expect(memoryFacesProblem(level(visitors), coworkers)).toBeUndefined();
    expect(
      memoryFacesProblem(level([...visitors.slice(0, 3), { personId: "zed" }]), coworkers),
    ).toBe('Unknown person "zed".');
    expect(memoryFacesProblem(level([...visitors.slice(0, 3), { name: "Dee" }]), coworkers)).toBe(
      "Two faces have the same name.",
    );
  });
});
