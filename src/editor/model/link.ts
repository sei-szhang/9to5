import {
  pixelToPlan,
  type ConnectorSpec,
  type GameplayMarkers,
  type SimilarityTransform,
  type Vec2,
} from "../../core";
import type { BuildingDraft, EditorFloor } from "./draft";

/** Connector stops on different floors at most this far apart (plan meters) are grouped (doc 06 step 6). */
export const CONNECTOR_GROUP_M = 2;

/** A connector badge matched across two floors. */
export interface BadgePair {
  readonly kind: "stairs" | "elevator";
  readonly reference: Vec2;
  readonly floor: Vec2;
}

/**
 * Least-squares similarity mapping `pairs[i].floor → pairs[i].reference` (pixels to pixels), as
 * scale, rotation and translation. Needs ≥ 2 pairs that are not all at one point.
 */
export function fitSimilarity(pairs: readonly BadgePair[]): SimilarityTransform | undefined {
  if (pairs.length < 2) return undefined;
  const n = pairs.length;
  const mean = (f: (p: BadgePair) => number): number => pairs.reduce((s, p) => s + f(p), 0) / n;
  const sx = mean((p) => p.floor[0]);
  const sy = mean((p) => p.floor[1]);
  const rx = mean((p) => p.reference[0]);
  const ry = mean((p) => p.reference[1]);
  let a = 0;
  let b = 0;
  let norm = 0;
  for (const p of pairs) {
    const x = p.floor[0] - sx;
    const y = p.floor[1] - sy;
    const u = p.reference[0] - rx;
    const v = p.reference[1] - ry;
    a += x * u + y * v;
    b += x * v - y * u;
    norm += x * x + y * y;
  }
  if (norm < 1e-9) return undefined;
  const scale = Math.hypot(a, b) / norm;
  const rotationRad = Math.atan2(b, a);
  const cos = Math.cos(rotationRad) * scale;
  const sin = Math.sin(rotationRad) * scale;
  return {
    metersPerPixel: scale,
    rotationRad,
    translateM: [rx - (cos * sx - sin * sy), ry - (sin * sx + cos * sy)],
  };
}

/**
 * Pairs connector candidates of `floor` with those of `reference` by kind and relative layout:
 * tries every same-kind anchor pair as an offset and keeps the matching with the most pairs.
 */
export function matchBadges(reference: EditorFloor, floor: EditorFloor): BadgePair[] {
  const refScale = reference.transform.metersPerPixel;
  const ratio = floor.transform.metersPerPixel / refScale;
  const tolerancePx = CONNECTOR_GROUP_M / refScale;
  let best: BadgePair[] = [];
  for (const r0 of reference.connectorCandidates) {
    for (const f0 of floor.connectorCandidates) {
      if (r0.kind !== f0.kind) continue;
      const map = (p: Vec2): Vec2 => [
        r0.position[0] + (p[0] - f0.position[0]) * ratio,
        r0.position[1] + (p[1] - f0.position[1]) * ratio,
      ];
      const pairs: BadgePair[] = [];
      for (const f of floor.connectorCandidates) {
        const m = map(f.position);
        const r = reference.connectorCandidates.find(
          (c) =>
            c.kind === f.kind &&
            Math.hypot(c.position[0] - m[0], c.position[1] - m[1]) <= tolerancePx,
        );
        if (r) pairs.push({ kind: f.kind, reference: r.position, floor: f.position });
      }
      if (pairs.length > best.length) best = pairs;
    }
  }
  return best;
}

/**
 * Floor transform (pixel → plan meters) that puts `floor` on top of `reference` given a
 * pixel-to-pixel similarity `toReference` (floor pixels → reference pixels).
 */
export function alignedTransform(
  reference: EditorFloor,
  toReference: SimilarityTransform,
): EditorFloor["transform"] {
  const r = reference.transform;
  const s = toReference.metersPerPixel;
  const rot = r.rotationRad + toReference.rotationRad;
  const t = pixelToPlan(r, toReference.translateM);
  return { metersPerPixel: r.metersPerPixel * s, rotationRad: rot, translateM: [t[0], t[1]] };
}

/** Result of automatic alignment for one floor. */
export interface FloorAlignment {
  readonly floorId: string;
  readonly pairs: readonly BadgePair[];
  /** Undefined when fewer than two badges matched; the floor keeps its transform. */
  readonly transform: EditorFloor["transform"] | undefined;
}

/**
 * Automatic alignment (FR-EDT-06): each floor relative to the first (lowest) floor, from ≥ 2
 * matched connector badges. With one floor or too few matches, the transform is left alone.
 */
