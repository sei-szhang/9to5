// Walls and doors for rooms of any shape, shared by the story world builders. A room has a `poly`
// (plan coordinates, clockwise on screen) or a `rect` [x, y, w, h]; walls follow the room edges, so
// an angled room is just a polygon.
const round = (n) => Math.round(n * 100) / 100;

export const polyOf = (r) => {
  if (r.poly) return r.poly;
  const [x, y, w, h] = r.rect;
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
};

const key = (p) => `${String(p[0])},${String(p[1])}`;
const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const along = (a, b, p) =>
  ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) /
  ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);

/** Each room edge cut at every corner that lies on it, with which rooms share the piece. */
function pieces(rooms) {
  const corners = rooms.flatMap(polyOf);
  const out = new Map();
  for (const r of rooms) {
    const poly = polyOf(r);
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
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
        if (seen) seen.rooms.push(r.id);
        else out.set(id, { a: p, b: q, rooms: [r.id] });
      }
    });
  }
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
      if (s.rooms.length > 1 !== t.rooms.length > 1 || !straight(s, t)) continue;
      const shared = [s.a, s.b].some((p) => [t.a, t.b].some((q) => key(p) === key(q)));
      if (!shared) continue;
      const ts = [s.a, s.b, t.a, t.b]
        .map((p) => [along(s.a, s.b, p), p])
        .sort((x, y) => x[0] - y[0]);
      out[i] = { a: ts[0][1], b: ts[ts.length - 1][1], rooms: s.rooms };
      out.splice(j, 1);
      j = i;
    }
  }
  return out;
}

/** The blueprint walls around and between `rooms`. */
export function wallsOf(rooms, id) {
  return joined(pieces(rooms)).map((w, k) => ({
    id: id(`wall-${String(k + 1)}`),
    kind: w.rooms.length > 1 ? "interior" : "exterior",
    ...(w.rooms.length > 1 ? {} : { thicknessM: 0.25 }),
    points: [w.a, w.b],
  }));
}

/**
 * Where an opening between two rooms goes: on the longest wall piece they share, `at` meters from
 * its west (or north) end, the middle when left out.
 */
export function between(room, other, at) {
  const shared = pieces([room, other]).filter((p) => p.rooms.length > 1);
  if (shared.length === 0) throw new Error(`${room.id} and ${other.id} share no wall`);
  const length = (p) => Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
  const piece = shared.reduce((x, y) => (length(y) > length(x) ? y : x));
  const [a, b] = [piece.a, piece.b].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const t = at === undefined ? 0.5 : at / length(piece);
  return [round(a[0] + (b[0] - a[0]) * t), round(a[1] + (b[1] - a[1]) * t)];
}

/** The point `r` meters from `[cx, cy]` at `deg`, clockwise from north (y runs down). */
export const polar = ([cx, cy], r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [round(cx + r * Math.sin(a)), round(cy - r * Math.cos(a))];
};
