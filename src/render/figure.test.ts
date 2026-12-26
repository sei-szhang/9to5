import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { BOTTOMS, FACES, lookParams, MOODS, resolveLook, TOPS } from "../core";
import { Character } from "./character";
import { buildLifelikeFigure } from "./styles/lifelike-figure";

describe("figure", () => {
  it("builds every clothing kind and face, a little under 2 m tall", () => {
    for (const top of TOPS)
      for (const bottom of BOTTOMS)
        for (const face of FACES)
          for (const hair of [true, false]) {
            const look = lookParams(resolveLook({ top, bottom, face, hair }));
            const figure = buildLifelikeFigure(look);
            const group = new THREE.Group().add(...figure.parts);
            group.updateMatrixWorld(true);
            const size = new THREE.Box3().setFromObject(group);
            expect(figure.limbs).toHaveLength(4);
            expect(size.min.y).toBeCloseTo(0, 1);
            expect(size.max.y).toBeGreaterThan(1.7);
            expect(size.max.y).toBeLessThan(2);
          }
  });

  it("keeps the torso at hip height and lifts the body while walking", () => {
    const character = new Character(undefined, "#2f80ed");
    const torso = character.root.getObjectByName("torso")!;
    character.update(0, 0, 0, 0, { state: "idle", phase: 0 }, 0.1);
    const rest = torso.position.y;
    character.update(0, 0, 0, 0, { state: "walk", phase: 0 }, 0.1);
    expect(torso.position.y).toBeCloseTo(rest, 5);
    expect(torso.parent?.position.y).toBeCloseTo(0.018, 5);
    character.dispose();
  });
});

describe("the player's face (SCR-1470)", () => {
  it("redraws the head for each mood", () => {
    const figure = buildLifelikeFigure(lookParams(resolveLook({})), "neutral");
    const head = figure.parts[1] as THREE.Mesh;
    const seen = MOODS.map((mood) => {
      figure.setMood(mood);
      expect(figure.parts).toHaveLength(6);
      return Array.from(head.geometry.getAttribute("position").array).join(",");
    });
    expect(new Set(seen).size).toBe(MOODS.length);
  });
});
