// The tower's plan: a rectangular floor or a round one as straight walls, written out as a five
// floor blueprint with one stair and one lift. Angles run clockwise from north, y down.

export const round = (n) => Math.round(n * 100) / 100;

/** The point `r` meters from `[cx, cy]` at `deg`. */
export const polar = ([cx, cy], r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [round(cx + r * Math.sin(a)), round(cy - r * Math.cos(a))];
};

export const box = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

const key = (p) => `${String(p[0])},${String(p[1])}`;
const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const along = (a, b, p) =>
  ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) /
  ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);

/** Each room edge cut at every corner that lies on it, with how many rooms share the piece. */
function pieces(rooms) {
  const corners = rooms.flatMap((r) => r.poly);
  const out = new Map();
  for (const r of rooms)
    r.poly.forEach((a, i) => {
      const b = r.poly[(i + 1) % r.poly.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const cuts = corners
        .filter((p) => Math.abs(cross(a, b, p)) / len < 0.02)
        .map((p) => [along(a, b, p), p])
        .filter(([t]) => t > 0.001 && t < 0.999)
        .sort((x, y) => x[0] - y[0])
        .map(([, p]) => p);
      const path = [a, ...cuts, b];
      for (let k = 0; k + 1 < path.length; k += 1) {
        const [p, q] = [path[k], path[k + 1]];
        if (key(p) === key(q)) continue;
        const id = [key(p), key(q)].sort().join(" ");
        const seen = out.get(id);
        if (seen) seen.uses += 1;
        else out.set(id, { a: p, b: q, uses: 1 });
      }
    });
  return [...out.values()];
}

/** Joins pieces of one kind that run on in a straight line, so a door sits in one wall. */
function joined(list) {
  const out = list.map((p) => ({ ...p }));
  const straight = (s, t) =>
    Math.abs(cross(s.a, s.b, t.a)) < 0.01 && Math.abs(cross(s.a, s.b, t.b)) < 0.01;
  for (let i = 0; i < out.length; i += 1) {
    for (let j = i + 1; j < out.length; j += 1) {
      const [s, t] = [out[i], out[j]];
      if (s.uses > 1 !== t.uses > 1 || !straight(s, t)) continue;
      if (![s.a, s.b].some((p) => [t.a, t.b].some((q) => key(p) === key(q)))) continue;
      const ends = [s.a, s.b, t.a, t.b]
        .map((p) => [along(s.a, s.b, p), p])
        .sort((x, y) => x[0] - y[0]);
      out[i] = { a: ends[0][1], b: ends[ends.length - 1][1], uses: s.uses };
      out.splice(j, 1);
      j = i;
    }
  }
  return out;
}

/** `rooms` carry `level`, `poly` and `door: { to, at, width?, kind? }`. */
export function blueprint({ name, building, floors, rooms, stairs, lift, start, exit }) {
  return {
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
    floors: floors.map((f, i) => {
      const level = i + 1;
      const id = (s) => `f${String(level)}-${s}`;
      const mine = rooms.filter((r) => r.level === level);
      const connections = mine
        .filter((r) => r.door)
        .map((r) => ({
          id: id(`door-${r.id}`),
          kind: r.door.kind ?? "door",
          at: r.door.at,
          width: r.door.width ?? 1.1,
          connects: [id(r.id), id(r.door.to)],
        }));
      if (level === 1)
        connections.push({
          id: "f1-exit",
          kind: "double-door",
          at: exit.at,
          width: 1.8,
          connects: [id(exit.room), "outside"],
        });
      return {
        id: `f${String(level)}-floor`,
        label: f.label,
        description: f.description,
        level,
        elevationM: round(i * 3.6),
        wallHeightM: 3,
        walls: joined(pieces(mine)).map((w, k) => ({
          id: id(`wall-${String(k + 1)}`),
          kind: w.uses > 1 ? "interior" : "exterior",
          ...(w.uses > 1 ? {} : { thicknessM: 0.25 }),
          points: [w.a, w.b],
        })),
        spaces: mine.map((r) => ({
          id: id(r.id),
          kind: r.kind ?? "room",
          label: r.label,
          type: r.type,
          polygon: r.poly,
        })),
        connections,
        obstacles: [],
        voids: [],
        pois:
          level === 1
            ? [{ id: "f1-poi-exit", kind: "exit", at: exit.sign, space: id(exit.room) }]
            : [],
      };
    }),
    connectors: [
      ["stairs", "Stairs", stairs],
      ["elevator", "Lift", lift],
    ].map(([kind, label, at]) => ({
      id: `f1-connector-${kind}`,
      kind,
      name: label,
      stops: floors.map((_, i) => ({ floor: `f${String(i + 1)}-floor`, at: at[i] })),
    })),
    starts: [{ floor: "f2-floor", at: start }],
    uncertain: [],
  };
}
