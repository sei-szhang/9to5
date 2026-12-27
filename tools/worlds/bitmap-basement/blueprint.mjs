// The blueprint of a building with two floors, stairs and tunnels that open into each other. The
// kit draws one floor of rooms with doors, so this world brings its own.

const round = (n) => Math.round(n * 100) / 100;

/** Where an opening between two rooms goes: `at` meters along their shared edge, or the middle. */
function between(room, other, along) {
  const [x, y, w, h] = room.rect;
  const [ox, oy, ow, oh] = other.rect;
  if (y + h === oy || oy + oh === y) {
    const from = Math.max(x, ox);
    const to = Math.min(x + w, ox + ow);
    return [from + (along ?? (to - from) / 2), y + h === oy ? oy : y].map(round);
  }
  const from = Math.max(y, oy);
  const to = Math.min(y + h, oy + oh);
  return [x + w === ox ? ox : x, from + (along ?? (to - from) / 2)].map(round);
}

/**
 * A floor of rectangular rooms. A room is `{ id, label, type, kind?, rect: [x, y, w, h], door?:
 * { to, at?, width?, kind? } }`; `openings: [[room, room, width]]` joins corridor pieces.
 */
function floorPlan(world, floor, index) {
  const prefix = `f${String(index + 1)}`;
  const id = (s) => `${prefix}-${s}`;
  const rooms = floor.rooms;
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const [bw, bh] = floor.size;
  const walls = [
    {
      id: id("exterior"),
      kind: "exterior",
      thicknessM: 0.25,
      points: [
        [0, 0],
        [bw, 0],
        [bw, bh],
        [0, bh],
        [0, 0],
      ],
    },
  ];
  const edges = new Set();
  for (const r of rooms) {
    const [x, y, w, h] = r.rect;
    for (const [a, b] of [
      [
        [x, y],
        [x + w, y],
      ],
      [
        [x, y + h],
        [x + w, y + h],
      ],
      [
        [x, y],
        [x, y + h],
      ],
      [
        [x + w, y],
        [x + w, y + h],
      ],
    ]) {
      const outer =
        (a[0] === b[0] && (a[0] === 0 || a[0] === bw)) ||
        (a[1] === b[1] && (a[1] === 0 || a[1] === bh));
      const key = JSON.stringify([a, b]);
      if (outer || edges.has(key)) continue;
      edges.add(key);
      walls.push({ id: id(`wall-${String(walls.length)}`), kind: "interior", points: [a, b] });
    }
  }
  const connections = [];
  for (const r of rooms) {
    if (!r.door) continue;
    connections.push({
      id: id(`door-${r.id}`),
      kind: r.door.kind ?? "door",
      at: between(r, byId.get(r.door.to), r.door.at),
      width: r.door.width ?? 1.1,
      connects: [id(r.id), id(r.door.to)],
    });
  }
  for (const [a, b, width] of floor.openings ?? [])
    connections.push({
      id: id(`opening-${a}-${b}`),
      kind: "opening",
      at: between(byId.get(a), byId.get(b)),
      width,
      connects: [id(a), id(b)],
    });
  for (const e of floor.exits ?? [])
    connections.push({
      id: id(e.id),
      kind: "double-door",
      at: e.at,
      width: 1.8,
      connects: [id(e.room), "outside"],
    });
  const pois = (floor.pois ?? []).map((p) => ({ kind: p.kind, at: p.at, room: p.room }));
  for (const c of world.connectors ?? []) {
    const here = c.stops.find((s) => s.floor === index);
    if (!here) continue;
    const up = c.stops.some((s) => s.floor > index);
    const down = c.stops.some((s) => s.floor < index);
    if (up) pois.push({ kind: "stairs-up", at: here.at, room: here.room });
    if (down)
      pois.push({ kind: "stairs-down", at: [here.at[0], here.at[1] + 0.7], room: here.room });
  }
  return {
    id: id("floor"),
    label: floor.label,
    description: floor.description,
    level: index + 1,
    elevationM: round(3.6 * index),
    wallHeightM: 3,
    walls,
    spaces: rooms.map((r) => {
      const [x, y, w, h] = r.rect;
      return {
        id: id(r.id),
        kind: r.kind ?? "room",
        label: r.label,
        type: r.type,
        polygon: [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ],
      };
    }),
    connections,
    obstacles: [],
    voids: [],
    pois: pois.map((p, i) => ({
      id: id(`poi-${String(i)}`),
      kind: p.kind,
      at: p.at,
      space: id(p.room),
    })),
  };
}

export function blueprint(world) {
  const { building } = world;
  const { floors } = world;
  const ground = floors.findIndex((f) => f.start);
  return {
    format: "9to5-blueprint",
    version: 3,
    simplename: "Blueprint",
    building: {
      id: building.id,
      name: world.meta.name,
      units: "m",
      scale: { method: "known-measurement", estimated: false, notes: building.notes },
      wallHeightM: 3,
      floorToFloorM: 3.6,
    },
    floors: floors.map((f, i) => floorPlan(world, f, i)),
    connectors: (world.connectors ?? []).map((c) => ({
      id: `f1-connector-${c.kind}`,
      kind: c.kind,
      name: c.name,
      stops: c.stops.map((s) => ({ floor: `f${String(s.floor + 1)}-floor`, at: s.at })),
    })),
    starts: [{ floor: `f${String(ground + 1)}-floor`, at: floors[ground].start }],
    uncertain: [],
  };
}
