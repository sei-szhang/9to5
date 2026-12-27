import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { lookParams, resolveLook, STYLE_IDS } from "../../core";
import { AIR, Effects } from "./effects";
import { applyStride, GAITS } from "./gait";
import { buildLifelikeFigure } from "./lifelike-figure";

const walker = { x: 0, y: 0, z: 0, moving: true };

describe("walking by style (SCR-1891)", () => {
  it("bends the leg that comes forward and rests straight", () => {
    const figure = buildLifelikeFigure(lookParams(resolveLook(undefined)));
    const body = new THREE.Group();
    body.userData.size = new THREE.Vector3(1.1, 0.9, 1.1);
    applyStride(figure, body, GAITS.lifelike.stride(0, false, 0), 0);
    const legs = figure.limbs.filter((l) => !l.arm);
    const bends = legs.map((l) => l.joint?.rotation.z ?? 0);
    expect(Math.min(...bends)).toBeLessThan(-0.5);
    expect(Math.max(...bends)).toBeCloseTo(0);
    applyStride(figure, body, undefined, 0);
    expect(figure.limbs.every((l) => l.pivot.rotation.z === 0 && l.joint?.rotation.z === 0)).toBe(
      true,
    );
    // Their own build survives the pose.
    expect(body.scale.toArray()).toEqual([1.1, 0.9, 1.1]);
  });

  it("gives every style its own walk", () => {
    const poses = STYLE_IDS.map((id) => JSON.stringify(GAITS[id].stride(1, false, 1)));
    expect(new Set(poses).size).toBe(STYLE_IDS.length);
  });
});

describe("particles by style (SCR-1891)", () => {
  it.each(STYLE_IDS)("%s leaves something in the air that fades away", (id) => {
    const effects = new Effects(AIR[id], () => 0.5);
    for (let i = 0; i < 30; i += 1) effects.tick(0.05, walker);
    expect(effects.live).toBeGreaterThan(0);
    expect(effects.live).toBeLessThanOrEqual(48);
    for (let i = 0; i < 100; i += 1) effects.tick(0.1, { ...walker, moving: false });
    // Only what hangs around a standing player is left.
    if (!AIR[id].ambient) expect(effects.live).toBe(0);
    effects.dispose();
  });
});
