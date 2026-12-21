import { distanceToSegment, polygonContains, type Vec2 } from "../core";
import type { PlanProblem } from "./problems";
import {
  OUTSIDE,
  type Blueprint,
  type PlanConnection,
  type PlanFloor,
  type PlanSpace,
} from "./schema";

/**
 * Cross-object checks of the revised blueprint v1 contract (docs/blueprint-spec/authoring-handoff.md):
 * ID prefixes, display names, room numbers in names, overlaps, stacked elevator stops, exits and
 * gameplay access through secure doors. JSON Schema cannot express these.
 */
type Out = PlanProblem[];
type P = readonly [number, number];

const problem = (
  severity: PlanProblem["severity"],
  code: string,
  floorId: string | undefined,
  ids: string[],
  message: string,
  hint: string,
): PlanProblem => ({
  severity,
  code,
  ...(floorId !== undefined ? { floorId } : {}),
  ids,
  message,
  hint,
});

/** `fb` or `f<n>`: the part of an ID before the first dash. */
export const idPrefix = (id: string): string => id.slice(0, id.indexOf("-"));

/** True when a connection is secure: either connected space on its floor is restricted. */
export function isSecureConnection(floor: PlanFloor, c: PlanConnection): boolean {
  return c.connects.some(
    (id) => id !== OUTSIDE && floor.spaces.some((s) => s.id === id && s.restricted),
  );
}

function checkPrefixes(plan: Blueprint, out: Out): void {
  const owners = new Map<string, string>();
  for (const f of plan.floors) {
    const prefix = idPrefix(f.id);
    const other = owners.get(prefix);
    if (prefix === "fb" || other !== undefined)
      out.push(
        problem(
          "error",
          "floor-prefix",
          f.id,
          [f.id, ...(other ? [other] : [])],
          prefix === "fb"
            ? "A floor ID must start with f<number>-, not fb-."
            : `Floors ${other ?? ""} and ${f.id} share the prefix ${prefix}-.`,
          "Give each floor its own f<number>- prefix.",
        ),
      );
    owners.set(prefix, f.id);
    for (const list of [f.walls, f.spaces, f.connections, f.obstacles, f.voids, f.pois])
      for (const e of list)
        if (idPrefix(e.id) !== prefix)
          out.push(
            problem(
              "error",
              "id-wrong-floor-prefix",
              f.id,
              [e.id],
              `${e.id} belongs to ${f.id} but does not start with ${prefix}-.`,
              `Rename it with the ${prefix}- prefix and update every reference.`,
            ),
          );
  }
  for (const c of plan.connectors) {
    const served = c.stops.map((s) => idPrefix(s.floor));
    if (!served.includes(idPrefix(c.id)))
      out.push(
        problem(
          "error",
          "id-wrong-floor-prefix",
          undefined,
          [c.id],
          `Connector ${c.id} should use the prefix of the first floor it serves (${served[0] ?? "?"}-).`,
          "Rename it and update every reference.",
        ),
      );
  }
}

const normalizeName = (name: string): string => name.trim().replace(/\s+/g, " ").toLowerCase();
const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Room numbers in a label: the tokens with a digit (`X-742`, `341A`; grouped `341/342`). */
export function roomNumbers(label: string): string[] {
  return label.split(/[\s,;/&+]+|\band\b/i).filter((t) => /\d/.test(t));
}

/** True when `token` appears in `name` as a whole identifier (`341` does not match `3410`). */
export const nameHasNumber = (name: string, token: string): boolean =>
  new RegExp(`(?<![A-Za-z0-9])${escapeRe(token)}(?![A-Za-z0-9])`, "i").test(name);

function checkNames(floor: PlanFloor, out: Out): void {
  const names = new Map<string, string>();
  for (const s of floor.spaces) {
    const key = normalizeName(s.name);
    const other = names.get(key);
    if (other !== undefined)
      out.push(
        problem(
          "error",
          "duplicate-name",
          floor.id,
          [s.id, other],
          `Name "${s.name}" is used by ${other} and ${s.id} on this floor.`,
          "Make each space name unique on its floor (for corridors, name the location).",
        ),
      );
    names.set(key, s.id);
    const missing = roomNumbers(s.label ?? "").filter((t) => !nameHasNumber(s.name, t));
    if (missing.length > 0)
      out.push(
        problem(
          "warning",
          "name-missing-room-number",
          floor.id,
          [s.id],
          `Name "${s.name}" does not show room number ${missing.join(", ")} from its label.`,
          `Put the room number in the name, for example "${s.name} ${missing.join("/")}".`,
        ),
      );
  }
}

