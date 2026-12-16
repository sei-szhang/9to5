import type { ConnectorSpec, GameplayMarkers, Vec2 } from "../../core";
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
 * that floor removes it, anywhere else adds one. Play samples one of them at random.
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
  const startDesks =
    hit >= 0
      ? desks.filter((_, i) => i !== hit)
      : [...desks, { floorId, position: [position[0], position[1]] as [number, number] }];
  return { ...draft.markers, startDesks };
}

/** The stairs or elevator mark (POI badge or connector candidate) nearest a click, if any. */
export function pickConnector(floor: EditorFloor, position: Vec2): ConnectorPick | undefined {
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
  let bestD = PICK_RADIUS_PX;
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
