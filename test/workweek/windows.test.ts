import { describe, expect, it } from "vitest";
import { placeWindows, type ManualWindow, type WindowConfig } from "../../src/world";
import { demoScenario } from "../helpers/demo-scenario";

const scenario = demoScenario();
const models = scenario.world.models;
const none = { procedural: false, optOut: new Set<string>(), manual: [] as ManualWindow[] };
const run = (floorId: string, config: WindowConfig) => {
  const m = models.get(floorId);
  return placeWindows(floorId, m.geometry.walls, m.rooms, config, m.wallHeightM);
};
const manual = (id: string, over: Partial<ManualWindow>): ManualWindow => ({
  id,
  floorId: "f1-floor",
  spaceId: "f1-office-west",
  side: "north",
  ...over,
});

describe("procedural windows (SCR-180)", () => {
  const config = scenario.finishes.windows;
  it("are on in the Full Scenario Test with two rooms opted out", () => {
    expect(config.procedural).toBe(true);
    expect([...config.optOut].sort()).toEqual(["f1-floor/f1-restroom", "f2-floor/f2-conference"]);
  });

  it("sit on exterior walls only, never in corridors, stairs or lifts", () => {
    for (const floorId of ["f1-floor", "f2-floor", "f3-floor"]) {
      const m = models.get(floorId);
      const { placements } = run(floorId, { ...none, procedural: true });
      expect(placements.length).toBeGreaterThan(4);
      for (const p of placements.filter((x) => x.source === "procedural")) {
        expect(m.geometry.walls[p.pieceIndex]?.exterior).toBe(true);
        const type = m.rooms.find((r) => r.id === p.roomId)?.type;
        expect(["corridor", "stair", "elevator"]).not.toContain(type);
      }
    }
  });

  it("skip doors: each window lies wholly inside one wall piece with 0.2 m to spare", () => {
    const m = models.get("f1-floor");
    for (const p of run("f1-floor", { ...none, procedural: true }).placements) {
      const w = m.geometry.walls[p.pieceIndex];
      if (!w) throw new Error("no host wall");
      const along = (q: readonly [number, number]) =>
        Math.abs(w.b[0] - w.a[0]) > 0.1 ? q[0] : q[1];
      const lo = Math.min(along(w.a), along(w.b));
      const hi = Math.max(along(w.a), along(w.b));
      const c = along(p.center);
      expect(c - p.width / 2).toBeGreaterThanOrEqual(lo + 0.2 - 1e-6);
      expect(c + p.width / 2).toBeLessThanOrEqual(hi - 0.2 + 1e-6);
    }
    // The lobby's east wall has the entrance door: its window is on the stretch beside it.
    const lobby = run("f1-floor", { ...none, procedural: true }).placements.find(
      (p) => p.id === "f1-floor/f1-lobby/east",
    );
    expect(lobby).toBeDefined();
  });

  it("honour the per-room opt-out", () => {
    const withOut = run("f1-floor", { ...none, procedural: true, optOut: config.optOut });
    const without = run("f1-floor", { ...none, procedural: true });
    expect(without.placements.some((p) => p.roomId === "f1-restroom")).toBe(true);
    expect(withOut.placements.some((p) => p.roomId === "f1-restroom")).toBe(false);
    expect(withOut.placements.length).toBe(without.placements.length - 1);
  });

  it("make nothing when procedural windows are off", () => {
    expect(run("f1-floor", none).placements).toHaveLength(0);
  });

  it("take the finishes of the loaded scenario", () => {
    const { placements } = run("f2-floor", config);
    expect(placements.some((p) => p.roomId === "f2-conference")).toBe(false);
    expect(placements.some((p) => p.roomId === "f2-it")).toBe(true);
  });
});

describe("manual windows (SCR-180)", () => {
  const place = (m: ManualWindow) => run(m.floorId, { ...none, procedural: true, manual: [m] });

  it("go where authored and replace the procedural window of that side", () => {
    const r = place(manual("w", { offsetM: 3, widthM: 2, heightM: 1.1, sillM: 0.8 }));
    expect(r.problems).toEqual([]);
    const mine = r.placements.filter((p) => p.roomId === "f1-office-west");
    const north = mine.filter((p) => p.id === "w");
    expect(north).toHaveLength(1);
    expect(north[0]).toMatchObject({ source: "manual", width: 2, height: 1.1, sill: 0.8 });
    expect(north[0]?.center[0]).toBeCloseTo(3);
    expect(mine.some((p) => p.id.endsWith("f1-office-west/north"))).toBe(false);
  });

  it("flag a window on an interior wall", () => {
    const r = place(manual("w", { spaceId: "f1-office-west", side: "east" }));
    expect(r.problems[0]?.message).toMatch(/interior wall/);
  });

  it("flag a window that overlaps a door", () => {
    // The lobby's east wall has a door; centered default sits beside it, so aim at the gap.
    const m = models.get("f1-floor");
    const pieces = m.geometry.walls.filter((w) => w.a[0] > 57 && w.b[0] > 57 && w.exterior);
    const edges = pieces.flatMap((w) => [w.a[1], w.b[1]]).sort((a, b) => a - b);
    const gap = edges.find((z, i) => i % 2 === 1 && (edges[i + 1] ?? z) - z > 0.5 && z < 9);
    expect(gap).toBeDefined();
    const r = place(manual("w", { spaceId: "f1-lobby", side: "east", offsetM: (gap ?? 0) + 0.3 }));
    expect(r.problems[0]?.message).toMatch(/door/);
    // A window that starts on the wall and runs into the gap is flagged too.
    const r2 = place(
      manual("w", { spaceId: "f1-lobby", side: "east", offsetM: (gap ?? 0) - 0.2, widthM: 1.5 }),
    );
    expect(r2.problems[0]?.message).toMatch(/door/);
  });

  it("flag a room with no wall on that side and a window above the wall", () => {
    expect(place(manual("w", { spaceId: "nope" })).problems[0]?.message).toMatch(/no wall/);
    expect(place(manual("w", { sillM: 2.4, heightM: 1 })).problems[0]?.message).toMatch(/higher/);
  });
});