export function alignFloors(draft: BuildingDraft): FloorAlignment[] {
  const floors = [...draft.floors].sort((a, b) => a.level - b.level);
  const reference = floors[0];
  if (!reference) return [];
  return floors.slice(1).map((floor) => {
    const pairs = matchBadges(reference, floor);
    const fit = fitSimilarity(pairs);
    return { floorId: floor.id, pairs, transform: fit && alignedTransform(reference, fit) };
  });
}

/** Two-point manual alignment: maps floor pixels p1, p2 onto reference pixels q1, q2. */
export function alignByPoints(
  reference: EditorFloor,
  p1: Vec2,
  p2: Vec2,
  q1: Vec2,
  q2: Vec2,
): EditorFloor["transform"] | undefined {
  const fit = fitSimilarity([
    { kind: "stairs", floor: p1, reference: q1 },
    { kind: "stairs", floor: p2, reference: q2 },
  ]);
  return fit && alignedTransform(reference, fit);
}

/**
 * Connector suggestions (doc 06 step 6): candidates of all floors, in plan meters after
 * alignment, grouped by kind when ≤ {@link CONNECTOR_GROUP_M} apart, one stop per floor.
 * Groups that reach only one floor are dropped.
 */
export function suggestConnectors(draft: BuildingDraft): ConnectorSpec[] {
  interface Group {
    kind: "stairs" | "elevator";
    plan: Vec2;
    stops: ConnectorSpec["stops"][number][];
  }
  const groups: Group[] = [];
  for (const floor of [...draft.floors].sort((a, b) => a.level - b.level)) {
    for (const c of floor.connectorCandidates) {
      const plan = pixelToPlan(floor.transform, c.position);
      const group = groups.find(
        (g) =>
          g.kind === c.kind &&
          !g.stops.some((s) => s.floorId === floor.id) &&
          Math.hypot(g.plan[0] - plan[0], g.plan[1] - plan[1]) <= CONNECTOR_GROUP_M,
      );
      const stop = {
        floorId: floor.id,
        position: [c.position[0], c.position[1]] as [number, number],
        ...(c.poiId ? { poiId: c.poiId } : {}),
      };
      if (group) group.stops.push(stop);
      else groups.push({ kind: c.kind, plan, stops: [stop] });
    }
  }
  const counts = { stairs: 0, elevator: 0 };
  return groups
    .filter((g) => g.stops.length >= 2)
    .map((g) => {
      counts[g.kind] += 1;
      const n = counts[g.kind];
      const name = g.kind === "stairs" ? `Stair ${String.fromCharCode(64 + n)}` : `Elevator ${n}`;
      return { id: `${g.kind}-${n}`, kind: g.kind, name, stops: g.stops };
    });
}

/** Start desks pre-filled from every `workstation` POI (doc 06 step 5), when none are set yet. */
export function prefillStartDesks(draft: BuildingDraft): GameplayMarkers {
  if (draft.markers.startDesks.length > 0) return draft.markers;
  const startDesks = draft.floors.flatMap((f) =>
    f.pois
      .filter((p) => p.kind === "workstation")
      .map((p) => ({ floorId: f.id, poiId: p.id, position: p.position })),
  );
  return { ...draft.markers, startDesks };
}

/** One line of the gameplay readiness panel (FR-EDT-10). */
export interface ReadinessItem {
  readonly check: "water" | "restroom" | "kitchen" | "conference" | "start-desks" | "exit";
  readonly ok: boolean;
  /** Set for per-floor checks. */
  readonly floorId?: string;
}

/** Gameplay readiness (FR-EDT-10): warnings never block saving. */
export function readiness(draft: BuildingDraft): ReadinessItem[] {
  const items: ReadinessItem[] = [];
  for (const f of draft.floors) {
    const kinds = new Set(f.pois.map((p) => p.kind));
    const types = new Set(f.rooms.map((r) => r.type));
    items.push(
      { check: "water", floorId: f.id, ok: kinds.has("water") },
      { check: "restroom", floorId: f.id, ok: kinds.has("restroom") || types.has("restroom") },
      { check: "kitchen", floorId: f.id, ok: kinds.has("food") || types.has("kitchen") },
    );
  }
  const all = draft.floors;
  items.push(
    { check: "conference", ok: all.some((f) => f.rooms.some((r) => r.type === "conference")) },
    { check: "start-desks", ok: draft.markers.startDesks.length >= 3 },
    {
      check: "exit",
      ok: all.some(
        (f) => f.doors.some((d) => d.leadsOutside) || f.pois.some((p) => p.kind === "exit"),
      ),
    },
  );
  return items;
}
