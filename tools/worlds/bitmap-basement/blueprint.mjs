// The blueprint of a building with two floors, stairs and tunnels that open into each other. The
// kit draws one floor of rooms with doors, so this world brings its own.
import { between } from "../geometry.mjs";
import { blueprintFile, exitDoor, floorFile, numberedPois, roomDoors } from "../kit/blueprint.mjs";

/**
 * A floor of rooms. A room is `{ id, label, type, kind?, rect: [x, y, w, h], poly?, door?:
 * { to, at?, width?, kind? } }`; `openings: [[room, room, width]]` joins corridor pieces.
 */
function floorPlan(world, floor, index) {
  const id = (s) => `f${String(index + 1)}-${s}`;
  const { rooms } = floor;
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const connections = [
    ...roomDoors(rooms, id, (r) => between(r, byId.get(r.door.to), r.door.at)),
    ...(floor.openings ?? []).map(([a, b, width]) => ({
      id: id(`opening-${a}-${b}`),
      kind: "opening",
      at: between(byId.get(a), byId.get(b)),
      width,
      connects: [id(a), id(b)],
    })),
    ...(floor.exits ?? []).map((e) => exitDoor(id, e)),
  ];
  const pois = [...(floor.pois ?? [])];
  for (const c of world.connectors ?? []) {
    const here = c.stops.find((s) => s.floor === index);
    if (!here) continue;
    const up = c.stops.some((s) => s.floor > index);
    const down = c.stops.some((s) => s.floor < index);
    if (up) pois.push({ kind: "stairs-up", at: here.at, room: here.room });
    if (down)
      pois.push({ kind: "stairs-down", at: [here.at[0], here.at[1] + 0.7], room: here.room });
  }
  return floorFile({ index, id, floor, rooms, connections, pois: numberedPois(id, pois) });
}

export function blueprint(world) {
  const { building, floors, meta } = world;
  const ground = floors.findIndex((f) => f.start);
  return blueprintFile({
    building,
    name: meta.name,
    floors: floors.map((f, i) => floorPlan(world, f, i)),
    connectors: (world.connectors ?? []).map((c) => ({
      id: `f1-connector-${c.kind}`,
      kind: c.kind,
      name: c.name,
      stops: c.stops.map((s) => ({ floor: `f${String(s.floor + 1)}-floor`, at: s.at })),
    })),
    start: { floor: `f${String(ground + 1)}-floor`, at: floors[ground].start },
  });
}
