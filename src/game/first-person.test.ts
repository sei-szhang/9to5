import { describe, expect, it } from "vitest";
import {
  easeToward,
  FIRST_PERSON_CONFIG,
  FirstPersonView,
  inViewCone,
  NO_FIRST_PERSON_INPUT,
} from "./first-person";
import { applyKey, firstPersonInput, noKeys } from "./input";

const STILL = { moving: false, facing: 0 };

describe("first-person view (SCR-049)", () => {
  it("eases exponentially and frame-rate independently", () => {
    expect(easeToward(1, 0, 0.5, 0)).toBe(1);
    expect(easeToward(1, 0, 0.5, 0.5)).toBeCloseTo(Math.exp(-1), 9);
    let a = 1;
    for (let i = 0; i < 10; i += 1) a = easeToward(a, 0, 0.5, 0.05);
    expect(a).toBeCloseTo(easeToward(1, 0, 0.5, 0.5), 9);
    expect(easeToward(1, 0, 0, 0.1)).toBe(0);
  });

  it("turns right for positive turn input and moves along the heading", () => {
    const v = new FirstPersonView(0);
    v.update(0.5, { forward: 0, strafe: 0, turn: 1 }, STILL);
    expect(v.heading).toBeCloseTo(FIRST_PERSON_CONFIG.turnRadPerS * 0.5, 9);
    const fwd = new FirstPersonView(Math.PI / 2).moveDir({ forward: 1, strafe: 0, turn: 0 });
    expect(fwd[0]).toBeCloseTo(0, 9);
    expect(fwd[1]).toBeCloseTo(1, 9);
    // Strafing right while facing +x goes +z (right as seen from above).
    const right = new FirstPersonView(0).moveDir({ forward: 0, strafe: 1, turn: 0 });
    expect(right[0]).toBeCloseTo(0, 9);
    expect(right[1]).toBeCloseTo(1, 9);
    const diag = new FirstPersonView(0).moveDir({ forward: 1, strafe: -1, turn: 0 });
    expect(Math.hypot(...diag)).toBeCloseTo(1, 9);
    expect(new FirstPersonView(0).moveDir(NO_FIRST_PERSON_INPUT)).toEqual([0, 0]);
  });

  it("keeps the look-around while standing still and eases it back while moving", () => {
    const v = new FirstPersonView(0);
    v.look(100, -50);
    const [yaw, pitch] = [v.lookYaw, v.lookPitch];
    expect(yaw).toBeCloseTo(100 * FIRST_PERSON_CONFIG.lookRadPerPx, 9);
    expect(pitch).toBeCloseTo(50 * FIRST_PERSON_CONFIG.lookRadPerPx, 9);
    v.update(1, NO_FIRST_PERSON_INPUT, STILL);
    expect([v.lookYaw, v.lookPitch]).toEqual([yaw, pitch]);
    const tc = FIRST_PERSON_CONFIG.easeBackTimeConstant;
    v.update(tc, NO_FIRST_PERSON_INPUT, { moving: true, facing: 0 });
    expect(v.lookYaw).toBeCloseTo(yaw * Math.exp(-1), 9);
    expect(v.lookPitch).toBeCloseTo(pitch * Math.exp(-1), 9);
    // Slowly: still most of the way off after a short step.
    const w = new FirstPersonView(0);
    w.look(100, 0);
    w.update(0.1, { forward: 1, strafe: 0, turn: 0 }, STILL);
    expect(w.lookYaw).toBeGreaterThan(0.8 * 100 * FIRST_PERSON_CONFIG.lookRadPerPx);
    for (let i = 0; i < 300; i += 1)
      w.update(1 / 30, NO_FIRST_PERSON_INPUT, { moving: true, facing: 0 });
    expect(w.lookYaw).toBe(0);
  });

  it("does not ease back while the right button is held", () => {
    const v = new FirstPersonView(0);
    v.look(100, 0);
    v.looking = true;
    v.update(1, { forward: 1, strafe: 0, turn: 0 }, STILL);
    expect(v.lookYaw).toBeCloseTo(100 * FIRST_PERSON_CONFIG.lookRadPerPx, 9);
  });

  it("clamps pitch and resets to straight ahead, level", () => {
    const v = new FirstPersonView(0);
    v.look(0, -100000);
    expect(v.lookPitch).toBeCloseTo(FIRST_PERSON_CONFIG.maxPitchRad, 9);
    v.look(300, 0);
    v.reset();
    expect([v.lookYaw, v.lookPitch]).toEqual([0, 0]);
    expect(v.viewYaw()).toBe(v.heading);
  });

  it("follows the body's facing while click-walking, but not while steering", () => {
    const v = new FirstPersonView(0);
    for (let i = 0; i < 60; i += 1)
      v.update(1 / 30, NO_FIRST_PERSON_INPUT, { moving: true, facing: 1 });
    expect(v.heading).toBeCloseTo(1, 2);
    const s = new FirstPersonView(0);
    s.update(1, { forward: -1, strafe: 0, turn: 0 }, { moving: true, facing: Math.PI });
    expect(s.heading).toBe(0);
  });

  it("tests points against the frontal view cone", () => {
    const half = Math.PI / 4;
    expect(inViewCone([0, 0], 0, [2, 0], half, 4)).toBe(true);
    expect(inViewCone([0, 0], 0, [2, 1.9], half, 4)).toBe(true);
    expect(inViewCone([0, 0], 0, [2, 2.1], half, 4)).toBe(false);
    expect(inViewCone([0, 0], 0, [-2, 0], half, 4)).toBe(false);
    expect(inViewCone([0, 0], 0, [5, 0], half, 4)).toBe(false);
    expect(inViewCone([0, 0], Math.PI, [-1, 0.1], half, 4)).toBe(true);
  });
});

describe("first-person keys (SCR-049)", () => {
  it("Q/E strafe only in first person; A/D turn; the joystick adds in", () => {
    const keys = noKeys();
    expect(applyKey(keys, "KeyQ", true)).toBe(false);
    expect(keys.strafeLeft).toBe(false);
    expect(applyKey(keys, "KeyE", true, true)).toBe(true);
    expect(applyKey(keys, "KeyA", true, true)).toBe(true);
    applyKey(keys, "KeyW", true, true);
    expect(firstPersonInput(keys)).toEqual({ forward: 1, strafe: 1, turn: -1 });
    expect(firstPersonInput(keys, [0.5, 0.5])).toEqual({ forward: 1, strafe: 1, turn: -0.5 });
    applyKey(keys, "KeyE", false);
    expect(keys.strafeRight).toBe(false);
  });
});
