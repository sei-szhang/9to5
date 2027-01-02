/** The building: one floor of rooms off corridors, and where each room is. */
import { between, polyOf, wallsOf } from "../geometry.mjs";
import { round } from "./common.mjs";

/** A whole blueprint file around its floors. `starts` is `{ floor, at }`. */
export const blueprintFile = ({ building, name, floors, connectors = [], start }) => ({
  format: "9to5-blueprint",
  version: 3,
  simplename: "Blueprint",
  building: {
    id: building.id,
    name,
    units: "m",
    scale: { method: "known-measurement", estimated: false, notes: building.notes },
    wallHeightM: 3,
    floorToFloorM: 3.6,
  },
  floors,
  connectors,
  starts: [start],
  uncertain: [],
});

/** One floor of a blueprint. `index` counts from 0, `id` puts the floor in front of a name. */
export const floorFile = ({ index, id, floor, rooms, connections, pois }) => ({
  id: id("floor"),
  label: floor.label,
  description: floor.description,
  level: index + 1,
  elevationM: round(3.6 * index),
  wallHeightM: 3,
  walls: wallsOf(rooms, id),
  spaces: rooms.map((r) => ({
    id: id(r.id),
    kind: r.kind ?? "room",
    label: r.label,
    type: r.type,
    polygon: polyOf(r),
  })),
  connections,
  obstacles: [],
  voids: [],
  pois,
});

/** The door of every room that has one. `at` gives the spot of a room's door. */
export const roomDoors = (rooms, id, at) =>
  rooms
    .filter((r) => r.door)
    .map((r) => ({
      id: id(`door-${r.id}`),
      kind: r.door.kind ?? "door",
      at: at(r),
      width: r.door.width ?? 1.1,
      connects: [id(r.id), id(r.door.to)],
    }));

/** The double door of a room to the outside. */
export const exitDoor = (id, exit) => ({
  id: id(exit.id),
  kind: "double-door",
  at: exit.at,
  width: 1.8,
  connects: [id(exit.room), "outside"],
});

/** Points of interest, numbered. */
export const numberedPois = (id, pois) =>
  pois.map((p, i) => ({
    id: id(`poi-${String(i)}`),
    kind: p.kind,
    at: p.at,
    space: id(p.room),
  }));

/**
 * Floors on top of each other whose rooms carry `level`, `poly` and `door: { to, at, width?,
 * kind? }`. The ground floor has the `exit`, and a sign there.
 */
export const stackedFloors = ({ floors, rooms, exit, signId }) =>
  floors.map((floor, index) => {
    const id = (s) => `f${String(index + 1)}-${s}`;
    const mine = rooms.filter((r) => (r.level ?? 1) === index + 1);
    const ground = index === 0;
    return floorFile({
      index,
      id,
      floor,
      rooms: mine,
      connections: [
        ...roomDoors(mine, id, (r) => r.door.at),
        ...(ground ? [exitDoor(id, { ...exit, id: "exit" })] : []),
      ],
      pois: ground ? [{ id: signId, kind: "exit", at: exit.sign, space: id(exit.room) }] : [],
    });
  });

/** A stair or lift that stops on every floor, at `at(index)`. */
export const throughAllFloors = (floors, kind, name, at) => ({
  id: `f1-connector-${kind}`,
  kind,
  name,
  stops: floors.map((_, i) => ({ floor: `f${String(i + 1)}-floor`, at: at(i) })),
});

/**
 * One floor of rooms off corridors. A room is `{ id, label, type, kind?, rect: [x, y, w, h], poly?,
 * door?: { to, at?, width?, kind? } }`; `rect` places its furniture, `poly` gives it angled walls.
 * `door.at` is meters along the shared wall from its west or north end, the middle when left out.
 */
export function blueprint({ building, floor, meta }) {
  const id = (s) => `f1-${s}`;
  const { rooms } = floor;
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const connections = [
    ...roomDoors(rooms, id, (r) => between(r, byId.get(r.door.to), r.door.at)),
    ...(floor.exits ?? []).map((e) => exitDoor(id, e)),
  ];
  const pois = numberedPois(id, floor.pois ?? []);
  return blueprintFile({
    building,
    name: meta.name,
    floors: [floorFile({ index: 0, id, floor, rooms, connections, pois })],
    start: { floor: "f1-floor", at: floor.start },
  });
}

/** Meters from a room's top left corner to plan coordinates. */
export function place(world, room, [dx, dy]) {
  const r = world.floor.rooms.find((x) => x.id === room);
  if (!r) throw new Error(`no room ${room}`);
  return [round(r.rect[0] + dx), round(r.rect[1] + dy)];
}

/**
 * Where a room is. A room of a building with several floors says its `level` (1 when left out);
 * such a world brings its own `blueprint` with the same ids.
 */
export function spots(world) {
  const level = (room) => world.floor.rooms.find((r) => r.id === room)?.level ?? 1;
  return {
    at: (room) => ({ floorId: `f${level(room)}-floor`, spaceId: `f${level(room)}-${room}` }),
    door: (room) => `f${level(room)}-door-${room}`,
  };
}
