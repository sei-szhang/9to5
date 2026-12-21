import {
  checkBuildingInvariants,
  distanceToSegment,
  isSimplePolygon,
  polygonArea,
  polygonContains,
  type Vec2,
} from "../core";
import { compileBlueprint, hostSegments, PX_PER_M } from "./compile";
import type { PlanProblem } from "./problems";
import { checkContract } from "./validate-contract";
import {
  blueprintSchema,
  OUTSIDE,
  type Blueprint,
  type PlanConnection,
  type PlanFloor,
  type PlanSpace,
} from "./schema";

/** A connection must lie within this distance of each space it connects (wall plus slack). */
export const CONNECTION_REACH_M = 0.5;
type Out = PlanProblem[];
type P = readonly [number, number];

const err = (
  code: string,
  floorId: string | undefined,
  ids: string[],
  message: string,
  hint: string,
): PlanProblem => ({
  severity: "error",
  code,
  ...(floorId !== undefined ? { floorId } : {}),
  ids,
  message,
  hint,
});
const warn = (...a: Parameters<typeof err>): PlanProblem => ({ ...err(...a), severity: "warning" });

function edgeDistance(polygon: readonly P[], p: P): number {
  let best = Infinity;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    best = Math.min(best, distanceToSegment(p, a, b));
  });
  return best;
}

/** True when `p` is inside the space or within `reach` of its outline. */
export function touchesSpace(space: PlanSpace, p: P, reach = CONNECTION_REACH_M): boolean {
  return polygonContains(space.polygon, p) || edgeDistance(space.polygon, p) <= reach;
}

const spaceAt = (floor: PlanFloor, p: P): PlanSpace | undefined =>
  floor.spaces.find((s) => polygonContains(s.polygon, p));

function checkIds(plan: Blueprint, out: Out): void {
  const seen = new Map<string, string>();
  const levels = new Set<number>();
  const visit = (id: string, floorId?: string): void => {
    if (id === OUTSIDE)
      out.push(
        err("reserved-id", floorId, [id], `"${OUTSIDE}" is reserved.`, "Rename this element."),
      );
    else if (seen.has(id))
      out.push(
        err(
          "duplicate-id",
          floorId,
          [id],
          `ID ${id} is used more than once.`,
          "Give every element a unique id.",
        ),
      );
    seen.set(id, floorId ?? "");
  };
  for (const f of plan.floors) {
    visit(f.id);
    if (levels.has(f.level))
      out.push(
        err(
          "duplicate-level",
          f.id,
          [f.id],
          `Level ${f.level} is used twice.`,
          "Give each floor its own level.",
        ),
      );
    levels.add(f.level);
    for (const list of [f.walls, f.spaces, f.connections, f.obstacles, f.voids, f.pois])
      for (const e of list) visit(e.id, f.id);
  }
  for (const c of plan.connectors) visit(c.id);
}

function checkPolygons(floor: PlanFloor, out: Out): void {
  for (const e of [...floor.spaces, ...floor.obstacles, ...floor.voids]) {
    const poly = e.polygon as Vec2[];
    if (!isSimplePolygon(poly))
      out.push(
        err(
          "polygon-self-intersects",
          floor.id,
          [e.id],
          "Outline crosses itself.",
          "List the corners in order around the outline.",
        ),
      );
    else if (polygonArea(poly) < 0.01)
      out.push(
        err(
          "polygon-empty",
          floor.id,
          [e.id],
          "Outline has no area.",
          "Check the corner coordinates.",
        ),
      );
  }
  for (const w of floor.walls) {
    w.points.slice(1).forEach((p, i) => {
      const q = w.points[i] ?? p;
      if (p[0] === q[0] && p[1] === q[1])
        out.push(
          err(
            "wall-zero-length",
            floor.id,
            [w.id],
            `Segment ${i + 1} has zero length.`,
            "Remove the repeated point.",
          ),
        );
    });
  }
}

interface Seg {
  readonly a: Vec2;
  readonly b: Vec2;
}
const toPx = (p: P): Vec2 => [p[0] * PX_PER_M, p[1] * PX_PER_M];

function segmentsOf(floor: PlanFloor): Seg[] {
  return floor.walls.flatMap((w) =>
    w.points.slice(1).map((p, i) => ({ a: toPx(w.points[i] ?? p), b: toPx(p) })),
  );
}

