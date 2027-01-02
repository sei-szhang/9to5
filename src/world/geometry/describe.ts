/** The whole description of a floor: meshes, walls, doors, props and plaques. */
import { type BuildingSpec, type FloorSpec, type Vec2, polygonContains } from "../../core";
import type { WorldConfig } from "../config";
import type { GeometryDescription, BoxKind, BoxInstance, WallPiece, PropKind } from "./types";
import { planDoor, lintel, elevatorFrame, elevatorPanels, rotationFacing } from "./doors";
import { polygonToPlan, toPlan } from "../plan";
import { wallPieces, planMesh } from "./walls";
import { isEnclosed, MATERIAL_BY_TYPE, windowViews, sideRooms, isStationPoi } from "./rooms";
import { plaques } from "./plaques";
import { stairKindAt, stairSteps, awayFromNearestWall } from "./stairs";

/** Builds the geometry description of one floor (doc 07 §2). */
export function describeGeometry(
  spec: BuildingSpec,
  floor: FloorSpec,
  config: WorldConfig,
): GeometryDescription {
  const doors = floor.doors.map((d) => planDoor(floor, d));
  const rooms = floor.rooms.map((r) => ({ id: r.id, polygon: polygonToPlan(floor, r.polygon) }));
  const walls = wallPieces(floor, doors, config, rooms);
  return {
    slabs: floor.rooms.map((r, i) => {
      const polygon = rooms[i]?.polygon ?? [];
      const enclosed = isEnclosed(r.type, polygon, doors, walls);
      return {
        material: MATERIAL_BY_TYPE[r.type] ?? "base",
        roomId: r.id,
        enclosed,
        views: enclosed ? windowViews(polygon, doors) : [],
        ...planMesh(polygon),
      };
    }),
    walls,
    boxes: [
      // No lintel over open passages (issue #2 feedback 4): it hid the view between open areas.
      {
        kind: "lintel",
        instances: doors.filter((d) => d.kind !== "opening").map((d) => lintel(d, floor, config)),
      },
      {
        kind: "elevator-frame",
        instances: doors
          .filter((d) => d.elevatorId !== undefined)
          .flatMap((d) => elevatorFrame(d, floor, config)),
      },
      {
        // Static elevator doors (SCR-037): panels parked open in the jambs, never animated.
        kind: "elevator-panel",
        instances: doors
          .filter((d) => d.elevatorId !== undefined)
          .flatMap((d) => elevatorPanels(d, config, 1)),
      },
      ...obstacleBoxes(spec, floor, config),
    ],
    props: props(spec, floor, walls, rooms),
    doors: doors
      .filter((d) => d.kind !== "opening" && d.elevatorId === undefined)
      .map((d) => ({
        door: d,
        kind: "hinged" as const,
        roomIds: sideRooms(d, rooms),
      })),
    plaques: plaques(floor, doors, walls),
    decals: floor.bookableAreas.map((b) => planMesh(polygonToPlan(floor, b.polygon))),
  };
}

function obstacleBoxes(
  spec: BuildingSpec,
  floor: FloorSpec,
  config: WorldConfig,
): { kind: BoxKind; instances: BoxInstance[] }[] {
  const columns: BoxInstance[] = [];
  const shafts: BoxInstance[] = [];
  const stairs: BoxInstance[] = [];
  const stairsDown: BoxInstance[] = [];
  for (const o of floor.obstacles) {
    // Furnishing footprints are drawn by the furnishing layer (SCR-033).
    if (o.kind === "furnishing") continue;
    const poly = polygonToPlan(floor, o.polygon);
    const xs = poly.map((p) => p[0]);
    const zs = poly.map((p) => p[1]);
    const min: Vec2 = [Math.min(...xs), Math.min(...zs)];
    const max: Vec2 = [Math.max(...xs), Math.max(...zs)];
    if (o.kind === "stair-treads") {
      const kind = stairKindAt(spec, floor, [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2]);
      const parts = stairSteps(floor, min, max, config, kind);
      stairs.push(...parts.up);
      stairsDown.push(...parts.down);
    } else {
      const box: BoxInstance = {
        position: [(min[0] + max[0]) / 2, 0, (min[1] + max[1]) / 2],
        // Just under the walls, so their tops never share a plane and flicker.
        size: [max[0] - min[0], floor.wallHeightM - 0.004, max[1] - min[1]],
        rotationY: 0,
      };
      (o.kind === "shaft" ? shafts : columns).push(box);
    }
  }
  return [
    { kind: "column", instances: columns },
    { kind: "shaft", instances: shafts },
    { kind: "stair", instances: stairs },
    { kind: "stair-down", instances: stairsDown },
  ];
}

/**
 * Props: only the session's computer station and legacy vendor markers. POIs are map markers
 * only, never 3D objects (SCR-031); physical furnishings come from an authored layout.
 */
function props(
  spec: BuildingSpec,
  floor: FloorSpec,
  walls: readonly WallPiece[],
  rooms: readonly { id: string; polygon: readonly Vec2[] }[],
): GeometryDescription["props"] {
  const out: GeometryDescription["props"][number][] = [];
  const place = (kind: PropKind, position: Vec2): void => {
    out.push({
      kind,
      position,
      rotationY: rotationFacing(awayFromNearestWall(position, walls)),
      roomId: rooms.find((r) => polygonContains(r.polygon, position))?.id,
    });
  };
  for (const poi of floor.pois)
    if (isStationPoi(poi.id)) place("computer", toPlan(floor, poi.position));
  for (const v of spec.markers.vendors)
    if (v.floorId === floor.id) place(v.kind, toPlan(floor, v.position));
  return out;
}
