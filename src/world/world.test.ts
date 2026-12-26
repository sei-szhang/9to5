import { describe, expect, it } from "vitest";
import { BLOCKED_MASK, CellFlag, pixelToPlan, Rng, type Vec2 } from "../core";
import { compileBlueprint, validateBlueprint } from "../plan";
import { loadPreset } from "../../test/helpers/presets";
import {
  buildFloorModel,
  chooseSpawn,
  FloorModelCache,
  Navigator,
  nearestPoi,
  pathDistance,
  roomAt,
  roomSpawn,
  roomsWhere,
  stairKind,
  triangulate,
} from "./index";

const demo = loadPreset("preset-demo-office");
const cache = new FloorModelCache(demo);
const f1 = cache.get("f1");
const f2 = cache.get("f2");
const blueprint = (id: string) => demo.floors.find((f) => f.id === id)!;
const px = (floorId: string, p: Vec2): Vec2 => pixelToPlan(blueprint(floorId).transform, p);

describe("FloorModel nav grid (doc 07 §10)", () => {
  it("marks every door center as DOOR and passable", () => {
    for (const [model, id] of [
      [f1, "f1"],
      [f2, "f2"],
    ] as const) {
      for (const door of blueprint(id).doors) {
        const flags = model.grid.flagsAt(px(id, door.center));
        expect(flags & CellFlag.DOOR, door.id).toBe(CellFlag.DOOR);
        expect(flags & BLOCKED_MASK, door.id).toBe(0);
      }
    }
  });

  it("marks outside the building as OUTSIDE, also beyond the entrance door", () => {
    expect(f1.grid.flagsAt(px("f1", [10, 10]))).toBe(CellFlag.OUTSIDE);
    expect(f1.grid.flagsAt(px("f1", [292, 15])) & CellFlag.OUTSIDE).toBe(CellFlag.OUTSIDE);
    expect(f1.grid.flagsAt(px("f1", [700, 300]))).toBe(CellFlag.OUTSIDE);
  });

  it("finds rooms by position", () => {
    expect(roomAt(f1, px("f1", [150, 150]))?.label).toBe("101");
    expect(roomAt(f1, px("f1", [400, 250]))?.type).toBe("corridor");
    expect(roomAt(f2, px("f2", [450, 450]))?.label).toBe("206");
    expect(roomsWhere(f2, (r) => r.type === "conference").map((r) => r.label)).toEqual([
      "202",
      "203",
    ]);
  });

  it("places connector arrival points on standable cells at least 0.8 m from the badge", () => {
    for (const model of [f1, f2]) {
      const nav = new Navigator(model);
      expect(model.connectors.map((c) => c.connectorId)).toEqual(["stair-a", "elevator-1"]);
      for (const zone of model.connectors) {
        expect(nav.canStand(zone.arrival), zone.connectorId).toBe(true);
        expect(
          Math.hypot(zone.arrival[0] - zone.position[0], zone.arrival[1] - zone.position[1]),
        ).toBeGreaterThanOrEqual(0.8);
      }
    }
  });

  it("reaches every labeled room from the connector arrival", () => {
    for (const model of [f1, f2]) {
      const nav = new Navigator(model);
      const start = model.connectors[0]!.arrival;
      for (const room of model.rooms) {
        expect(room.interiorPoint, room.id).toBeDefined();
        const path = nav.find(start, room.interiorPoint!);
        expect(path.ok, `${model.floorId} ${room.label ?? room.id}`).toBe(true);
      }
    }
  });

  it("moves a target inside a wall to the nearest standable point", () => {
    const nav = new Navigator(f1);
    const wall = px("f1", [150, 218]); // wall between 101 and the corridor
    const path = nav.find(f1.connectors[0]!.arrival, wall);
    expect(path.ok).toBe(true);
    if (path.ok) expect(nav.canStand(path.value.target)).toBe(true);
  });

  it("lets a 0.28 m agent through a single door", () => {
    const nav = new Navigator(f1, 0.28);
    const inside101 = px("f1", [200, 150]);
    const corridor = px("f1", [200, 250]);
    expect(nav.find(corridor, inside101).ok).toBe(true);
  });

  it("smoothed paths keep line of sight between consecutive waypoints", () => {
    const nav = new Navigator(f2);
    const path = nav.find(
      f2.connectors[1]!.arrival,
      f2.rooms.find((r) => r.label === "207")!.interiorPoint!,
    );
    expect(path.ok).toBe(true);
    if (!path.ok) return;
    const w = path.value.waypoints;
    for (let i = 1; i < w.length; i += 1) expect(nav.lineOfSight(w[i - 1]!, w[i]!)).toBe(true);
    expect(w.length).toBeLessThan(12);
  });

  it("answers nearest POI and walking distance queries", () => {
    const from = px("f2", [200, 300]);
    expect(nearestPoi(f2, "water", from)?.kind).toBe("water");
    const d = pathDistance(f2, from, px("f2", [700, 300]));
    expect(d).toBeGreaterThan(15);
    expect(d).toBeLessThan(25);
  });

  it("is deterministic", () => {
    const again = buildFloorModel(demo, "f2");
    expect(Buffer.from(again.grid.flags.cells).equals(Buffer.from(f2.grid.flags.cells))).toBe(true);
    expect(again.connectors).toEqual(f2.connectors);
  });
});

