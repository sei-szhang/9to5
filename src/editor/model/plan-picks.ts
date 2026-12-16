import { polygonContains, type ConnectorSpec, type GameplayMarkers, type Vec2 } from "../../core";
import type { BuildingDraft, EditorFloor } from "./draft";

/** How close (image pixels) a click must be to hit a start point or a stairs/elevator mark. */
export const PICK_RADIUS_PX = 18;

/** A stairs or elevator spot picked on a floor plan. */
export interface ConnectorPick {
  readonly floorId: string;
  readonly kind: "stairs" | "elevator";
  readonly position: Vec2;
  readonly poiId?: string;
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/**
 * Start points placed by clicking the plan (issue #36): a click near an existing start point on
 * that floor removes it, anywhere else adds one. Play samples one of them at random. The first
 * point placed by hand replaces the automatic ones (desks pre-filled from workstation icons and
 * any spawn marker), so play starts where the user clicked.
 */
export function toggleStartPoint(
  draft: BuildingDraft,
  floorId: string,
  position: Vec2,
): GameplayMarkers {
  const desks = draft.markers.startDesks;
  const hit = desks.findIndex(
    (d) => d.floorId === floorId && dist(d.position, position) <= PICK_RADIUS_PX,
  );
  if (hit >= 0) return { ...draft.markers, startDesks: desks.filter((_, i) => i !== hit) };
  const manual = desks.filter((d) => d.poiId === undefined);
  const added = { floorId, position: [position[0], position[1]] as [number, number] };
  const { spawn: _spawn, ...rest } = draft.markers;
  return { ...rest, startDesks: [...manual, added] };
}

/** Whether a wall lies along the ray from `p` in direction `d` (image pixels). */
function wallAlong(floor: EditorFloor, p: Vec2, d: Vec2): boolean {
  return floor.walls.some((w) => {
    // Ray p + t·d against segment a + s·(b − a), t > 0, 0 ≤ s ≤ 1.
    const e: Vec2 = [w.b[0] - w.a[0], w.b[1] - w.a[1]];
    const den = d[0] * e[1] - d[1] * e[0];
    if (Math.abs(den) < 1e-9) return false;
    const q: Vec2 = [w.a[0] - p[0], w.a[1] - p[1]];
    const t = (q[0] * e[1] - q[1] * e[0]) / den;
    const s = (q[0] * d[1] - q[1] * d[0]) / den;
    return t > 0 && s >= 0 && s <= 1;
  });
}

/**
 * Whether a plan point is inside the building (issue #2 feedback): inside a room, or with walls
 * on all four sides of it (rooms the importer missed still count).
 */
export function insideBuilding(floor: EditorFloor, p: Vec2): boolean {
  if (floor.rooms.some((r) => polygonContains(r.polygon, p))) return true;
  const dirs: Vec2[] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  return dirs.every((d) => wallAlong(floor, p, d));
}

/** The stairs or elevator mark (POI badge or connector candidate) nearest a click, if any. */
export function pickConnector(
  floor: EditorFloor,
  position: Vec2,
  radiusPx = PICK_RADIUS_PX,
): ConnectorPick | undefined {
  const marks: ConnectorPick[] = [
    ...floor.pois
      .filter((p) => p.kind.startsWith("stairs") || p.kind === "elevator")
      .map((p) => ({
        floorId: floor.id,
        kind: p.kind === "elevator" ? ("elevator" as const) : ("stairs" as const),
        position: p.position,
        poiId: p.id,
      })),
    ...floor.connectorCandidates.map((c) => ({
      floorId: floor.id,
      kind: c.kind,
      position: c.position,
      ...(c.poiId ? { poiId: c.poiId } : {}),
    })),
  ];
  let best: ConnectorPick | undefined;
  let bestD = radiusPx;
  for (const m of marks) {
    const d = dist(m.position, position);
    if (d <= bestD) [best, bestD] = [m, d];
  }
  return best;
}

function stop(p: ConnectorPick): ConnectorSpec["stops"][number] {
  const position: [number, number] = [p.position[0], p.position[1]];
  return { floorId: p.floorId, position, ...(p.poiId ? { poiId: p.poiId } : {}) };
}

/** The name a new connector of `kind` gets, such as "Stair B" (issue #2 feedback: label picks). */
export function nextConnectorName(
  kind: "stairs" | "elevator",
  existing: readonly ConnectorSpec[],
): string {
  return nextName(kind, existing).name;
}

function nextName(
  kind: "stairs" | "elevator",
  existing: readonly ConnectorSpec[],
): {
  id: string;
  name: string;
} {
  const ids = new Set(existing.map((c) => c.id));
  let n = 1;
  while (ids.has(`${kind}-${n}`)) n += 1;
  return {
    id: `${kind}-${n}`,
    name:
      kind === "stairs" ? `Stair ${String.fromCharCode(64 + Math.min(n, 26))}` : `Elevator ${n}`,
  };
}

/**
 * Links two picked marks on different floors (issue #36). If `from` is already a stop of a
 * connector, `to` joins that connector (replacing its stop on `to`'s floor); otherwise a new
 * connector of `from`'s kind is created. Returns undefined when both are on one floor.
 */
export function linkPicks(
  draft: BuildingDraft,
  from: ConnectorPick,
  to: ConnectorPick,
): ConnectorSpec[] | undefined {
  if (from.floorId === to.floorId) return undefined;
  const near = (c: ConnectorSpec, p: ConnectorPick): boolean =>
    c.stops.some((s) => s.floorId === p.floorId && dist(s.position, p.position) <= PICK_RADIUS_PX);
  // `to` leaves any connector it was in, so one mark is never in two connectors.
  const others = draft.connectors
    .map((c) =>
      near(c, to) && !near(c, from)
        ? { ...c, stops: c.stops.filter((s) => s.floorId !== to.floorId) }
        : c,
    )
    .filter((c) => c.stops.length >= 2 || near(c, from));
  const host = others.find((c) => near(c, from));
  if (host) {
    const stops = [...host.stops.filter((s) => s.floorId !== to.floorId), stop(to)];
    return others.map((c) => (c === host ? { ...c, stops } : c));
  }
  const { id, name } = nextName(from.kind, others);
  return [...others, { id, kind: from.kind, name, stops: [stop(from), stop(to)] }];
}
