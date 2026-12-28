import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { STYLE_IDS } from "../core";
import { CEILING_DROP_M, ceilingMesh, showCeilings, type CeilingRoom } from "./ceiling";

/** A 6 by 4 m room whose top left corner is at `x`. */
const room = (roomId: string, x: number, floor: string): CeilingRoom => ({
  slab: {
    roomId,
    positions: Float32Array.from([x, 0, x + 6, 0, x + 6, 4, x, 4]),
    indices: Uint32Array.from([0, 1, 2, 0, 2, 3]),
  },
  floor,
  wall: "#F2F1ED",
});

const attribute = (rooms: CeilingRoom[], name: "position" | "color", noir = false): number[] => [
  ...ceilingMesh(rooms, 3, noir ? "noir" : "lifelike").geometry.getAttribute(name).array,
];

describe("ceiling (SCR-2191, SCR-2260)", () => {
  const rooms = [room("a", 0, "#B98252"), room("b", 6, "#C9CED6"), room("c", 12, "#D9D6CF")];

  it("stays inside its rooms and above head height", () => {
    const p = attribute(rooms, "position");
    for (let i = 0; i < p.length; i += 3) {
      expect(p[i]).toBeGreaterThanOrEqual(-1e-6);
      expect(p[i]).toBeLessThanOrEqual(18 + 1e-6);
      expect(p[i + 1]).toBeGreaterThanOrEqual(3 - CEILING_DROP_M);
      expect(p[i + 1]).toBeLessThanOrEqual(3 + 1e-6);
      expect(p[i + 2]).toBeGreaterThanOrEqual(-1e-6);
      expect(p[i + 2]).toBeLessThanOrEqual(4 + 1e-6);
    }
  });

  it("takes each room's floor color into its trim and looks the same every time", () => {
    const one = (floor: string): number[] => attribute([room("a", 0, floor)], "color");
    expect(one("#B98252")).not.toEqual(one("#C9CED6"));
    expect(attribute(rooms, "position")).toEqual(attribute(rooms, "position"));
  });

  it("has its own ceiling in every style, inside the room and above head height", () => {
    const seen = new Set<string>();
    for (const style of STYLE_IDS) {
      // Enough rooms of different ids to hang each style's lamps and odd pieces.
      const many = Array.from({ length: 24 }, (_, i) => room(`r${String(i)}`, 0, "#B98252"));
      for (const one of many) {
        const mesh = ceilingMesh([one], 3, style);
        mesh.geometry.computeBoundingBox();
        const { min, max } = mesh.geometry.boundingBox ?? new THREE.Box3();
        expect(Math.min(min.x, min.z, 6 - max.x, 4 - max.z)).toBeGreaterThanOrEqual(-1e-6);
        expect(min.y).toBeGreaterThanOrEqual(3 - CEILING_DROP_M);
        expect(max.y).toBeLessThanOrEqual(3 + 1e-6);
      }
      seen.add(
        JSON.stringify([...ceilingMesh(many, 3, style).geometry.getAttribute("position").array]),
      );
    }
    expect(seen.size).toBe(STYLE_IDS.length);
  });

  it("is gray in Noir", () => {
    const [r = 0, g = 0, b = 0] = new THREE.Color()
      .fromArray(attribute([room("a", 0, "#B98252")], "color", true))
      .toArray();
    expect(Math.abs(r - g)).toBeLessThan(0.02);
    expect(Math.abs(g - b)).toBeLessThan(0.02);
  });

  it("draws only the rooms it is told to, as one mesh (SCR-2320)", () => {
    const mesh = ceilingMesh(rooms, 3, "lifelike");
    const xs = (): number[] => {
      const at = mesh.geometry.getAttribute("position");
      return Array.from(mesh.geometry.getIndex()?.array ?? [], (v) => at.getX(v));
    };
    showCeilings(mesh, (id) => id === "b");
    expect(xs().length).toBeGreaterThan(0);
    expect(Math.min(...xs())).toBeGreaterThanOrEqual(6 - 1e-6);
    expect(Math.max(...xs())).toBeLessThanOrEqual(12 + 1e-6);
    showCeilings(mesh, () => true);
    expect(xs().length).toBe(mesh.geometry.getAttribute("position").count);
    showCeilings(mesh, () => false);
    expect(xs()).toEqual([]);
  });
});
