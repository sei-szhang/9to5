import { describe, expect, it } from "vitest";
import { polygonContains } from "../core";
import { clone, makeBuilding, rect } from "../../test/helpers/building";
import { buildFloorModel } from "./index";

/** Synthetic alcove: a labeled bay open on one side, walls on the other three, and only an opening (no door leaf). */
function withAlcove() {
  const b = clone(makeBuilding());
  const f = b.floors[0]!;
  const wall = (n: number, a: [number, number], c: [number, number]) => ({
    id: `f1-wall-alc${n}`,
    origin: "auto" as const,
    confidence: 0.9,
    a,
    b: c,
    thicknessPx: 4,
    kind: "interior" as const,
  });
  f.walls.push(
    wall(1, [230, 200], [230, 260]),
    wall(2, [230, 260], [290, 260]),
    wall(3, [290, 260], [290, 200]),
  );
  f.doors.push({
    id: "f1-door-alcove",
    origin: "auto",
    confidence: 0.9,
    kind: "opening",
    center: [260, 200],
    widthPx: 60,
    wallAngleRad: 0,
    swingSide: 0,
    hinge: "start",
    leafLengthPx: 0,
    hostWallIds: [],
    leadsOutside: false,
  });
  f.rooms[1]!.polygon = rect(200, 20, 380, 190);
  f.rooms.push({
    id: "f1-room-alcove",
    origin: "edited",
    confidence: 1,
    polygon: rect(230, 200, 290, 260),
    label: "199",
    type: "office",
    bookable: false,
    restricted: false,
    labelSource: "user",
  });
  return b;
}

describe("plaques for rooms without a door", () => {
  const model = buildFloorModel(withAlcove(), "f1");
  const room = model.rooms.find((r) => r.id === "f1-room-alcove")!;

  it("labels an alcove on a flat wall inside it, facing into the room", () => {
    const plaques = model.geometry.plaques.filter((p) => p.text === "199");
    expect(plaques).toHaveLength(1);
    const p = plaques[0]!;
    expect(polygonContains(room.polygon, [p.position[0], p.position[2]])).toBe(true);
    expect(p.position[1]).toBeGreaterThan(1);
  });

  it("still labels rooms that have doors beside the door", () => {
    expect(model.geometry.plaques.filter((p) => p.text === "101").length).toBeGreaterThan(0);
  });
});