function checkConnectionSpaces(floor: PlanFloor, c: PlanConnection, out: Out): void {
  const [a, b] = c.connects;
  if (a === b)
    out.push(
      err(
        "connection-same-space",
        floor.id,
        [c.id],
        `Connects ${a} to itself.`,
        "Name the two different spaces it joins.",
      ),
    );
  for (const id of c.connects) {
    if (id === OUTSIDE) continue;
    const space = floor.spaces.find((s) => s.id === id);
    if (!space)
      out.push(
        err(
          "connection-unknown-space",
          floor.id,
          [c.id, id],
          `Connects ${id}, which is not a space on ${floor.id}.`,
          'Use the id of a space on this floor, or "outside".',
        ),
      );
    else if (!touchesSpace(space, c.at))
      out.push(
        err(
          "connection-space-mismatch",
          floor.id,
          [c.id, id],
          `Declared to connect ${a} and ${b}, but its position [${c.at.join(", ")}] does not touch ${id}.`,
          `Move the connection onto the boundary of ${id}, or correct "connects".`,
        ),
      );
  }
}

function checkConnection(
  floor: PlanFloor,
  c: PlanConnection,
  segs: readonly Seg[],
  out: Out,
): void {
  checkConnectionSpaces(floor, c, out);
  if (c.kind !== "opening" && hostSegments(segs, toPx(c.at)).length === 0)
    out.push(
      err(
        "connection-off-wall",
        floor.id,
        [c.id],
        "Door is not on any wall.",
        "Put the door center on the wall line, or make it an opening.",
      ),
    );
  const extra = floor.spaces
    .filter((s) => !c.connects.includes(s.id) && touchesSpace(s, c.at, 0.25))
    .map((s) => s.id);
  if (extra.length > 0)
    out.push(
      warn(
        "connection-ambiguous",
        floor.id,
        [c.id, ...extra],
        `Also touches ${extra.join(", ")}, besides ${c.connects.join(" and ")}.`,
        "Correct the space subdivision or move it so it touches exactly the spaces it connects.",
      ),
    );
  if (c.kind !== "opening" && (c.width < 0.7 || c.width > 2.0))
    out.push(
      warn(
        "door-width-unusual",
        floor.id,
        [c.id],
        `Width ${c.width} m is outside 0.7–2.0 m.`,
        "Check the width and the plan scale.",
      ),
    );
}

function checkFloor(floor: PlanFloor, out: Out): void {
  checkPolygons(floor, out);
  const segs = segmentsOf(floor);
  for (const c of floor.connections) checkConnection(floor, c, segs, out);
  for (const p of floor.pois)
    if (p.space !== undefined && !floor.spaces.some((s) => s.id === p.space))
      out.push(
        err(
          "poi-unknown-space",
          floor.id,
          [p.id, p.space],
          `Space ${p.space} does not exist on ${floor.id}.`,
          "Use a space id from this floor.",
        ),
      );
  const labels = new Map<string, string>();
  for (const s of floor.spaces) {
    if (s.label === undefined) continue;
    const other = labels.get(s.label);
    if (other)
      out.push(
        warn(
          "duplicate-label",
          floor.id,
          [s.id, other],
          `Label "${s.label}" is used by ${other} and ${s.id}.`,
          "Check whether one label is a typo.",
        ),
      );
    labels.set(s.label, s.id);
  }
}

function checkConnectors(plan: Blueprint, floors: Map<string, PlanFloor>, out: Out): void {
  for (const c of plan.connectors) {
    const used = new Set<string>();
    for (const stop of c.stops) {
      const floor = floors.get(stop.floor);
      if (!floor) {
        out.push(
          err(
            "connector-unknown-floor",
            undefined,
            [c.id, stop.floor],
            `Stop on ${stop.floor}, which is not a floor.`,
            "Use a floor id from this file.",
          ),
        );
        continue;
      }
      if (used.has(stop.floor))
        out.push(
          err(
            "connector-duplicate-floor",
            stop.floor,
            [c.id],
            `Has two stops on ${stop.floor}.`,
            "Keep one stop per floor.",
          ),
        );
      used.add(stop.floor);
      if (!spaceAt(floor, stop.at))
        out.push(
          err(
            "connector-stop-outside",
            stop.floor,
            [c.id],
            `Stop at [${stop.at.join(", ")}] is not inside any space.`,
            "Place the stop on the landing, inside a corridor, lobby or room.",
          ),
        );
    }
    if (used.size < 2)
      out.push(
        err(
          "connector-single-floor",
          undefined,
          [c.id],
          "Links fewer than two floors.",
          "Add a stop on each floor it serves.",
        ),
      );
  }
}

function checkStarts(plan: Blueprint, floors: Map<string, PlanFloor>, out: Out): void {
  if (plan.starts.length === 0)
    out.push(
      err(
        "no-start",
        undefined,
        [],
        "The file has no start point.",
        'Add at least one entry to "starts".',
      ),
    );
  plan.starts.forEach((s, i) => {
    const floor = floors.get(s.floor);
    if (!floor)
      out.push(
        err(
          "start-unknown-floor",
          undefined,
          [`starts[${i}]`],
          `Start is on ${s.floor}, which is not a floor.`,
          "Use a floor id from this file.",
        ),
      );
    else if (!spaceAt(floor, s.at))
      out.push(
        err(
          "start-outside",
          s.floor,
          [`starts[${i}]`],
          `Start at [${s.at.join(", ")}] is not inside any space.`,
          "Move it inside a room, corridor or lobby.",
        ),
      );
  });
}

