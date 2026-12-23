import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { BOTTOMS, FACES, lookParams, MOODS, resolveLook, TOPS } from "../core";
import { Character } from "./character";
import { buildFigure } from "./figure";

const meshes = (root: THREE.Object3D): THREE.Mesh[] => {
  const out: THREE.Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) out.push(o as THREE.Mesh);
  });
  return out;
};

describe("figure", () => {
  it("builds every clothing kind and face as six meshes, about 1.75 m tall", () => {
    for (const top of TOPS)
      for (const bottom of BOTTOMS)
        for (const face of FACES)
          for (const hair of [true, false]) {
            const figure = buildFigure(lookParams(resolveLook({ top, bottom, face, hair })));
            const group = new THREE.Group().add(...figure.parts);
            group.updateMatrixWorld(true);
            const size = new THREE.Box3().setFromObject(group);
            expect(meshes(group)).toHaveLength(6);
            expect(size.min.y).toBeCloseTo(0, 1);
            expect(size.max.y).toBeGreaterThan(1.7);
            expect(size.max.y).toBeLessThan(1.82);
          }
  });

  it("keeps the torso at hip height while idle and lifts it while walking", () => {
    const character = new Character(undefined, "#2f80ed");
    const torso = character.root.getObjectByName("torso")!;
    character.update(0, 0, 0, 0, { state: "idle", phase: 0 }, 0.1);
    const rest = torso.position.y;
    character.update(0, 0, 0, 0, { state: "walk", phase: 0 }, 0.1);
    expect(torso.position.y).toBeCloseTo(rest + 0.03, 5);
    character.dispose();
  });
});

describe("the player's face (SCR-1470)", () => {
  it("redraws the head for each mood and keeps six meshes", () => {
    const figure = buildFigure(lookParams(resolveLook({})), "neutral");
    const head = figure.parts[1] as THREE.Mesh;
    const counts = MOODS.map((mood) => {
      figure.setMood(mood);
      expect(figure.parts).toHaveLength(6);
      return head.geometry.getAttribute("position").count;
    });
    expect(new Set(counts).size).toBe(MOODS.length);
  });
});
