import {
  polygonCentroid,
  polygonContains,
  type DoorSpec,
  type GameplayMarkers,
  type PoiKind,
  type PoiSpec,
  type RoomSpec,
  type Vec2,
  type WallSpec,
} from "../../core";
import type { AnyElement, Command } from "./commands";
import type { BuildingDraft, CollectionName, EditorFloor, ElementOf } from "./draft";
import { mergePolygons, nearestSegment, pt, splitPolygon } from "./geometry";

/** Expected failure of an edit tool, shown to the user. */
export interface EditRefusal {
  readonly refused: string;
}

/** A command, or the reason the tool refuses. */
export type EditResult = Command | EditRefusal;

/** True when the edit tool refused. */
export function isRefusal(r: EditResult): r is EditRefusal {
  return "refused" in r;
}

/** Marks an element as touched by the user (doc 06: `origin: 'edited'`, `confidence: 1`). */
export function edited<T extends AnyElement>(e: T): T {
  return { ...e, origin: e.origin === "manual" ? "manual" : "edited", confidence: 1 };
}

/** A fresh id for a user-added element: `<floor>-<prefix>-u0001`, unique on the floor. */
export function newElementId(
  floor: EditorFloor,
  collection: CollectionName,
  prefix: string,
): string {
  const used = new Set((floor[collection] as readonly AnyElement[]).map((e) => e.id));
  for (let n = 1; ; n += 1) {
    const id = `${floor.id}-${prefix}-u${String(n).padStart(4, "0")}`;
    if (!used.has(id)) return id;
  }
}

/** Changes fields of one element and marks it edited. */
export function updateElement<C extends CollectionName>(
  floor: EditorFloor,
  collection: C,
  id: string,
  patch: Partial<ElementOf<C>>,
): EditResult {
  const current = (floor[collection] as readonly AnyElement[]).find((e) => e.id === id);
  if (!current) return { refused: "That element no longer exists." };
  const element = edited({ ...current, ...patch });
  return { type: "replace", floorId: floor.id, collection, elements: [element] };
}

/** Moves elements by `delta` pixels (Select tool drag). */
export function moveElements(
  floor: EditorFloor,
  collection: CollectionName,
  ids: readonly string[],
  delta: Vec2,
): Command {
  const set = new Set(ids);
  const shift = (p: Vec2): Vec2 => [p[0] + delta[0], p[1] + delta[1]];
  const elements = (floor[collection] as readonly AnyElement[])
    .filter((e) => set.has(e.id))
    .map((e) => edited(translate(e, shift)));
  return { type: "replace", floorId: floor.id, collection, elements };
}

function translate(e: AnyElement, shift: (p: Vec2) => Vec2): AnyElement {
  const moved: Record<string, unknown> = { ...e };
  if ("a" in e && "b" in e) Object.assign(moved, { a: shift(e.a), b: shift(e.b) });
  if ("center" in e) moved.center = shift(e.center);
  if ("position" in e) moved.position = shift(e.position);
  if ("polygon" in e) moved.polygon = e.polygon.map(shift);
  if ("bbox" in e) {
    const [x, y] = shift([e.bbox.x, e.bbox.y]);
    moved.bbox = { ...e.bbox, x, y };
  }
  return moved as unknown as AnyElement;
}

/** Wall tool: a manual interior wall from a to b. */
export function addWall(floor: EditorFloor, a: Vec2, b: Vec2, thicknessPx: number): EditResult {
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 2) return { refused: "The wall is too short." };
  const wall: WallSpec = {
    id: newElementId(floor, "walls", "wall"),
    origin: "manual",
    confidence: 1,
    a: pt(a),
    b: pt(b),
    thicknessPx,
    kind: "interior",
  };
  return insertAtEnd(floor, "walls", [wall]);
}

function insertAtEnd(
  floor: EditorFloor,
  collection: CollectionName,
  elements: AnyElement[],
): Command {
  const start = (floor[collection] as readonly AnyElement[]).length;
  return {
    type: "insert",
    floorId: floor.id,
    collection,
    items: elements.map((element, i) => ({ index: start + i, element })),
  };
}

function wallAngle(w: WallSpec): number {
  const a = Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]);
  const m = ((a % Math.PI) + Math.PI) % Math.PI;
  return m >= Math.PI - 1e-9 ? 0 : m;
}

/** Door [D] / Opening [O] tool: inserts a standard-width door on the wall nearest the click. */
export function insertDoor(
  draft: BuildingDraft,
  floor: EditorFloor,
  at: Vec2,
  kind: "single" | "opening",
): EditResult {
  const hit = nearestSegment(floor.walls, at, 12);
  if (!hit) return { refused: "Click on a wall to place a door." };
  const widthPx = draft.doorWidthM / floor.transform.metersPerPixel;
  const door: DoorSpec = {
    id: newElementId(floor, "doors", kind === "opening" ? "opening" : "door"),
    origin: "manual",
    confidence: 1,
    kind,
    center: pt(hit.point),
    widthPx,
    wallAngleRad: wallAngle(hit.segment),
    swingSide: kind === "opening" ? 0 : 1,
    ...(kind === "opening" ? {} : { hinge: "start" as const, leafLengthPx: widthPx }),
    hostWallIds: [hit.segment.id],
    leadsOutside: false,
  };
  return insertAtEnd(floor, "doors", [door]);
}

