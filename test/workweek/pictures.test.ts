import { describe, expect, it } from "vitest";
import { placePictures, type PictureSpec, type WindowPlacement } from "../../src/world";

const room = {
  id: "r",
  type: "office",
  polygon: [
    [0, 0],
    [6, 0],
    [6, 4],
    [0, 4],
  ] as const,
};
/** The room's north wall, split by a door from x = 4 to 5. */
const wall = (from: number, to: number) => ({
  a: [from, 0] as const,
  b: [to, 0] as const,
  thickness: 0.2,
  height: 3,
  exterior: true,
});
const walls = [wall(0, 4), wall(5, 6)];
const at = (offsetM: number, more: Partial<PictureSpec> = {}): PictureSpec => ({
  id: "p",
  floorId: "f",
  spaceId: "r",
  on: "wall",
  side: "north",
  offsetM,
  ...more,
});
const place = (pictures: PictureSpec[], windows: WindowPlacement[] = []) =>
  placePictures(walls as never, [room], windows, pictures, 3);

describe("placing pictures (SCR-550)", () => {
  it("hangs on the room's face of the wall, looking in", () => {
    const [p] = place([at(2)]).placements;
    expect(p?.center[0]).toBeCloseTo(2);
    expect(p?.center[1]).toBeGreaterThan(0.1);
    expect(p?.rotationY).toBeCloseTo(0);
    expect(p?.stand[1]).toBeGreaterThan(p?.center[1] ?? 9);
  });

  it("refuses a door, a window, another picture and a wall too low", () => {
    const message = (pictures: PictureSpec[], windows: WindowPlacement[] = []) =>
      place(pictures, windows).problems[0]?.message;
    expect(message([at(4)])).toContain("door");
    const window = {
      id: "w",
      roomId: "r",
      pieceIndex: 0,
      center: [2, 0],
      width: 1.2,
      height: 0.9,
      sill: 1,
    } as unknown as WindowPlacement;
    expect(message([at(2)], [window])).toContain("window");
    expect(message([at(2), at(2.5, { id: "q" })])).toContain('picture "p"');
    expect(message([at(2, { bottomM: 2.5 })])).toContain("higher");
  });

  it("keeps a floor picture inside its room", () => {
    const floor: PictureSpec = { id: "rug", floorId: "f", spaceId: "r", on: "floor" };
    expect(place([floor]).placements[0]?.center).toEqual([3, 2]);
    expect(place([{ ...floor, atPct: [99, 50] }]).problems).toHaveLength(1);
  });
});
