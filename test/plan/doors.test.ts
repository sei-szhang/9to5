import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { distanceToSegment, type Vec2 } from "../../src/core";
import { compileBlueprint, validateBlueprintText } from "../../src/plan";
import { createSimulation, DOOR_CONFIG, routeCrosses, type Simulation } from "../../src/sim";
import { FloorModelCache } from "../../src/world";

/** Doors you open and close, elevator doors, labels and walls on the schema example (SCR-031). */
const plan = validateBlueprintText(
  readFileSync("docs/blueprint-spec/schema-example.json", "utf8"),
).plan!;
const spec = {
  ...compileBlueprint(plan, { now: "2026-12-19T00:00:00.000Z", appVersion: "test" }),
  worldScale: 1,
};

function sim(at: Vec2, floorId = "f1-floor"): Simulation {
  return createSimulation(spec, new FloorModelCache(spec), {
    seed: 1,
    spawn: { floorId, position: at, facing: 0, source: "spawn-marker", startDeskIndex: undefined },
  });
}

/** Walks with the keyboard toward +y for `seconds`; returns the end position. */
function walkSouth(s: Simulation, seconds: number): Vec2 {
  for (let i = 0; i < seconds * s.config.tickHz; i += 1)
    s.step([{ t: "MoveDir", tick: s.tick, dir: [0, 1], hurry: true }]);
  return s.playerTransform().pos;
}

function stand(s: Simulation, ticks = 30): void {
  s.step([{ t: "MoveDir", tick: s.tick, dir: [0, 0], hurry: true }]);
  for (let i = 0; i < ticks; i += 1) s.step([]);
}

describe("automatic doors (SCR-034)", () => {
  const door = "f1-door-107";

  it("start closed and block", () => {
    const s = sim([15, 5.3]);
    expect(s.doors.isOpen("f1-floor", door)).toBe(false);
    expect(walkSouth(s, 0.3)[1]).toBeLessThan(7);
  });

  it("open when the player bumps into them, and let the player through", () => {
    const s = sim([15, 6]);
    walkSouth(s, 0.5);
    expect(s.doors.isOpen("f1-floor", door)).toBe(true);
    walkSouth(s, 1);
    expect(s.playerTransform().pos[1]).toBeGreaterThan(7.6);
  });

  it("stay shut when the player only walks past, by keyboard or on the way elsewhere", () => {
    // Along the wall the door is in, brushing it.
    const s = sim([13.5, 6.66]);
    for (let i = 0; i < 40; i += 1)
      s.step([{ t: "MoveDir", tick: s.tick, dir: [1, 0], hurry: true }]);
    expect(s.playerTransform().pos[0]).toBeGreaterThan(16);
    expect(s.doors.openOn("f1-floor").size).toBe(0);

    const t = sim([13.5, 6.66]);
    t.step([{ t: "MoveTo", tick: t.tick, target: [16.5, 6.66] }]);
    for (let i = 0; i < 90; i += 1) t.step([]);
    expect(t.playerTransform().pos[0]).toBeGreaterThan(16);
    expect(t.doors.openOn("f1-floor").size).toBe(0);
  });

  it("open on the way to a room behind them", () => {
    const s = sim([13.5, 6]);
    s.step([{ t: "MoveTo", tick: s.tick, target: [15, 9] }]);
    for (let i = 0; i < 150; i += 1) s.step([]);
    expect(s.doors.isOpen("f1-floor", door)).toBe(true);
    expect(s.playerTransform().pos[1]).toBeGreaterThan(8.5);
  });

  it("open for a walker only when their route goes through (SCR-830)", () => {
    const d = new FloorModelCache(spec)
      .get("f1-floor")
      .geometry.doors.find((x) => x.door.id === door)!;
    expect(routeCrosses(d, [13.5, 6.6], [[17, 6.6]], 10)).toBe(false);
    expect(
      routeCrosses(
        d,
        [13.5, 6.6],
        [
          [15, 6.6],
          [15, 8],
        ],
        10,
      ),
    ).toBe(true);
    // Too far along the route to count yet.
    expect(routeCrosses(d, [15, 3], [[15, 8]], 1.2)).toBe(false);
  });

  it("close again once the player is far enough away", () => {
    const s = sim([15, 6]);
    walkSouth(s, 0.6);
    expect(s.doors.isOpen("f1-floor", door)).toBe(true);
    // Keep walking south into the copy room, away from the door.
    for (let i = 0; i < 200 && s.doors.isOpen("f1-floor", door); i += 1) walkSouth(s, 0.1);
    const p = s.playerTransform().pos;
    expect(s.doors.isOpen("f1-floor", door)).toBe(false);
    expect(Math.hypot(p[0] - 15, p[1] - 7)).toBeGreaterThan(DOOR_CONFIG.closeDistanceM);
  });

  it("stay open while the player stands in the doorway", () => {
    const s = sim([15, 6]);
    for (let i = 0; i < 120 && s.playerTransform().pos[1] < 6.95; i += 1) walkSouth(s, 0.05);
    stand(s);
    expect(distanceToSegment(s.playerTransform().pos, [14.5, 7], [15.5, 7])).toBeLessThan(0.5);
    expect(s.doors.isOpen("f1-floor", door)).toBe(true);
  });

  it("all close when the day ends (respawn)", () => {
    const s = sim([15, 6]);
    walkSouth(s, 0.6);
    expect(s.doors.openOn("f1-floor").size).toBeGreaterThan(0);
    s.respawn({
      floorId: "f1-floor",
      position: [3, 6],
      facing: 0,
      source: "spawn-marker",
      startDeskIndex: undefined,
    });
    expect(s.doors.openOn("f1-floor").size).toBe(0);
  });

  it("elevator doors are static: no animated door, always passable, one assembly each (SCR-037)", () => {
    const model = new FloorModelCache(spec).get("f1-floor");
    expect(model.geometry.doors.some((d) => d.door.id.includes("-lift-"))).toBe(false);
    const boxes = (kind: string): number =>
      model.geometry.boxes.find((b) => b.kind === kind)?.instances.length ?? 0;
    expect(boxes("elevator-frame")).toBe(3);
    expect(boxes("elevator-panel")).toBe(2);
    const s = sim([13, 3]);
    s.respawn({
      floorId: "f1-floor",
      position: [13, 2],
      facing: 0,
      source: "spawn-marker",
      startDeskIndex: undefined,
    });
    for (let i = 0; i < 60; i += 1) s.step([]);
    expect(s.doors.openOn("f1-floor").has("f1-lift-door")).toBe(false);
  });
});

