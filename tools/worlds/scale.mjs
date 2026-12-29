// Makes a story world's building larger without changing its rooms or layout. A world sets `scale`,
// a length factor: walls, doors, stairs and pictures move by it, while furniture keeps its size and
// stays as it was to the wall it stood against and to the things it stood with.
import { polyOf } from "./geometry.mjs";

const round = (n) => Math.round(n * 100) / 100;

/** Things nearer to each other than this stay together, and a thing this near a wall stays by it. */
const TOGETHER_M = 1;

export const scalePoint = (p, k) => [round(p[0] * k), round(p[1] * k)];

/** The blueprint with every plan position scaled; door widths and wall thickness stay. */
export function scaleBlueprint(spec, k) {
  if (k === 1) return spec;
  const at = (x) => ({ ...x, at: scalePoint(x.at, k) });
  return {
    ...spec,
    floors: spec.floors.map((f) => ({
      ...f,
      walls: f.walls.map((w) => ({ ...w, points: w.points.map((p) => scalePoint(p, k)) })),
      spaces: f.spaces.map((s) => ({ ...s, polygon: s.polygon.map((p) => scalePoint(p, k)) })),
      connections: f.connections.map(at),
      pois: f.pois.map(at),
    })),
    connectors: spec.connectors.map((c) => ({ ...c, stops: c.stops.map(at) })),
    starts: spec.starts.map(at),
  };
}

const boundsOf = (points) =>
  [0, 1].map((i) => {
    const list = points.map((p) => p[i]);
    return [Math.min(...list), Math.max(...list)];
  });

const inside = ([x, y], poly) =>
  poly.reduce((odd, [ax, ay], i) => {
    const [bx, by] = poly[(i + poly.length - 1) % poly.length];
    const crosses = ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax;
    return crosses ? !odd : odd;
  }, false);

/** The corners of a thing's footprint; `size` is [width, depth] before it is turned. */
function corners({ at, size: [w, d], yawDeg }) {
  const turn = (yawDeg * Math.PI) / 180;
  const [c, s] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
  const [hw, hd] = [(w * c + d * s) / 2, (w * s + d * c) / 2];
  return [
    [at[0] - hw, at[1] - hd],
    [at[0] + hw, at[1] - hd],
    [at[0] + hw, at[1] + hd],
    [at[0] - hw, at[1] + hd],
  ];
}

/** Whether two footprints are within {@link TOGETHER_M} of each other. */
function near(a, b) {
  const [ax, ay] = boundsOf(corners(a));
  const [bx, by] = boundsOf(corners(b));
  const gap = (s, t) => Math.max(0, s[0] - t[1], t[0] - s[1]);
  return Math.hypot(gap(ax, bx), gap(ay, by)) < TOGETHER_M;
}

/** How far a group moves along one axis: with its wall when it has one, else with its middle. */
function shift([lo, hi], [wallLo, wallHi], k) {
  const [before, after] = [lo - wallLo, wallHi - hi];
  const byLo = before <= TOGETHER_M;
  const byHi = after <= TOGETHER_M;
  if (byLo && !byHi) return (k - 1) * wallLo;
  if (byHi && !byLo) return (k - 1) * wallHi;
  return ((k - 1) * (lo + hi)) / 2;
}

/**
 * New plan positions for the things in one room, given as `{ at, size, yawDeg }`. A group that
 * would end outside an angled wall moves with its middle instead, which keeps it inside.
 */
export function spread(room, things, k) {
  if (k === 1) return things.map((t) => t.at);
  const poly = polyOf(room);
  const scaled = poly.map((p) => scalePoint(p, k));
  const walls = boundsOf(poly);
  const group = things.map((_, i) => i);
  things.forEach((a, i) => {
    things.slice(0, i).forEach((b, j) => {
      if (!near(a, b) || group[i] === group[j]) return;
      const from = group[i];
      group.forEach((g, n) => (g === from ? (group[n] = group[j]) : g));
    });
  });
  const out = [];
  for (const g of new Set(group)) {
    const members = things.map((_, i) => i).filter((i) => group[i] === g);
    const box = boundsOf(members.flatMap((i) => corners(things[i])));
    const move = [0, 1].map((axis) => shift(box[axis], walls[axis], k));
    const moved = (i) => [round(things[i].at[0] + move[0]), round(things[i].at[1] + move[1])];
    const fits = members.every((i) => inside(moved(i), scaled));
    const middle = [0, 1].map((axis) => ((k - 1) * (box[axis][0] + box[axis][1])) / 2);
    for (const i of members)
      out[i] = fits
        ? moved(i)
        : [round(things[i].at[0] + middle[0]), round(things[i].at[1] + middle[1])];
  }
  return out;
}
