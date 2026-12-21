import type { Blueprint, PlanFloor } from "../../plan";

type P = readonly [number, number];

/** Where an element is drawn: its floor and the points that bound it. */
export interface ElementPlace {
  readonly floorId: string;
  readonly points: readonly P[];
}

function floorPlaces(floor: PlanFloor, out: Map<string, ElementPlace>): void {
  const put = (id: string, points: readonly P[]): void => {
    out.set(`${floor.id}/${id}`, { floorId: floor.id, points });
    if (!out.has(id)) out.set(id, { floorId: floor.id, points });
  };
  for (const w of floor.walls) put(w.id, w.points);
  for (const s of [...floor.spaces, ...floor.obstacles, ...floor.voids]) put(s.id, s.polygon);
  for (const c of floor.connections) {
    const r = c.width / 2;
    put(c.id, [
      [c.at[0] - r, c.at[1] - r],
      [c.at[0] + r, c.at[1] + r],
    ]);
  }
  for (const p of floor.pois) put(p.id, [p.at]);
}

/** Index of element ids (and `floor/id`) to their place, for zooming to a problem. */
export function placeIndex(plan: Blueprint): Map<string, ElementPlace> {
  const out = new Map<string, ElementPlace>();
  plan.floors.forEach((f) => {
    floorPlaces(f, out);
  });
  for (const c of plan.connectors)
    for (const s of c.stops) {
      if (!out.has(c.id)) out.set(c.id, { floorId: s.floor, points: [s.at] });
      out.set(`${s.floor}/${c.id}`, { floorId: s.floor, points: [s.at] });
    }
  plan.starts.forEach((s, i) => {
    out.set(`starts[${i}]`, { floorId: s.floor, points: [s.at] });
  });
  return out;
}

/** SVG viewBox `x y w h` around points, padded by `pad` meters. */
export function viewBoxOf(points: readonly P[], pad: number): string {
  if (points.length === 0) return "0 0 10 10";
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  const w = Math.max(...xs) + pad - x0;
  const h = Math.max(...ys) + pad - y0;
  return `${x0} ${y0} ${w} ${h}`;
}

/** Every point of a floor (walls and spaces), for the whole-floor view. */
export function floorPoints(floor: PlanFloor): P[] {
  return [...floor.walls.flatMap((w) => w.points), ...floor.spaces.flatMap((s) => s.polygon)];
}
