import { describe, expect, it } from "vitest";
import { polygonArea } from "../../src/core";
import { createDraft, fillRoom, isRefusal, newFloor } from "../../src/editor";

const wall = (id: string, a: [number, number], b: [number, number]) => ({
  id,
  origin: "manual" as const,
  confidence: 1,
  a,
  b,
  thicknessPx: 4,
  kind: "interior" as const,
});

describe("click-to-fill a missed room (issue #2 feedback 4)", () => {
  // A 200×100 room at (100,100); its bottom wall has a 30 px gap (a missed door) onto open floor.
  const d0 = createDraft("b1", "Test", "2026-12-16T00:00:00.000Z");
  const floor = {
    ...newFloor(d0, "f1", { imageHash: "sha256:x", widthPx: 600, heightPx: 400 }),
    walls: [
      wall("w1", [100, 100], [300, 100]),
      wall("w2", [300, 100], [300, 200]),
      wall("w3", [100, 200], [100, 100]),
      wall("w4", [100, 200], [185, 200]),
      wall("w5", [215, 200], [300, 200]),
    ],
  };

  it("fills the walled area, bridging the door gap", () => {
    const edit = fillRoom(floor, [150, 150]);
    expect(isRefusal(edit)).toBe(false);
    if (isRefusal(edit) || edit.type !== "insert") return;
    const room = edit.items[0]?.element as { polygon: [number, number][] };
    const area = polygonArea(room.polygon);
    expect(area).toBeGreaterThan(200 * 100 * 0.85);
    expect(area).toBeLessThan(200 * 100 * 1.15);
  });

  it("refuses an area open to the plan's edge", () => {
    expect(isRefusal(fillRoom(floor, [450, 300]))).toBe(true);
  });
});
