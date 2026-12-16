import { describe, expect, it } from "vitest";
import {
  createDraft,
  linkPicks,
  newFloor,
  pickConnector,
  toggleStartPoint,
  type BuildingDraft,
  type ConnectorPick,
} from "../../src/editor";

const draft = (): BuildingDraft => createDraft("b1", "Test", "2026-12-16T00:00:00.000Z");

describe("plan clicks (issue #36)", () => {
  it("adds a start point, and a second click on it removes it", () => {
    const d0 = draft();
    const m1 = toggleStartPoint(d0, "f1", [100, 100]);
    expect(m1.startDesks).toEqual([{ floorId: "f1", position: [100, 100] }]);
    const m2 = toggleStartPoint({ ...d0, markers: m1 }, "f1", [105, 98]);
    expect(m2.startDesks).toHaveLength(0);
  });

  it("links two picks on different floors, then extends that connector to a third", () => {
    const a: ConnectorPick = { floorId: "f1", kind: "stairs", position: [50, 50] };
    const b: ConnectorPick = { floorId: "f2", kind: "stairs", position: [52, 48] };
    const c: ConnectorPick = { floorId: "f3", kind: "stairs", position: [51, 51] };
    const d0 = draft();
    expect(linkPicks(d0, a, { ...a, position: [60, 60] })).toBeUndefined();
    const one = linkPicks(d0, a, b) ?? [];
    expect(one).toHaveLength(1);
    expect(one[0]?.name).toBe("Stair A");
    const two = linkPicks({ ...d0, connectors: one }, b, c) ?? [];
    expect(two).toHaveLength(1);
    expect(two[0]?.stops.map((s) => s.floorId)).toEqual(["f1", "f2", "f3"]);
  });

  it("picks the nearest stairs or elevator mark", () => {
    const d0 = draft();
    const floor = {
      ...newFloor(d0, "f1", { imageHash: "sha256:x", widthPx: 400, heightPx: 300 }),
      connectorCandidates: [
        { kind: "elevator" as const, position: [200, 120] as const, confidence: 1 },
      ],
    };
    expect(pickConnector(floor, [205, 125])?.kind).toBe("elevator");
    expect(pickConnector(floor, [10, 10])).toBeUndefined();
  });
});
