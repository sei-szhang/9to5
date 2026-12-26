import { describe, expect, it } from "vitest";
import type { GeometryDescription } from "../world";
import { PROP_TILE_M, PROP_TILE_MIN, propTiles } from "./prop-tiles";

type Prop = GeometryDescription["props"][number];

const chair = (x: number, z: number): Prop =>
  ({ kind: "chair", position: [x, z], rotationY: 0, roomId: "r" }) as unknown as Prop;

describe("prop tiles", () => {
  it("keeps a small floor in one mesh per kind", () => {
    const few = Array.from({ length: PROP_TILE_MIN }, (_, i) => chair(i * 5, 0));
    expect(propTiles(few)).toHaveLength(1);
  });

  it("splits a big floor by tile, keeping every prop once", () => {
    const many: Prop[] = [];
    for (let x = 0; x < 20; x += 1) for (let z = 0; z < 20; z += 1) many.push(chair(x * 6, z * 6));
    const tiles = propTiles(many);
    expect(tiles.length).toBeGreaterThan(20);
    expect(tiles.flatMap((t) => t.list)).toHaveLength(400);
    for (const { list } of tiles) {
      const xs = list.map((p) => p.position[0]);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(PROP_TILE_M);
    }
  });
});