describe("walls and labels", () => {
  const g = new FloorModelCache(spec).get("f1-floor").geometry;

  it("does not extend wall ends at door gaps (no overlap with lintels)", () => {
    const door = g.doors.find((d) => d.door.id === "f1-door-107")!.door;
    const atGap = g.walls.filter(
      (w) =>
        Math.min(
          Math.hypot(w.a[0] - door.center[0], w.a[1] - door.center[1]),
          Math.hypot(w.b[0] - door.center[0], w.b[1] - door.center[1]),
        ) <
        door.width / 2 + 0.01,
    );
    expect(atGap.length).toBeGreaterThan(0);
    for (const w of atGap) {
      const aAtGap = Math.hypot(w.a[0] - door.center[0], w.a[1] - door.center[1]) < door.width;
      expect(aAtGap ? w.extendA : w.extendB).toBe(false);
    }
  });

  it("places every plaque on one wall piece, clear of its ends", () => {
    expect(g.plaques.length).toBeGreaterThan(0);
    for (const p of g.plaques) {
      const at: Vec2 = [p.position[0], p.position[2]];
      const host = g.walls.find((w) => distanceToSegment(at, w.a, w.b) < w.thickness / 2 + 0.05);
      expect(host, p.text).toBeDefined();
      const len = Math.hypot(host!.b[0] - host!.a[0], host!.b[1] - host!.a[1]);
      const t =
        ((at[0] - host!.a[0]) * (host!.b[0] - host!.a[0]) +
          (at[1] - host!.a[1]) * (host!.b[1] - host!.a[1])) /
        len;
      expect(t - 0.25).toBeGreaterThan(0);
      expect(t + 0.25).toBeLessThan(len);
    }
  });
});
