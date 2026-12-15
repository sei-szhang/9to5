import { describe, expect, it } from "vitest";
import { POI_KINDS, ROOM_TYPES, pixelToPlan, type Vec2 } from "../../src/core";
import { FloorModelCache, Navigator, roomAt } from "../../src/world";
import { loadPreset } from "../helpers/presets";

const spec = loadPreset("preset-loop-office");
const floors = spec.floors;
const all = <T>(pick: (f: (typeof floors)[number]) => readonly T[]): T[] => floors.flatMap(pick);

/** Doc 04 §8 default label patterns. */
const LABEL_PATTERNS = [/^\d{3,4}[A-Z]?$/, /^[A-Z]\d{3}[A-Z]?$/, /^[A-Z]{1,3}[- ]?\d{1,4}[A-Z]?$/];

describe("generated loop office preset (SCR-014, #4)", () => {
  it("has three floors linked by two stairs and an elevator", () => {
    expect(floors.map((f) => f.level)).toEqual([1, 2, 3]);
    expect(spec.connectors.map((c) => [c.kind, c.stops.map((s) => s.floorId)])).toEqual([
      ["stairs", ["f1", "f2", "f3"]],
      ["elevator", ["f1", "f2", "f3"]],
      ["stairs", ["f1", "f2", "f3"]],
    ]);
  });

  it("uses every notation element of doc 04", () => {
    const pois = new Set(all((f) => f.pois.map((p) => p.kind)));
    expect([...POI_KINDS].filter((k) => k !== "unknown" && !pois.has(k))).toEqual([]);
    const rooms = new Set(all((f) => f.rooms.map((r) => r.type)));
    expect([...ROOM_TYPES].filter((t) => t !== "unknown" && !rooms.has(t))).toEqual([]);
    const doors = all((f) => f.doors);
    expect(new Set(doors.map((d) => d.kind))).toEqual(new Set(["single", "double", "opening"]));
    expect(doors.filter((d) => d.leadsOutside).map((d) => d.kind)).toEqual(["single", "double"]);
    expect(new Set(all((f) => f.walls.map((w) => w.kind)))).toEqual(
      new Set(["exterior", "interior"]),
    );
    const obstacles = new Set(all((f) => f.obstacles.map((o) => o.kind)));
    for (const k of ["column", "shaft", "stair-treads", "fixture"]) expect(obstacles).toContain(k);
    const areas = all((f) => f.bookableAreas);
    expect(new Set(areas.map((a) => a.statusAtCapture))).toEqual(new Set(["available", "booked"]));
    expect(areas.some((a) => a.captionTruncated && a.caption?.endsWith("…"))).toBe(true);
    expect(areas.every((a) => a.roomId !== undefined)).toBe(true);
    expect(floors.every((f) => f.restrictedAreas.length > 0)).toBe(true);
    const labels = all((f) => f.rooms.flatMap((r) => (r.label ? [r.label] : [])));
    for (const pattern of LABEL_PATTERNS)
      expect(
        labels.some((l) => pattern.test(l)),
        String(pattern),
      ).toBe(true);
  });

  it("has the SCR-014 rooms and gameplay markers", () => {
    const room = (ref: { floorId: string; roomId: string } | undefined) =>
      floors.find((f) => f.id === ref?.floorId)?.rooms.find((r) => r.id === ref?.roomId);
    expect(room(spec.markers.trainingRoom)?.name).toBe("Training");
    expect(room(spec.markers.itRoom)?.restricted).toBe(true);
    const manager = spec.markers.extra.managerOffice;
    expect(manager && room({ floorId: manager.floorId, roomId: manager.roomId ?? "" })?.name).toBe(
      "Manager",
    );
    expect(spec.markers.vendors.map((v) => v.kind).sort()).toEqual(["cafe", "vending"]);
    expect(spec.markers.startDesks.length).toBeGreaterThanOrEqual(10);
    expect(spec.markers.spawn?.floorId).toBe("f1");
  });

  const cache = new FloorModelCache(spec);
  for (const floor of floors) {
    const model = cache.get(floor.id);
    const px = (p: Vec2): Vec2 => pixelToPlan(floor.transform, p);

    it(`${floor.id}: the corridor sections form one loop joined by openings`, () => {
      const corridors = model.rooms.filter((r) => r.type === "corridor").map((r) => r.id);
      expect(corridors).toHaveLength(4);
      const degree = new Map(corridors.map((id) => [id, 0]));
      for (const d of floor.doors.filter((x) => x.kind === "opening")) {
        const n: Vec2 = [-Math.sin(d.wallAngleRad) * 10, Math.cos(d.wallAngleRad) * 10];
        const a = roomAt(model, px([d.center[0] + n[0], d.center[1] + n[1]]));
        const b = roomAt(model, px([d.center[0] - n[0], d.center[1] - n[1]]));
        if (a?.type !== "corridor" || b?.type !== "corridor") continue;
        expect(a.id).not.toBe(b.id);
        degree.set(a.id, (degree.get(a.id) ?? 0) + 1);
        degree.set(b.id, (degree.get(b.id) ?? 0) + 1);
      }
      expect([...degree.values()]).toEqual([2, 2, 2, 2]);
    });

    it(`${floor.id}: every connector arrival reaches every open room, never a restricted one`, () => {
      const nav = new Navigator(model);
      expect(model.connectors).toHaveLength(3);
      for (const zone of model.connectors) {
        expect(nav.canStand(zone.arrival), zone.connectorId).toBe(true);
        for (const room of model.rooms) {
          const where = `${zone.connectorId} → ${room.label ?? room.name ?? room.id}`;
          if (room.restricted) {
            const n = room.polygon.length;
            const mid: Vec2 = [
              room.polygon.reduce((s, p) => s + p[0], 0) / n,
              room.polygon.reduce((s, p) => s + p[1], 0) / n,
            ];
            const path = nav.find(zone.arrival, mid);
            expect(path.ok && roomAt(model, path.value.target)?.id === room.id, where).toBe(false);
          } else {
            expect(room.interiorPoint, where).toBeDefined();
            expect(nav.find(zone.arrival, room.interiorPoint!).ok, where).toBe(true);
          }
        }
      }
    });
  }
});
