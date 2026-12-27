// The mill's plan: round and eight-sided floors as short straight walls (angles clockwise from
// north, y down), written out as a three floor blueprint.
export const C = [7.5, 7.5];
const round = (n) => Math.round(n * 100) / 100;

/** The point `r` meters from the mill's axis at `deg`. */
export const polar = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [round(C[0] + r * Math.sin(a)), round(C[1] - r * Math.cos(a))];
};

/** Points along a circle from `from` to `to` degrees in `n` straight pieces. */
export const arc = (r, from, to, n) =>
  Array.from({ length: n + 1 }, (_, i) => polar(r, from + ((to - from) * i) / n));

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
      const ends = [s.a, s.b, t.a, t.b];
      const shared = [s.a, s.b].some((p) => [t.a, t.b].some((q) => key(p) === key(q)));
      if (!shared) continue;
      const ts = ends.map((p) => [along(s.a, s.b, p), p]).sort((x, y) => x[0] - y[0]);
      out[i] = { a: ts[0][1], b: ts[ts.length - 1][1], uses: s.uses };
      out.splice(j, 1);
      j = i;
    }
  }
  return out;
}

export function blueprint({ name, building, floors, rooms, stair, start, exit }) {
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
      const id = (s) => `f${level}-${s}`;
      const mine = rooms.filter((r) => (r.level ?? 1) === level);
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
        id: `f${level}-floor`,
        label: f.label,
        description: f.description,
        level,
        elevationM: i * 3.6,
        wallHeightM: 3,
        walls: joined(pieces(mine)).map((w, k) => ({
          id: id(`wall-${k + 1}`),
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
            ? [{ id: "f1-poi-0", kind: "exit", at: exit.sign, space: id(exit.room) }]
            : [],
      };
    }),
    connectors: [
      {
        id: "f1-connector-stairs",
        kind: "stairs",
        name: "Spiral stair",
        stops: floors.map((_, i) => ({ floor: `f${i + 1}-floor`, at: stair })),
      },
    ],
    starts: [{ floor: "f1-floor", at: start }],
    uncertain: [],
  };
}
