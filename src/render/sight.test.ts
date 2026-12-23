import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import type { WallPiece, WindowPlacement } from "../world";
import { FurnishingLayer } from "./furnishings";
import { boxBatch, WallMesh } from "./meshes";
import { seesFigure, type SightScene } from "./sight";

/** A wall along x at z = 0 with a doorway from x = 4 to 5 and a window around x = 2. */
const piece = (from: number, to: number): WallPiece => ({
  a: [from, 0],
  b: [to, 0],
  thickness: 0.2,
  height: 3,
  exterior: false,
  extendA: false,
  extendB: false,
  sides: [undefined, undefined],
});
const windows: WindowPlacement[] = [
  {
    id: "w",
    roomId: "r",
    source: "manual",
    center: [2, 0],
    width: 1.2,
    height: 0.9,
    sill: 1,
    thickness: 0.2,
    rotationY: 0,
    pieceIndex: 0,
  },
];
const lintel = boxBatch(
  [{ position: [4.5, 2.1, 0], size: [1, 0.9, 0.2], rotationY: 0 }],
  "#ffffff",
  0,
);
const door = boxBatch(
  [{ position: [4.5, 0, 0], size: [1, 2.05, 0.05], rotationY: 0 }],
  "#ffffff",
  0,
);
const walls = new WallMesh([piece(0, 4), piece(5, 9)], 0, 0.9, undefined, windows);
const scene = (boxes: (THREE.InstancedMesh | undefined)[]): SightScene => ({
  walls,
  windows,
  boxes: boxes.filter((b) => b !== undefined),
  elevation: 0,
});
/** Eye height, 2 m in front of the wall. */
const eye = (x: number): THREE.Vector3 => new THREE.Vector3(x, 1.6, 2);

describe("first-person sight (SCR-630)", () => {
  it("is blocked by a wall and open in the same room", () => {
    expect(seesFigure(scene([lintel]), eye(7), 7, -2)).toBe(false);
    expect(seesFigure(scene([lintel]), eye(7), 7, 1)).toBe(true);
  });

  it("goes through a window and an open doorway, not a closed door", () => {
    expect(seesFigure(scene([lintel]), eye(2), 2, -2)).toBe(true);
    expect(seesFigure(scene([lintel]), eye(4.5), 4.5, -2)).toBe(true);
    expect(seesFigure(scene([lintel, door]), eye(4.5), 4.5, -2)).toBe(false);
  });

  describe("the colleague's labels", () => {
    beforeAll(() => {
      // Labels are canvases; without a 2D context they are drawn empty, which is enough here.
      vi.stubGlobal("document", { createElement: () => ({ getContext: () => null }) });
    });
    afterAll(() => {
      vi.unstubAllGlobals();
    });

    it("hide while they are out of sight and come back", async () => {
      const layer = new FurnishingLayer();
      await layer.setDecor({
        finishes: undefined,
        assets: new Map(),
        furnishings: [],
        colleagues: [
          {
            id: "c",
            floorId: "f",
            roomId: "r",
            position: [7, -2],
            facing: 0,
            name: "C",
            personality: { label: "calm", color: "#ffffff" },
          },
        ],
      });
      layer.show("f", 0);
      layer.setSpeech("c", "Hi");
      const labels = (): boolean[] =>
        layer.group.children.filter((o) => o instanceof THREE.Sprite).map((o) => o.visible);
      // Label, quest mark (none here) and speech bubble.
      expect(labels()).toEqual([true, false, true]);
      layer.setSight(() => false);
      expect(labels()).toEqual([false, false, false]);
      layer.setSpeech("c", "Still here");
      expect(labels()).toEqual([false, false, false]);
      layer.setSight(undefined);
      expect(labels()).toEqual([true, false, true]);
      layer.dispose();
    });
  });
});
