import { describe, expect, it } from "vitest";
import { createDraft, newFloor, repairDoors, type BuildingDraft } from "../../src/editor";

const wall = {
  id: "w1",
  origin: "manual" as const,
  confidence: 1,
  a: [0, 100] as [number, number],
  b: [400, 100] as [number, number],
  thicknessPx: 4,
  kind: "interior" as const,
};
const door = (id: string, center: [number, number], host = "w1") => ({
  id,
  origin: "auto" as const,
  confidence: 0.8,
  kind: "single" as const,
  center,
  widthPx: 30,
  wallAngleRad: 0,
  swingSide: 1 as const,
  hostWallIds: [host],
  leadsOutside: false,
});

describe("door repair before save (issue #2 feedback 6)", () => {
  it("moves an off-wall door onto its wall, removes one with no wall nearby, keeps good ones", () => {
    const d0 = createDraft("b1", "Test", "2026-12-16T00:00:00.000Z");
    const floor = {
      ...newFloor(d0, "f1", { imageHash: "sha256:x", widthPx: 400, heightPx: 300 }),
      walls: [wall],
      doors: [door("ok", [200, 101]), door("off", [100, 118]), door("lost", [100, 250], "gone")],
    };
    const draft: BuildingDraft = { ...d0, floors: [floor] };
    const r = repairDoors(draft);
    expect([r.moved, r.removed]).toEqual([1, 1]);
    const doors = r.floors[0]?.doors ?? [];
    expect(doors.map((d) => d.id)).toEqual(["ok", "off"]);
    expect(doors[1]?.center).toEqual([100, 100]);
    expect(repairDoors({ ...draft, floors: r.floors })).toMatchObject({ moved: 0, removed: 0 });
  });
});