const OVERLAP_STEP_M = 0.2;
const OVERLAP_EDGE_M = 0.05;

function bbox(poly: readonly P[]): [number, number, number, number] {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

const nearEdge = (poly: readonly P[], p: Vec2): boolean =>
  poly.some((a, i) => distanceToSegment(p, a, poly[(i + 1) % poly.length] ?? a) < OVERLAP_EDGE_M);

/** Approximate shared area in m², sampled on a 0.2 m grid; shared edges count as zero. */
export function overlapArea(a: readonly P[], b: readonly P[]): number {
  const [ax0, ay0, ax1, ay1] = bbox(a);
  const [bx0, by0, bx1, by1] = bbox(b);
  const x0 = Math.max(ax0, bx0);
  const y0 = Math.max(ay0, by0);
  const x1 = Math.min(ax1, bx1);
  const y1 = Math.min(ay1, by1);
  if (x1 - x0 <= OVERLAP_EDGE_M || y1 - y0 <= OVERLAP_EDGE_M) return 0;
  let hits = 0;
  for (let x = x0 + OVERLAP_STEP_M / 2; x < x1; x += OVERLAP_STEP_M)
    for (let y = y0 + OVERLAP_STEP_M / 2; y < y1; y += OVERLAP_STEP_M) {
      const p: Vec2 = [x, y];
      if (polygonContains(a, p) && polygonContains(b, p) && !nearEdge(a, p) && !nearEdge(b, p))
        hits++;
    }
  return hits * OVERLAP_STEP_M * OVERLAP_STEP_M;
}

const MIN_OVERLAP_M2 = 0.1;

function checkOverlaps(floor: PlanFloor, out: Out): void {
  floor.spaces.forEach((s, i) => {
    for (const t of floor.spaces.slice(i + 1)) {
      const area = overlapArea(s.polygon, t.polygon);
      if (area >= MIN_OVERLAP_M2)
        out.push(
          problem(
            "error",
            "space-overlap",
            floor.id,
            [s.id, t.id],
            `${s.id} and ${t.id} overlap by about ${area.toFixed(1)} m².`,
            "Walkable spaces must not overlap: trim one outline to the shared boundary.",
          ),
        );
    }
    for (const v of floor.voids) {
      const area = overlapArea(s.polygon, v.polygon);
      if (area >= MIN_OVERLAP_M2)
        out.push(
          problem(
            "error",
            "space-in-void",
            floor.id,
            [s.id, v.id],
            `${s.id} lies inside void ${v.id} (about ${area.toFixed(1)} m²).`,
            "A void is open to the floor below: remove the walkable space there or shrink the void.",
          ),
        );
    }
  });
}

const STACK_TOLERANCE_M = 0.3;

function checkElevatorStacks(plan: Blueprint, out: Out): void {
  for (const c of plan.connectors) {
    if (c.kind !== "elevator") continue;
    const [first, ...rest] = c.stops;
    if (!first) continue;
    const off = rest.find(
      (s) => Math.hypot(s.at[0] - first.at[0], s.at[1] - first.at[1]) > STACK_TOLERANCE_M,
    );
    if (off)
      out.push(
        problem(
          "warning",
          "elevator-stops-misaligned",
          off.floor,
          [c.id],
          `Elevator stops on ${first.floor} and ${off.floor} are ${Math.hypot(off.at[0] - first.at[0], off.at[1] - first.at[1]).toFixed(2)} m apart.`,
          "An elevator car is stacked: use the same x, y on every floor it serves.",
        ),
      );
  }
}

/** The elevator connector whose stop on this floor lies in the space, if any. */
const carOf = (plan: Blueprint, floorId: string, space: PlanSpace): string | undefined =>
  plan.connectors.find(
    (k) =>
      k.kind === "elevator" &&
      k.stops.some((st) => st.floor === floorId && polygonContains(space.polygon, st.at)),
  )?.id;

/**
 * `elevator-door` connections (SCR-037): both ends must be spaces of this floor, and exactly one
 * of them is an elevator car (holds a stop of an elevator connector). An ordinary door into a car
 * still works, but as an ordinary door.
 */
function checkElevatorDoors(plan: Blueprint, out: Out): void {
  for (const f of plan.floors)
    for (const c of f.connections) {
      const ends = c.connects.map((id) => f.spaces.find((s) => s.id === id));
      const cars = ends.flatMap((s) => (s && carOf(plan, f.id, s) ? [s.id] : []));
      if (c.kind !== "elevator-door") {
        if (c.kind !== "opening" && cars.length > 0)
          out.push(
            problem(
              "warning",
              "elevator-door-kind",
              f.id,
              [c.id, ...cars],
              `${c.id} leads into elevator car ${cars.join(", ")} but is an ordinary ${c.kind}.`,
              'Set its kind to "elevator-door" so it renders as an elevator door.',
            ),
          );
        continue;
      }
      if (ends.some((s) => s === undefined)) {
        out.push(
          problem(
            "error",
            "elevator-door-outside",
            f.id,
            [c.id],
            `${c.id} is an elevator-door but does not connect two spaces on ${f.id}.`,
            'Connect the car and the foyer or corridor on the same floor; "outside" is not allowed.',
          ),
        );
      } else if (cars.length !== 1)
        out.push(
          problem(
            "error",
            cars.length === 0 ? "elevator-door-no-car" : "elevator-door-two-cars",
            f.id,
            [c.id, ...cars],
            cars.length === 0
              ? `${c.id} is an elevator-door but neither connected space holds an elevator stop.`
              : `${c.id} connects two elevator cars (${cars.join(", ")}).`,
            "Exactly one connected space is the car, with its connector stop inside it.",
          ),
        );
    }
}

function checkExits(floor: PlanFloor, out: Out): void {
  const exterior = floor.walls.filter((w) => w.kind === "exterior");
  for (const c of floor.connections) {
    if (!c.connects.includes(OUTSIDE)) continue;
    const onExterior = exterior.some((w) =>
      w.points.slice(1).some((p, i) => distanceToSegment(c.at, w.points[i] ?? p, p) <= 0.25),
    );
    if (!onExterior)
      out.push(
        problem(
          "warning",
          "exit-not-on-exterior-wall",
          floor.id,
          [c.id],
          `${c.id} leads outside but is not on an exterior wall.`,
          'Put it on the exterior wall, or connect it to the indoor space instead of "outside".',
        ),
      );
  }
}

const spaceAtStop = (plan: Blueprint, s: { floor: string; at: P }) =>
  plan.floors.find((x) => x.id === s.floor)?.spaces.find((x) => polygonContains(x.polygon, s.at));

/** Breadth-first search over an undirected edge list. */
function reach(
  edges: ReadonlyMap<string, readonly string[]>,
  from: readonly string[],
): Set<string> {
  const queue = [...from];
  const seen = new Set(queue);
  for (let k = queue.shift(); k !== undefined; k = queue.shift())
    for (const n of edges.get(k) ?? [])
      if (!seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
  return seen;
}

/** Spaces that are not restricted but can only be reached through a secure door. */
function checkGameplayAccess(plan: Blueprint, out: Out): void {
  const key = (f: string, s: string): string => `${f}/${s}`;
  const edges = new Map<string, string[]>();
  const connected = new Set<string>();
  const link = (a: string, b: string): void => {
    edges.set(a, [...(edges.get(a) ?? []), b]);
    edges.set(b, [...(edges.get(b) ?? []), a]);
  };
  for (const f of plan.floors)
    for (const c of f.connections) {
      for (const id of c.connects) connected.add(key(f.id, id));
      if (!isSecureConnection(f, c)) link(key(f.id, c.connects[0]), key(f.id, c.connects[1]));
    }
  for (const c of plan.connectors) {
    const nodes = c.stops.flatMap((s) => {
      const sp = spaceAtStop(plan, s);
      return sp && !sp.restricted ? [key(s.floor, sp.id)] : [];
    });
    for (const n of nodes.slice(1)) link(nodes[0] ?? n, n);
  }
  const seen = reach(
    edges,
    plan.starts.flatMap((s) => {
      const sp = spaceAtStop(plan, s);
      return sp ? [key(s.floor, sp.id)] : [];
    }),
  );
  if (seen.size === 0) return;
  for (const f of plan.floors)
    for (const s of f.spaces)
      if (!s.restricted && connected.has(key(f.id, s.id)) && !seen.has(key(f.id, s.id)))
        out.push(
          problem(
            "warning",
            "space-needs-badge",
            f.id,
            [s.id],
            `${s.id} is not restricted, but a player without a badge cannot reach it.`,
            "Check whether it should be restricted or needs another, ordinary door.",
          ),
        );
}

/** Runs the revised-contract checks on a schema-valid plan. */
export function checkContract(plan: Blueprint, out: Out): void {
  checkPrefixes(plan, out);
  for (const f of plan.floors) {
    checkNames(f, out);
    checkOverlaps(f, out);
    checkExits(f, out);
  }
  checkElevatorStacks(plan, out);
  checkElevatorDoors(plan, out);
  checkGameplayAccess(plan, out);
}