describe("geometry description (doc 07 §10)", () => {
  const g = f2.geometry;
  const count = (kind: string) => g.boxes.find((b) => b.kind === kind)?.instances.length ?? 0;

  it("has one lintel per door (none over openings), and leaves for each door", () => {
    const openings = blueprint("f2").doors.filter((d) => d.kind === "opening").length;
    expect(count("lintel")).toBe(7 - openings);
    // 5 singles + 1 double are usable doors (SCR-031).
    expect(g.doors.map((d) => d.kind)).toEqual(Array(6).fill("hinged"));
  });

  it("splits walls at door gaps and has no zero-length or non-finite pieces", () => {
    expect(g.walls.length).toBeGreaterThan(blueprint("f2").walls.length);
    for (const w of g.walls) {
      expect(Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1])).toBeGreaterThan(0.01);
      expect([...w.a, ...w.b, w.thickness, w.height].every(Number.isFinite)).toBe(true);
    }
  });

  it("has a slab per room, no props from POIs and plaques for labeled rooms", () => {
    expect(g.slabs.length).toBe(blueprint("f2").rooms.length);
    expect(g.props).toEqual([]); // POIs are map markers only (SCR-031)
    expect(g.plaques.map((p) => p.text).sort()).toEqual([
      "201",
      "202",
      "203",
      "204",
      "205",
      "206",
      "207",
    ]);
    for (const slab of g.slabs) expect(slab.indices.length).toBeGreaterThanOrEqual(3);
  });
});

describe("which rooms hide their contents (SCR-890)", () => {
  type Point = [number, number];
  const box = (x0: number, y0: number, x1: number, y1: number): Point[] => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  /** A work area under a corridor, with the given stretch of wall and door between the two. */
  const enclosed = (type: string, wallTo: number, door?: string): Record<string, boolean> => {
    const { plan, problems } = validateBlueprint({
      format: "9to5-blueprint",
      version: 3,
      simplename: "Blueprint",
      building: {
        id: "fb-b",
        name: "B",
        units: "m",
        scale: { method: "known-measurement", estimated: false, notes: "Made up." },
        wallHeightM: 3,
        floorToFloorM: 3.6,
      },
      floors: [
        {
          id: "f1-f",
          label: "F",
          level: 1,
          elevationM: 0,
          wallHeightM: 3,
          walls: [
            {
              id: "f1-outside",
              kind: "exterior",
              thicknessM: 0.25,
              points: [...box(0, 0, 12, 9), [0, 0]],
            },
            {
              id: "f1-between",
              kind: "interior",
              points: [
                [0, 3],
                [wallTo, 3],
              ],
            },
          ],
          spaces: [
            {
              id: "f1-hall",
              label: "Hall",
              kind: "corridor",
              type: "corridor",
              polygon: box(0, 0, 12, 3),
            },
            { id: "f1-work", label: "Work", kind: "room", type, polygon: box(0, 3, 12, 9) },
          ],
          connections: door
            ? [
                {
                  id: "f1-way",
                  kind: door,
                  at: [4, 3],
                  width: 1.2,
                  connects: ["f1-hall", "f1-work"],
                },
              ]
            : [],
          obstacles: [],
          voids: [],
          pois: [],
        },
      ],
      connectors: [],
      starts: [{ floor: "f1-f", at: [2, 1.5], name: "Start" }],
    });
    if (!plan) throw new Error(JSON.stringify(problems));
    const model = buildFloorModel(
      compileBlueprint(plan, { appVersion: "test", now: "2000-01-01T00:00:00.000Z" }),
      "f1-f",
    );
    return Object.fromEntries(model.geometry.slabs.map((s) => [s.roomId, s.enclosed]));
  };

  it("hides a work area or lobby behind a door, but never a corridor", () => {
    expect(enclosed("open-work", 12, "door")).toEqual({ "f1-hall": false, "f1-work": true });
    expect(enclosed("lobby", 12, "door")).toEqual({ "f1-hall": false, "f1-work": true });
  });

  it("shows a work area with an open passage or a side without a wall", () => {
    expect(enclosed("open-work", 12, "opening")["f1-work"]).toBe(false);
    expect(enclosed("open-work", 8, "door")["f1-work"]).toBe(false);
  });

  it("always hides an ordinary room", () => {
    expect(enclosed("office", 8, "door")["f1-work"]).toBe(true);
  });
});

