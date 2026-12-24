import { describe, expect, it } from "vitest";
import type { FloorModel } from "../world";
import { floorStatus } from "./access-map";
import { Discovery, markerAt, type DiscoveryState, type MapMarker } from "./discovery";

const markers: MapMarker[] = [
  {
    id: "pc",
    floorId: "f1",
    roomId: "a",
    position: [1, 1],
    kind: "computer",
    label: "Your computer",
  },
  { id: "p1", floorId: "f1", roomId: "b", position: [5, 5], kind: "person", label: "Devon Hale" },
  { id: "p2", floorId: "f2", roomId: "a", position: [2, 2], kind: "person", label: "Sam" },
];

describe("Discovery", () => {
  it("shows markers only for discovered rooms on the floor", () => {
    const d = new Discovery();
    expect(d.visible(markers, "f1")).toEqual([]);
    expect(d.discover("f1", ["a"])).toBe(true);
    expect(d.discover("f1", ["a"])).toBe(false);
    expect(d.visible(markers, "f1").map((m) => m.id)).toEqual(["pc"]);
    expect(d.visible(markers, "f2")).toEqual([]);
  });

  it("knows every floor and room of a building with no run", () => {
    const d = new Discovery();
    const room = (id: string) => ({ id }) as FloorModel["rooms"][number];
    d.knowAll([
      { floorId: "f1", rooms: [room("a"), room("b")] },
      { floorId: "f2", rooms: [room("a")] },
    ]);
    expect(d.visitedFloor("f2")).toBe(true);
    expect(d.visible(markers, "f1").map((m) => m.id)).toEqual(["pc", "p1"]);
    expect(floorStatus(d, undefined, "f2")).toBe("unlocked");
  });

  it("round-trips through JSON and bumps the revision", () => {
    const d = new Discovery();
    d.discover("f1", ["b", "a"]);
    d.discover("f2", ["a"]);
    expect(d.revision).toBe(2);
    const copy = new Discovery(JSON.parse(JSON.stringify(d.toJSON())) as DiscoveryState);
    expect(copy.has("f1", "b")).toBe(true);
    expect(copy.has("f2", "b")).toBe(false);
    expect(copy.toJSON()).toEqual(d.toJSON());
  });

  it("clear forgets every room and bumps the revision", () => {
    const d = new Discovery({ rooms: ["f1/a"] });
    d.clear();
    expect(d.has("f1", "a")).toBe(false);
    expect(d.revision).toBe(1);
  });

  it("finds the marker nearest a point", () => {
    expect(markerAt(markers, [1.2, 1], 0.5)?.id).toBe("pc");
    expect(markerAt(markers, [3, 3], 0.5)).toBeUndefined();
  });
});