/** Reachability over the connection graph plus connectors, from every start. */
function checkReachability(plan: Blueprint, floors: Map<string, PlanFloor>, out: Out): void {
  const key = (f: string, s: string): string => `${f}/${s}`;
  const edges = new Map<string, string[]>();
  const link = (a: string, b: string): void => {
    edges.set(a, [...(edges.get(a) ?? []), b]);
    edges.set(b, [...(edges.get(b) ?? []), a]);
  };
  for (const f of plan.floors)
    for (const c of f.connections) link(key(f.id, c.connects[0]), key(f.id, c.connects[1]));
  const node = (s: { floor: string; at: P }): string[] => {
    const floor = floors.get(s.floor);
    const sp = floor && spaceAt(floor, s.at);
    return sp ? [key(s.floor, sp.id)] : [];
  };
  for (const c of plan.connectors) {
    const [first, ...rest] = c.stops.flatMap(node);
    if (first !== undefined) for (const k of rest) link(first, k);
  }
  const queue = plan.starts.flatMap(node);
  if (queue.length === 0) return;
  const seen = new Set(queue);
  for (let k = queue.shift(); k !== undefined; k = queue.shift())
    for (const n of edges.get(k) ?? [])
      if (!seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
  for (const f of plan.floors)
    for (const s of f.spaces) {
      if (!edges.has(key(f.id, s.id)))
        out.push(
          warn(
            "space-no-connection",
            f.id,
            [s.id],
            `${describe(s)} has no door or opening.`,
            "Add the missing connection, or ignore if it really is closed (it is kept, but unreachable).",
          ),
        );
      else if (!seen.has(key(f.id, s.id)))
        out.push(
          warn(
            "space-unreachable",
            f.id,
            [s.id],
            `${describe(s)} cannot be reached from any start.`,
            "Check the connections and stairs that should lead to it.",
          ),
        );
    }
}

const describe = (s: PlanSpace): string => `Space ${s.id}${s.label ? ` ("${s.label}")` : ""}`;

function checkCompiled(plan: Blueprint, out: Out): void {
  const spec = compileBlueprint(plan, { now: "2000-01-01T00:00:00.000Z", appVersion: "check" });
  for (const issue of checkBuildingInvariants(spec))
    out.push(
      err(
        `build-${issue.code.toLowerCase().replace(/_/g, "-")}`,
        undefined,
        issue.elementId ? [issue.elementId] : [],
        issue.message,
        "Fix the element named; this breaks the game build.",
      ),
    );
}

/** Result of {@link validateBlueprint}. */
export interface PlanCheck {
  /** The parsed plan, when the file matched the schema. */
  readonly plan?: Blueprint;
  readonly problems: readonly PlanProblem[];
  /** True when there are no errors (warnings allowed): the plan can be played. */
  readonly playable: boolean;
}

/** Parses untrusted JSON text and checks it against the schema and the geometry rules (SCR-028). */
export function validateBlueprintText(text: string): PlanCheck {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (e) {
    return {
      problems: [
        err(
          "not-json",
          undefined,
          [],
          `The file is not valid JSON (${(e as Error).message}).`,
          "Return only the JSON document.",
        ),
      ],
      playable: false,
    };
  }
  return validateBlueprint(json);
}

/** Checks a parsed JSON value. Schema problems stop the check; geometry problems are all listed. */
export function validateBlueprint(json: unknown): PlanCheck {
  const parsed = blueprintSchema.safeParse(json);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) =>
      err(
        "schema",
        undefined,
        [i.path.join(".") || "(root)"],
        i.message,
        "Match the 9to5-blueprint JSON Schema.",
      ),
    );
    return { problems, playable: false };
  }
  const plan = parsed.data;
  const out: Out = [];
  const floors = new Map(plan.floors.map((f) => [f.id, f]));
  checkIds(plan, out);
  plan.floors.forEach((f) => {
    checkFloor(f, out);
  });
  checkConnectors(plan, floors, out);
  checkStarts(plan, floors, out);
  checkReachability(plan, floors, out);
  checkContract(plan, out);
  if (plan.building.scale.estimated)
    out.push(
      warn(
        "scale-estimated",
        undefined,
        [],
        `Scale is estimated (${plan.building.scale.method}).`,
        "Confirm with a drawn dimension or scale bar and set estimated to false.",
      ),
    );
  if (!out.some((p) => p.severity === "error")) checkCompiled(plan, out);
  return { plan, problems: out, playable: !out.some((p) => p.severity === "error") };
}
