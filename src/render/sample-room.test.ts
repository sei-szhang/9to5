import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { sampleRoom } from "./sample-room";

const colorsOf = (root: THREE.Object3D): string[] => {
  const out: string[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshLambertMaterial)
      out.push(`#${o.material.color.getHexString()}`);
  });
  return out;
};

describe("sample room", () => {
  it("paints its floor and walls, and nothing else", () => {
    const room = sampleRoom();
    const before = colorsOf(room.root);
    room.paint({ floor: "#123456", wall: "#abcdef" });
    const after = colorsOf(room.root);
    const changed = after.filter((c, i) => c !== before[i]);
    expect(changed).toEqual(["#123456", "#abcdef", "#abcdef"]);
    room.dispose();
  });
});