/** F flips the swing side, H flips the hinge (Door tool). */
export function flipDoor(floor: EditorFloor, id: string, what: "swing" | "hinge"): EditResult {
  const door = floor.doors.find((d) => d.id === id);
  if (!door || door.kind === "opening") return { refused: "Select a door with a leaf." };
  if (what === "swing") {
    return updateElement(floor, "doors", id, { swingSide: door.swingSide === 1 ? -1 : 1 });
  }
  return updateElement(floor, "doors", id, { hinge: door.hinge === "end" ? "start" : "end" });
}

/** Room split [S]: cuts a room along a line and adds the dividing wall. */
export function splitRoom(floor: EditorFloor, roomId: string, p: Vec2, q: Vec2): EditResult {
  const room = floor.rooms.find((r) => r.id === roomId);
  if (!room) return { refused: "Draw the line across a room." };
  const halves = splitPolygon(room.polygon, p, q);
  if (!halves) return { refused: "The line must cross the room from one wall to another." };
  const firstId = newElementId(floor, "rooms", "room");
  const second = newElementId(
    { ...floor, rooms: [...floor.rooms, { ...room, id: firstId }] },
    "rooms",
    "room",
  );
  const [h1, h2] = halves;
  const base: RoomSpec = { ...room, origin: "manual", confidence: 1 };
  const a: RoomSpec = { ...base, id: firstId, polygon: h1.map(pt) };
  const b: RoomSpec = { ...stripLabel(base), id: second, polygon: h2.map(pt) };
  const cut = h1[0] ?? p;
  const end = h1.at(-1) ?? q;
  const thickness = floor.walls[0]?.thicknessPx ?? 4;
  const wall = addWall(floor, cut, end, thickness);
  const index = floor.rooms.indexOf(room);
  return {
    type: "batch",
    label: "Split room",
    commands: [
      { type: "remove", floorId: floor.id, collection: "rooms", ids: [room.id] },
      {
        type: "insert",
        floorId: floor.id,
        collection: "rooms",
        items: [
          { index, element: a },
          { index: index + 1, element: b },
        ],
      },
      ...(isRefusal(wall) ? [] : [wall]),
      ...reassignPois(floor, [a, b], [room.id]),
    ],
  };
}

function stripLabel(r: RoomSpec): RoomSpec {
  const { label: _l, name: _n, labelSource: _s, ...rest } = r;
  return { ...rest, type: "unknown" };
}

/** Room merge [M]: joins two adjacent rooms; the first room's labels win. */
export function mergeRooms(floor: EditorFloor, idA: string, idB: string): EditResult {
  const a = floor.rooms.find((r) => r.id === idA);
  const b = floor.rooms.find((r) => r.id === idB);
  if (!a || !b || a === b) return { refused: "Click two different rooms." };
  const gap = Math.max(4, ...floor.walls.map((w) => w.thicknessPx)) * 2;
  const polygon = mergePolygons(a.polygon, b.polygon, gap);
  if (!polygon) return { refused: "Only rooms that share a wall can be merged." };
  const labelled = a.label !== undefined || b.label === undefined ? a : b;
  const merged: RoomSpec = {
    ...labelled,
    id: a.id,
    origin: "edited",
    confidence: 1,
    polygon: polygon.map(pt),
    bookable: a.bookable || b.bookable,
    restricted: a.restricted || b.restricted,
  };
  return {
    type: "batch",
    label: "Merge rooms",
    commands: [
      { type: "remove", floorId: floor.id, collection: "rooms", ids: [b.id] },
      { type: "replace", floorId: floor.id, collection: "rooms", elements: [merged] },
      ...reassignPois(floor, [merged], [a.id, b.id]),
    ],
  };
}

/** Re-points POIs and bookable areas of the given old rooms to whichever new room contains them. */
function reassignPois(
  floor: EditorFloor,
  rooms: readonly RoomSpec[],
  oldIds: readonly string[],
): Command[] {
  const old = new Set(oldIds);
  const roomFor = (p: Vec2): string | undefined =>
    rooms.find((r) => polygonContains(r.polygon, p))?.id;
  const pois = floor.pois
    .filter((p) => p.roomId !== undefined && old.has(p.roomId))
    .map((p) => withRoom(p, roomFor(p.position)))
    .filter((p, i, list) => list.indexOf(p) === i);
  const areas = floor.bookableAreas
    .filter((b) => b.roomId !== undefined && old.has(b.roomId))
    .map((b) => withRoom(b, roomFor(polygonCentroid(b.polygon))));
  const out: Command[] = [];
  if (pois.length)
    out.push({ type: "replace", floorId: floor.id, collection: "pois", elements: pois });
  if (areas.length) {
    out.push({ type: "replace", floorId: floor.id, collection: "bookableAreas", elements: areas });
  }
  return out;
}

