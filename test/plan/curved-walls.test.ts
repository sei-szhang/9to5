import { describe, expect, it } from "vitest";
import { type Vec2 } from "../../src/core";
import { compileBlueprint, validateBlueprintText } from "../../src/plan";
import { createSimulation } from "../../src/sim";
import { FloorModelCache, placePictures } from "../../src/world";
import { WORLD_CONFIG } from "../../src/world/config";
import { planDoor, wallPieces } from "../../src/world/geometry";
import { polygonToPlan } from "../../src/world/plan";

/**
 * Curved walls made of short straight pieces (SCR-1992): a round room of 24 pieces inside a hall
 * whose east end is a half circle, with a door on one straight piece of the ring.
 */
const SIDES = 24;
const RADIUS = 5;
const CENTER: Vec2 = [8, 8];
const round = (p: Vec2): Vec2 => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000];
const at = (c: Vec2, r: number, angle: number): Vec2 =>
  round([c[0] + r * Math.cos(angle), c[1] + r * Math.sin(angle)]);
// The ring starts half a piece off, so that one whole piece faces west for the door.
const ring = Array.from({ length: SIDES }, (_, i) =>
  at(CENTER, RADIUS, Math.PI + Math.PI / SIDES + (i * 2 * Math.PI) / SIDES),
);
const [first, last] = [ring[0]!, ring[SIDES - 1]!];
const door: Vec2 = round([(first[0] + last[0]) / 2, (first[1] + last[1]) / 2]);
const curve = Array.from({ length: 13 }, (_, i) =>
  at([16, 8], 8, -Math.PI / 2 + (i * Math.PI) / 12),
);
const outline: Vec2[] = [[0, 0], ...curve, [0, 16]];

// The hall around the ring, split at the door's height into a north and a south half.
const east: Vec2 = round([CENTER[0] + RADIUS * Math.cos(Math.PI / SIDES), CENTER[1]]);
const west: Vec2 = [door[0], CENTER[1]];
const north: Vec2[] = [
  ...outline.filter((p) => p[1] <= 8),
  east,
  ...ring.filter((p) => p[1] < 8).reverse(),
  west,
  [0, 8],
];
const south: Vec2[] = [
  [0, 8],
  west,
  ...ring.filter((p) => p[1] > 8).reverse(),
  east,
  ...outline.filter((p) => p[1] >= 8),
];

const text = JSON.stringify({
  format: "9to5-blueprint",
  version: 3,
  simplename: "Blueprint",
  building: {
    id: "fb-curved",
    name: "Curved",
    units: "m",
    scale: { method: "cad", estimated: false, notes: "Synthetic." },
  },
  floors: [
    {
      id: "f1-floor",
      label: "Floor 1",
      level: 1,
      walls: [
        { id: "f1-outer", kind: "exterior", points: [...outline, [0, 0]] },
        { id: "f1-ring", kind: "interior", points: [...ring, first] },
      ],
      spaces: [
        { id: "f1-round", kind: "room", type: "conference", label: "Round", polygon: ring },
        { id: "f1-hall-north", kind: "room", type: "lobby", label: "North Hall", polygon: north },
        { id: "f1-hall-south", kind: "room", type: "lobby", label: "South Hall", polygon: south },
      ],
      connections: [
        {
          id: "f1-door-round",
          kind: "door",
          at: door,
          width: 0.9,
          connects: ["f1-round", "f1-hall-south"],
        },
      ],
      obstacles: [],
      voids: [],
      pois: [],
    },
  ],
  starts: [{ floor: "f1-floor", at: [1.5, 8], name: "West" }],
});

const validated = validateBlueprintText(text);
const spec = {
  ...compileBlueprint(validated.plan!, { now: "2026-12-27T00:00:00.000Z", appVersion: "test" }),
  worldScale: 1,
};
const floor = spec.floors[0]!;

function sim(from: Vec2) {
  return createSimulation(spec, new FloorModelCache(spec), {
    seed: 1,
    spawn: {
      floorId: "f1-floor",
      position: from,
      facing: 0,
      source: "spawn-marker",
      startDeskIndex: undefined,
    },
  });
}

function walkTo(from: Vec2, target: Vec2): Vec2 {
  const s = sim(from);
  s.step([{ t: "MoveTo", tick: s.tick, target }]);
  for (let i = 0; i < 1500 && s.entities.path.has(s.player); i += 1) s.step([]);
  return s.playerTransform().pos;
}

const far = (a: Vec2, b: Vec2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe("curved walls of short straight pieces", () => {
  it("make a valid blueprint", () => {
    expect(validated.problems.filter((p) => p.severity === "error")).toEqual([]);
  });

  it("can be walked into and out of by a click, through the door", () => {
    expect(far(walkTo([1.5, 8], CENTER), CENTER)).toBeLessThan(0.3);
    expect(far(walkTo(CENTER, [21, 8]), [21, 8])).toBeLessThan(0.3);
  });

  it("are slid along by the keyboard without snagging or passing through", () => {
    for (const [from, dir] of [
      [
        [8, 4],
        [1, -1],
      ],
      [
        [8, 12],
        [1, 1],
      ],
      [
        [16, 1],
        [1, 0],
      ],
      [
        [20, 8],
        [1, 1],
      ],
    ] as [Vec2, Vec2][]) {
      const s = sim(from);
      for (let i = 0; i < 90; i += 1) s.step([{ t: "MoveDir", tick: s.tick, dir, hurry: true }]);
      const end = s.playerTransform().pos;
      expect(far(from, end), `from ${from.join()}`).toBeGreaterThan(1.5);
      const inside = far(from, CENTER) < RADIUS;
      expect(far(end, CENTER) < RADIUS, `from ${from.join()}`).toBe(inside);
      expect(far(end, [16, 8])).toBeLessThan(end[0] > 16 ? 8 : 100);
    }
  });

  it("take pictures that are wider than one piece", () => {
    const doors = floor.doors.map((d) => planDoor(floor, d));
    const rooms = floor.rooms.map((r) => ({
      id: r.id,
      type: r.type,
      polygon: polygonToPlan(floor, r.polygon),
    }));
    const walls = wallPieces(floor, doors, WORLD_CONFIG, rooms);
    const spec = (id: string, spaceId: string, side: "north" | "east") => ({
      id,
      floorId: "f1-floor",
      spaceId,
      on: "wall" as const,
      side,
      widthM: 2,
    });
    const { placements, problems } = placePictures(
      walls,
      rooms,
      [],
      [
        spec("inside", "f1-round", "north"),
        spec("outer", "f1-hall-north", "east"),
        spec("tip", "f1-hall-south", "east"),
      ],
      floor.wallHeightM,
    );
    expect(problems).toEqual([]);
    for (const p of placements) {
      // Flat, in front of every wall piece it covers: its ends and middle stand clear of the wall.
      const dir: Vec2 = [Math.cos(p.rotationY), -Math.sin(p.rotationY)];
      for (const t of [-1, -0.5, 0, 0.5, 1]) {
        const q: Vec2 = [
          p.center[0] + (dir[0] * p.width * t) / 2,
          p.center[1] + (dir[1] * p.width * t) / 2,
        ];
        const room = p.id === "inside" ? far(q, CENTER) : far(q, [16, 8]);
        expect(room, `${p.id} ${String(t)}`).toBeLessThan((p.id === "inside" ? RADIUS : 8) - 0.05);
      }
    }
  });
});
