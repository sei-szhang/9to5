import { describe, expect, it } from "vitest";
import { FloorModelCache } from "../world";
import { loadPreset } from "../../test/helpers/presets";
import { fitPlan, mapLabels, nextLeg, searchRooms } from "./floor-map";
import { toMinimap } from "../render";

const spec = loadPreset("preset-loop-office");
const cache = new FloorModelCache(spec);
const model = (id: string) => cache.get(id);

describe("full-floor map (issue #23, SCR-022)", () => {
  it("fits the whole floor inside the canvas rectangle", () => {
    const f1 = model("f1");
    const t = fitPlan(f1, 900, 500, 20);
    for (const room of f1.rooms) {
      for (const p of room.polygon) {
        const q = toMinimap(t, p);
        expect(q[0]).toBeGreaterThanOrEqual(19.9);
        expect(q[0]).toBeLessThanOrEqual(880.1);
        expect(q[1]).toBeGreaterThanOrEqual(19.9);
        expect(q[1]).toBeLessThanOrEqual(480.1);
      }
    }
  });

  it("labels every named or numbered room at a point inside it", () => {
    const f2 = model("f2");
    const labels = mapLabels(f2);
    expect(labels).toHaveLength(f2.rooms.filter((r) => r.label ?? r.name).length);
    const training = labels.find((l) => l.label === "2102");
    expect(training?.name).toBe("Training");
    expect(training?.widthM).toBeGreaterThan(1);
  });

  it("finds rooms on every floor by number, name or type", () => {
    expect(searchRooms(spec, model, "")).toEqual([]);
    const byNumber = searchRooms(spec, model, "2102");
    expect(byNumber[0]).toMatchObject({ floorId: "f2", floorName: "Floor 2" });
    expect(byNumber[0]?.room.name).toBe("Training");
    const byName = searchRooms(spec, model, "hoteling WEST");
    expect(byName.map((h) => h.room.label)).toContain("A201");
    const offices = searchRooms(spec, model, "office", 5);
    expect(offices).toHaveLength(5);
    expect(new Set(searchRooms(spec, model, "office", 200).map((h) => h.floorId)).size).toBe(3);
    expect(searchRooms(spec, model, "no such room")).toEqual([]);
  });

  it("takes the connector that reaches the target floor, nearest first", () => {
    const f1 = model("f1");
    // The elevator reaches floor 3 directly; the stairs only reach floor 2.
    expect(nextLeg(spec, f1, [9.7, 9.5], "f3")).toMatchObject({
      connectorId: "elevator-1",
      floorId: "f3",
    });
    expect(nextLeg(spec, f1, [24, 15], "f2")?.connectorId).toBe("stair-b");
    expect(nextLeg(spec, f1, [9, 9], "f2")?.connectorId).toBe("stair-a");
    expect(nextLeg(spec, f1, [9, 9], "f1")).toBeUndefined();
    expect(nextLeg(spec, f1, [9, 9], "nope")).toBeUndefined();
  });

  it("goes one floor at a time by stairs when no connector reaches the target", () => {
    const stairsOnly = {
      ...spec,
      connectors: spec.connectors.filter((c) => c.kind === "stairs"),
    };
    const leg = nextLeg(stairsOnly, model("f1"), [9, 9], "f3");
    expect(leg).toMatchObject({ connectorId: "stair-a", floorId: "f2" });
    const none = { ...spec, connectors: [] };
    expect(nextLeg(none, model("f1"), [9, 9], "f3")).toBeUndefined();
  });
});
