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

/** A rectangle in plan meters: the part of a floor the map shows. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** The box around points, padded by `pad` meters. */
export function boxOf(points: readonly P[], pad: number): Box {
  if (points.length === 0) return { x: 0, y: 0, w: 10, h: 10 };
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y };
}

/** Where an element with `preserveAspectRatio` "xMidYMid meet" draws `box`, in screen pixels. */
export interface Screen {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Screen pixels per meter. */
export function pixelsPerMeter(box: Box, screen: Screen): number {
  return Math.min(screen.width / box.w, screen.height / box.h) || 1;
}

/** The plan point under a screen point. */
export function planPoint(box: Box, screen: Screen, at: P): P {
  const s = pixelsPerMeter(box, screen);
  return [
    box.x + (at[0] - screen.left - (screen.width - box.w * s) / 2) / s,
    box.y + (at[1] - screen.top - (screen.height - box.h * s) / 2) / s,
  ];
}

/** `box` scaled by `factor` (below 1 zooms in) keeping `about` in place, within the limits. */
export function zoomBox(box: Box, about: P, factor: number, minW: number, maxW: number): Box {
  const w = Math.min(maxW, Math.max(minW, box.w * factor));
  const k = w / box.w;
  return {
    x: about[0] - (about[0] - box.x) * k,
    y: about[1] - (about[1] - box.y) * k,
    w,
    h: box.h * k,
  };
}

function inside(point: P, polygon: readonly P[]): boolean {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i] ?? [0, 0];
    const [bx, by] = polygon[j] ?? [0, 0];
    if (
      ay > point[1] !== by > point[1] &&
      point[0] < ax + ((point[1] - ay) / (by - ay)) * (bx - ax)
    )
      hit = !hit;
  }
  return hit;
}

function area(polygon: readonly P[]): number {
  return Math.abs(
    polygon.reduce((sum, [x, y], i) => {
      const [nx, ny] = polygon[(i + 1) % polygon.length] ?? [0, 0];
      return sum + x * ny - nx * y;
    }, 0) / 2,
  );
}

/** The space under a plan point; the smallest one where spaces overlap. */
export function spaceAt(floor: PlanFloor, point: P): string | undefined {
  return floor.spaces
    .filter((s) => inside(point, s.polygon))
    .sort((a, b) => area(a.polygon) - area(b.polygon))[0]?.id;
}

/** One line of counts for a floor, such as "4 rooms · 5 doors". */
export function floorStats(plan: Blueprint, floor: PlanFloor): string {
  const rooms = floor.spaces.filter((s) => s.kind === "room").length;
  const openings = floor.connections.filter((c) => c.kind === "opening").length;
  const here = plan.connectors.filter((c) => c.stops.some((s) => s.floor === floor.id));
  const stairs = here.filter((c) => c.kind === "stairs").length;
  const count = (n: number, one: string, many = `${one}s`): string =>
    `${String(n)} ${n === 1 ? one : many}`;
  return [
    count(rooms, "room"),
    count(floor.spaces.length - rooms, "other area"),
    count(floor.connections.length - openings, "door"),
    count(openings, "opening"),
    count(stairs, "stairway"),
    count(here.length - stairs, "elevator"),
  ].join(" · ");
}

/** Every point of a floor (walls and spaces), for the whole-floor view. */
export function floorPoints(floor: PlanFloor): P[] {
  return [...floor.walls.flatMap((w) => w.points), ...floor.spaces.flatMap((s) => s.polygon)];
}
