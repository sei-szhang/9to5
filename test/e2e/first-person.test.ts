import { describe, expect, it, vi } from "vitest";
import type { Vec2 } from "../../src/core";
import { FIRST_PERSON_CONFIG, planVector } from "../../src/game/first-person";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

// Building the demo world is slow on a busy CI runner (issue #112): allow 30 s a test.
vi.setConfig({ testTimeout: 30_000 });

const FLOOR = "f1-floor";
const ROOM = "f1-kitchen";
/** These walks were tuned from the east office, which is variant Bob's start room (SCR-050). */
const START = "bob";

/** Wraps an angle into (−π, π]. */
function wrap(a: number): number {
  const t = (((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return t === 0 ? Math.PI : t - Math.PI;
}

/** A heading with open floor for `clear` meters ahead, behind and to both sides of `p`. */
function openHeading(g: Playtest, p: Vec2, clear = 1.6): number {
  const grid = g.sim.model.grid;
  for (let k = 0; k < 16; k += 1) {
    const h = (k / 16) * 2 * Math.PI;
    const ok = [0, Math.PI / 2, Math.PI, -Math.PI / 2].every((turn) => {
      const d = planVector(h + turn);
      for (let s = 0.2; s <= clear; s += 0.2)
        if (!grid.isOpenAt([p[0] + d[0] * s, p[1] + d[1] * s])) return false;
      return true;
    });
    if (ok) return h;
  }
  throw new Error("No open heading near the room's interior point.");
}

/** Walks into the test room and turns on first person, facing open floor. */
function inRoom(): { g: Playtest; heading: number } {
  const g = new Playtest(demoScenario(START));
  expect(g.walkToRoom(FLOOR, ROOM)).toBe(true);
  g.setFirstPerson(true);
  const heading = openHeading(g, g.position());
  const fp = g.fp;
  if (!fp) throw new Error("First person did not turn on.");
  fp.heading = heading;
  return { g, heading };
}

function moved(from: Vec2, to: Vec2): Vec2 {
  return [to[0] - from[0], to[1] - from[1]];
}

describe("First-person mode (SCR-049)", () => {
  it("starts facing where the body faces", () => {
    const g = new Playtest(demoScenario(START));
    const facing = g.sim.playerTransform().facing;
    g.setFirstPerson(true);
    expect(g.fp?.heading).toBeCloseTo(wrap(facing), 9);
    g.setFirstPerson(false);
    expect(g.fp).toBeUndefined();
  });

  it("A and D turn in place; W walks forward along the heading", () => {
    const { g, heading } = inRoom();
    const start = g.position();
    g.holdFirstPerson({ turn: -1 }, 0.5); // A
    expect(g.fp?.heading).toBeCloseTo(wrap(heading - FIRST_PERSON_CONFIG.turnRadPerS * 0.5), 6);
    expect(Math.hypot(...moved(start, g.position()))).toBeLessThan(0.05);
    g.holdFirstPerson({ turn: 1 }, 0.5); // D turns back
    expect(g.fp?.heading).toBeCloseTo(heading, 6);

    const before = g.position();
    g.holdFirstPerson({ forward: 1 }, 0.3); // W
    const d = moved(before, g.position());
    const len = Math.hypot(...d);
    expect(len).toBeGreaterThan(0.3);
    const f = planVector(heading);
    expect((d[0] * f[0] + d[1] * f[1]) / len).toBeGreaterThan(0.95);
    // The body now faces the heading.
    expect(Math.abs(wrap(g.sim.playerTransform().facing - heading))).toBeLessThan(0.2);
  });

  it("Q and E strafe sideways without turning", () => {
    const { g, heading } = inRoom();
    const before = g.position();
    g.holdFirstPerson({ strafe: 1 }, 0.3); // E: step right
    const d = moved(before, g.position());
    const len = Math.hypot(...d);
    expect(len).toBeGreaterThan(0.3);
    const right = planVector(heading + Math.PI / 2);
    expect((d[0] * right[0] + d[1] * right[1]) / len).toBeGreaterThan(0.95);
    expect(g.fp?.heading).toBeCloseTo(heading, 9);
    g.step(30); // come to a stop
    const mid = g.position();
    g.holdFirstPerson({ strafe: -1 }, 0.3); // Q: step left
    const e = moved(mid, g.position());
    expect((e[0] * right[0] + e[1] * right[1]) / Math.hypot(...e)).toBeLessThan(-0.95);
  });

  it("looking around turns the body and the chat cone; pitch eases back and reset levels it", () => {
    const { g, heading } = inRoom();
    const fp = g.fp;
    if (!fp) throw new Error("no view");
    fp.look(200, -100);
    expect(wrap(fp.heading - heading)).toBeGreaterThan(0.5);
    expect(fp.lookYaw).toBe(0);
    expect(fp.lookPitch).toBeGreaterThan(0.2);
    // Standing still: the body follows the view, so the chat cone faces where we look.
    g.holdFirstPerson({}, 0.2);
    expect(wrap(g.sim.playerTransform().facing - fp.heading)).toBeCloseTo(0, 6);
    expect(fp.lookPitch).toBeGreaterThan(0.2);
    // Walking eases the pitch back.
    const pitch = fp.lookPitch;
    g.holdFirstPerson({ forward: 1 }, 0.3);
    expect(fp.lookPitch).toBeLessThan(pitch);
    fp.reset();
    expect([fp.lookYaw, fp.lookPitch]).toEqual([0, 0]);
  });

  it("switches while walking: a click-walk keeps going and the view follows the body", () => {
    const g = new Playtest(demoScenario(START));
    const room = g.models.get(FLOOR).rooms.find((r) => r.id === ROOM);
    if (!room?.interiorPoint) throw new Error("no kitchen");
    g.startWalk(room.interiorPoint);
    g.step(15);
    g.setFirstPerson(true);
    for (let i = 0; i < 30; i += 1) {
      g.stepFirstPerson({ forward: 0, strafe: 0, turn: 0 }, 1 / 30);
      g.step();
    }
    const fp = g.fp;
    if (!fp) throw new Error("no view");
    expect(g.sim.entities.path.has(g.sim.player)).toBe(true);
    expect(Math.abs(wrap(fp.heading - g.sim.playerTransform().facing))).toBeLessThan(0.3);
    g.setFirstPerson(false);
    expect(g.walkToRoom(FLOOR, ROOM)).toBe(true);
  });
});