function withRoom<T extends { roomId?: string | undefined }>(e: T, roomId: string | undefined): T {
  const { roomId: _old, ...rest } = e;
  return (roomId === undefined ? rest : { ...rest, roomId }) as T;
}

/** POI tool [P]: adds a POI of the chosen kind in whichever room contains it. */
export function addPoi(floor: EditorFloor, kind: PoiKind, position: Vec2): Command {
  const roomId = floor.rooms.find((r) => polygonContains(r.polygon, position))?.id;
  const poi: PoiSpec = {
    id: newElementId(floor, "pois", "poi"),
    origin: "manual",
    confidence: 1,
    kind,
    position: pt(position),
    ...(roomId === undefined ? {} : { roomId }),
  };
  return insertAtEnd(floor, "pois", [poi]);
}

/** Room list inline editing: label, name, type and flags; the label source becomes `user`. */
export function labelRoom(
  floor: EditorFloor,
  roomId: string,
  patch: Partial<Pick<RoomSpec, "label" | "name" | "type" | "bookable" | "restricted">>,
): EditResult {
  const room = floor.rooms.find((r) => r.id === roomId);
  if (!room) return { refused: "That room no longer exists." };
  const next: Record<string, unknown> = { ...room, ...patch };
  if ("label" in patch || "name" in patch) next.labelSource = "user";
  if (next.label === "" || next.label === undefined) delete next.label;
  if (next.name === "" || next.name === undefined) delete next.name;
  return {
    type: "replace",
    floorId: floor.id,
    collection: "rooms",
    elements: [edited(next as RoomSpec)],
  };
}

/**
 * Delete (Select tool): removes elements and everything that would dangle: doors hosted by deleted
 * walls, room references of POIs and bookable areas, and markers or connector stops that point at
 * deleted rooms or POIs.
 */
export function deleteElements(
  draft: BuildingDraft,
  floor: EditorFloor,
  collection: CollectionName,
  ids: readonly string[],
): Command {
  const gone = new Set(ids);
  const commands: Command[] = [{ type: "remove", floorId: floor.id, collection, ids }];
  if (collection === "walls") {
    const doors = floor.doors
      .filter((d) => d.hostWallIds.some((w) => gone.has(w)))
      .map((d) => d.id);
    if (doors.length)
      commands.push({ type: "remove", floorId: floor.id, collection: "doors", ids: doors });
  }
  if (collection === "rooms") {
    commands.push(
      ...reassignPois({ ...floor, rooms: floor.rooms.filter((r) => !gone.has(r.id)) }, [], ids),
    );
  }
  if (collection === "rooms" || collection === "pois") {
    const markers = pruneMarkers(draft.markers, floor.id, gone);
    if (markers !== draft.markers) commands.push({ type: "markers", markers });
  }
  if (
    collection === "pois" &&
    draft.connectors.some((c) => c.stops.some((s) => s.poiId && gone.has(s.poiId)))
  ) {
    const connectors = draft.connectors.map((c) => ({
      ...c,
      stops: c.stops.map((s) =>
        s.poiId && gone.has(s.poiId) ? { floorId: s.floorId, position: s.position } : s,
      ),
    }));
    commands.push({ type: "connectors", connectors });
  }
  const [only] = commands;
  return commands.length === 1 && only
    ? only
    : { type: "batch", label: `Delete ${collection}`, commands };
}

function pruneMarkers(
  m: GameplayMarkers,
  floorId: string,
  gone: ReadonlySet<string>,
): GameplayMarkers {
  const hit = (
    ref: { floorId: string; roomId?: string | undefined; poiId?: string | undefined } | undefined,
  ): boolean =>
    ref?.floorId === floorId &&
    ((ref.roomId !== undefined && gone.has(ref.roomId)) ||
      (ref.poiId !== undefined && gone.has(ref.poiId)));
  const desks = m.startDesks.filter((d) => !hit(d));
  const extra = Object.fromEntries(Object.entries(m.extra).filter(([, v]) => !hit(v)));
  const changed =
    desks.length !== m.startDesks.length ||
    hit(m.itRoom) ||
    hit(m.trainingRoom) ||
    Object.keys(extra).length !== Object.keys(m.extra).length;
  if (!changed) return m;
  const { itRoom, trainingRoom, ...rest } = m;
  return {
    ...rest,
    startDesks: desks,
    extra,
    ...(itRoom && !hit(itRoom) ? { itRoom } : {}),
    ...(trainingRoom && !hit(trainingRoom) ? { trainingRoom } : {}),
  };
}
