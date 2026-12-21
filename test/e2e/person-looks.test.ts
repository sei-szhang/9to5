import { describe, expect, it, vi } from "vitest";
import { FACES, HEIGHTS, SIZES, resolveLook } from "../../src/core";
import { sessionScene } from "../../src/game";
import { demoScenario } from "../helpers/demo-scenario";

vi.setConfig({ testTimeout: 30_000 });

describe("Person attributes in the Full Scenario Test", () => {
  it("gives Alice and Bob different looks", () => {
    const alice = sessionScene(demoScenario("alice"), 1, new Map())?.decor.playerLook;
    const bob = sessionScene(demoScenario("bob"), 1, new Map())?.decor.playerLook;
    expect(alice).toBeDefined();
    expect(bob).toBeDefined();
    const a = resolveLook(alice);
    const b = resolveLook(bob);
    expect(a).not.toEqual(b);
    expect(a.height).not.toBe(b.height);
    expect(a.size).not.toBe(b.size);
    expect(a.clothingColor).not.toBe(b.clothingColor);
    expect(a.hair).not.toBe(b.hair);
  });

  it("covers every height, size and face value (and hair on and off) among the coworkers", () => {
    const scene = sessionScene(demoScenario("alice"), 1, new Map());
    const looks = (scene?.decor.coworkers ?? []).map((c) => resolveLook(c.look));
    expect(new Set(looks.map((l) => l.height))).toEqual(new Set(HEIGHTS));
    expect(new Set(looks.map((l) => l.size))).toEqual(new Set(SIZES));
    expect(new Set(looks.map((l) => l.face))).toEqual(new Set(FACES));
    expect(new Set(looks.map((l) => l.hair))).toEqual(new Set([true, false]));
  });
});