describe("spawn (doc 08 §8)", () => {
  it("uses a seeded start desk when there is no spawn marker", () => {
    const a = chooseSpawn(demo, (id) => cache.get(id), new Rng(7));
    const b = chooseSpawn(demo, (id) => cache.get(id), new Rng(7));
    expect(a).toEqual(b);
    expect(a.source).toBe("start-desk");
    expect(a.floorId).toBe("f2");
  });

  it("uses the spawn marker of the floor 1 preset", () => {
    const f1only = loadPreset("preset-floor-1");
    const s = chooseSpawn(f1only, (id) => buildFloorModel(f1only, id), new Rng(1));
    expect(s.source).toBe("spawn-marker");
    expect(roomAt(buildFloorModel(f1only, "f1"), s.position)?.type).toBe("corridor");
  });
});

describe("triangulate", () => {
  it("triangulates an L shape into n − 2 triangles covering its area", () => {
    const l: Vec2[] = [
      [0, 0],
      [4, 0],
      [4, 1],
      [1, 1],
      [1, 3],
      [0, 3],
    ];
    const tris = triangulate(l);
    expect(tris.length).toBe((l.length - 2) * 3);
    let area = 0;
    for (let i = 0; i < tris.length; i += 3) {
      const [a, b, c] = [l[tris[i]!]!, l[tris[i + 1]!]!, l[tris[i + 2]!]!];
      area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    }
    expect(area).toBeCloseTo(6, 9);
  });
});

describe("FloorModelCache", () => {
  it("keeps at most the configured number of floors", () => {
    const small = new FloorModelCache(demo, 1);
    small.get("f1");
    small.get("f2");
    expect(small.size).toBe(1);
  });
});

describe("roomSpawn (human feedback 3, 5)", () => {
  it("starts in a random open room, or in the picked room", () => {
    const modelFor = (id: string) => cache.get(id);
    for (const seed of [1, 2, 3, 4]) {
      const s = roomSpawn(demo, modelFor, new Rng(seed))!;
      const room = roomAt(cache.get(s.floorId), s.position)!;
      expect(["corridor", "lobby", "stair", "elevator", "utility"]).not.toContain(room.type);
    }
    const target = f2.rooms.find((r) => r.label === "206")!;
    const picked = roomSpawn(demo, modelFor, new Rng(1), { floorId: "f2", roomId: target.id })!;
    expect(picked.floorId).toBe("f2");
    expect(roomAt(f2, picked.position)?.id).toBe(target.id);
  });
});

describe("stairs by direction (D-106)", () => {
  it("is up, down or both depending on the levels the stairwell reaches", () => {
    expect(stairKind(1, [1, 2])).toBe("up");
    expect(stairKind(2, [1, 2])).toBe("down");
    expect(stairKind(2, [1, 2, 3])).toBe("both");
    expect(stairKind(1, [1])).toBe("up");
  });

  it("draws up treads on the bottom floor, down treads on the top and both in between", () => {
    const loop = loadPreset("preset-loop-office");
    const loopCache = new FloorModelCache(loop);
    const count = (floorId: string, kind: string) =>
      loopCache.get(floorId).geometry.boxes.find((b) => b.kind === kind)?.instances.length ?? 0;
    expect([count("f1", "stair") > 0, count("f1", "stair-down") > 0]).toEqual([true, false]);
    expect([count("f2", "stair") > 0, count("f2", "stair-down") > 0]).toEqual([true, true]);
    expect([count("f3", "stair") > 0, count("f3", "stair-down") > 0]).toEqual([false, true]);
  });
});
