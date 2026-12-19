// Builds the bundled preset buildings (SCR-014) from the synthetic fixture truth files, and the
// generated 3-floor loop office from tools/preset-loop-office.mjs (same truth format).
// The truth files hold exact wall, door, badge and area geometry in raster pixels, so the presets
// do not depend on importer quality. Rooms are found by flood-filling the wall raster from each
// room label. Output: one scenario folder per preset, content/preset/<folder>/ with building.json
// (the BuildingSpec) and scenario.json (the metadata file). Presets marked `fixture` are test
// buildings only: they are written to fixtures/buildings/<id>.building.json and are not scenarios.
// Committed; `npm run presets` regenerates.
//
//   node tools/make-presets.mjs           write the presets
//   node tools/make-presets.mjs --check   fail when a preset is out of date
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LOOP_IMAGE, loopOfficeTruth } from "./preset-loop-office.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DOOR_WIDTH_M = 0.9144;
const FLOOR_TO_FLOOR_M = 4.0;
const WALL_HEIGHT_M = 2.75;
/** Fixed timestamp keeps the output byte-identical between runs. */
const STAMP = "2026-12-15T00:00:00.000Z";

/** Room types, names and labels the truth files do not state (they come from the plan's meaning). */
const ROOM_INFO = {
  floor1: {
    101: { type: "conference", name: "CONF" },
    102: { type: "restroom" },
    103: { type: "office" },
    104: { type: "lobby", name: "Elevator lobby" },
    105: { type: "open-work" },
    106: { type: "it", name: "IT" },
  },
  floor2: {
    201: { type: "utility", name: "SRV" },
    202: { type: "conference", name: "CONF B" },
    203: { type: "conference", name: "HUDDLE" },
    204: { type: "copy", name: "Print and mail" },
    205: { type: "lobby", name: "Elevator lobby" },
    206: { type: "hoteling", name: "Hoteling" },
    207: { type: "kitchen", name: "Kitchen" },
  },
};

const GLYPH_TO_POI = {
  "stairs-up": "stairs-up",
  "stairs-down": "stairs-down",
  elevator: "elevator",
  "bathroom-skirt": "restroom",
  "bathroom-straight": "restroom",
  water: "water",
  warning: "warning",
  printer: "printer",
  mail: "mail",
  food: "food",
  workstation: "workstation",
};

/** Preset definitions: which fixture floors, and the spawn when there are no start desks. */
export const PRESETS = [
  {
    id: "preset-demo-office",
    folder: "demo-office",
    name: "Demo office (2 floors)",
    description:
      "Both sample floors linked by stairs and an elevator. Desks, kitchen, meeting rooms.",
    floors: ["floor1", "floor2"],
  },
  {
    id: "preset-floor-1",
    fixture: true,
    name: "Floor 1 only",
    description: "Ground floor: entrance, conference room, restroom, IT room (closed).",
    floors: ["floor1"],
    spawnNearDoor: "door-entry",
  },
  {
    id: "preset-floor-2",
    fixture: true,
    name: "Floor 2 only",
    description: "Upper floor: hoteling desks, kitchen, two meeting rooms, print and mail.",
    floors: ["floor2"],
  },
  {
    id: "preset-loop-office",
    folder: "loop-office",
    name: "Loop office (3 floors)",
    description:
      "Generated: a looping corridor on three floors, two stairs and an elevator. Training room, manager office, cafe and vending.",
    floors: ["loop-1", "loop-2", "loop-3"],
    spawn: { floorId: "f1", position: [260, 540] }, // main lobby, inside the entrance
  },
];

const round = (v) => Math.round(v * 1000) / 1000;
const pt = (p) => [round(p[0]), round(p[1])];
const pad = (n) => String(n).padStart(4, "0");

function readTruth(fixture) {
  return JSON.parse(readFileSync(resolve(ROOT, `fixtures/truth/${fixture}.truth.json`), "utf8"));
}

/** Truth and image size of a fixture floor, or of a generated `loop-N` floor. */
function floorSource(key) {
  const loop = /^loop-(\d)$/.exec(key);
  if (loop) return { key, truth: loopOfficeTruth(Number(loop[1])), size: LOOP_IMAGE };
  const truth = readTruth(key);
  return { key, truth, size: pngSize(truth.image.file), fileName: `${key}.png` };
}

function pngSize(file) {
  const buf = readFileSync(resolve(ROOT, "fixtures", file));
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

// ---------- Walls: merge the segments a door or opening splits, so doors have a host wall ----------

function wallDir(w) {
  const dx = w.b[0] - w.a[0];
  const dy = w.b[1] - w.a[1];
  const len = Math.hypot(dx, dy);
  return [dx / len, dy / len];
}

function onLine(w, p, tol) {
  const d = wallDir(w);
  const v = [p[0] - w.a[0], p[1] - w.a[1]];
  return Math.abs(v[0] * d[1] - v[1] * d[0]) <= tol;
}

function nearestEnd(w, p) {
  const da = Math.hypot(w.a[0] - p[0], w.a[1] - p[1]);
  const db = Math.hypot(w.b[0] - p[0], w.b[1] - p[1]);
  return da <= db ? { near: w.a, far: w.b, dist: da } : { near: w.b, far: w.a, dist: db };
}

/** Joins the two collinear wall pieces on either side of each gap into one wall through it. */
function mergeAcrossGaps(walls, gaps) {
  const list = walls.map((w) => ({ ...w }));
  for (const gap of gaps) {
    const reach = gap.width / 2 + 2;
    const sides = list
      .map((w, i) => ({ w, i, end: nearestEnd(w, gap.center) }))
      .filter((s) => s.w.kind === gap.kind && onLine(s.w, gap.center, 1) && s.end.dist <= reach)
      .sort((x, y) => x.end.dist - y.end.dist);
    const first = sides[0];
    const second = sides.find(
      (s) =>
        s !== first &&
        // The two pieces lie on opposite sides of the gap.
        (s.end.near[0] - gap.center[0]) * (first.end.near[0] - gap.center[0]) +
          (s.end.near[1] - gap.center[1]) * (first.end.near[1] - gap.center[1]) <
          0,
    );
    if (!first || !second) continue;
    list[first.i] = { ...first.w, a: first.end.far, b: second.end.far };
    list.splice(second.i, 1);
  }
  return list;
}

// ---------- Rooms: raster flood fill from each label ----------

class Raster {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.cells = new Int32Array(width * height); // 0 free, -1 wall, -2 outside, >0 room number
  }
  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }
  /** Marks pixels within `half` of segment ab as wall. */
  stroke(a, b, half) {
    const minX = Math.floor(Math.min(a[0], b[0]) - half - 1);
    const maxX = Math.ceil(Math.max(a[0], b[0]) + half + 1);
    const minY = Math.floor(Math.min(a[1], b[1]) - half - 1);
    const maxY = Math.ceil(Math.max(a[1], b[1]) + half + 1);
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        if (!this.inside(x, y)) continue;
        if (distToSegment([x + 0.5, y + 0.5], a, b) <= half) this.cells[y * this.width + x] = -1;
      }
  }
  /** 4-connected fill of free pixels from (x, y) with `value`; returns the pixel count. */
  fill(x, y, value) {
    const start = y * this.width + x;
    if (this.cells[start] !== 0) return 0;
    const stack = [start];
    this.cells[start] = value;
    let count = 0;
    while (stack.length) {
      const i = stack.pop();
      count++;
      const cx = i % this.width;
      const cy = (i - cx) / this.width;
      for (const [nx, ny] of [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1],
      ]) {
        if (!this.inside(nx, ny)) continue;
        const j = ny * this.width + nx;
        if (this.cells[j] === 0) {
          this.cells[j] = value;
          stack.push(j);
        }
      }
    }
    return count;
  }
}

function distToSegment(p, a, b) {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const len2 = abx * abx + aby * aby;
  const t =
    len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby) / len2));
  return Math.hypot(p[0] - (a[0] + t * abx), p[1] - (a[1] + t * aby));
}

/**
 * Outline of the pixels holding `value`, as a polygon of pixel corners with collinear points
 * removed. Directed boundary edges keep the region on their right in y-down image space, which
 * gives a positive shoelace area (doc 03 §7, D-019).
 */
function traceRegion(raster, value) {
  const { width, height, cells } = raster;
  const at = (x, y) =>
    x >= 0 && y >= 0 && x < width && y < height && cells[y * width + x] === value;
  const next = new Map();
  const key = (x, y) => y * (width + 1) + x;
  const addEdge = (x1, y1, x2, y2) => next.set(key(x1, y1), [x2, y2, x1, y1]);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (!at(x, y)) continue;
      if (!at(x, y - 1)) addEdge(x, y, x + 1, y); // top: left → right
      if (!at(x + 1, y)) addEdge(x + 1, y, x + 1, y + 1); // right: down
      if (!at(x, y + 1)) addEdge(x + 1, y + 1, x, y + 1); // bottom: right → left
      if (!at(x - 1, y)) addEdge(x, y + 1, x, y); // left: up
    }
  // Longest loop is the outer outline (rooms here have no holes).
  const seen = new Set();
  let best = [];
  for (const [k, edge] of [...next.entries()].sort((p, q) => p[0] - q[0])) {
    if (seen.has(k)) continue;
    const loop = [];
    let cur = edge;
    let ck = k;
    while (!seen.has(ck)) {
      seen.add(ck);
      loop.push([cur[2], cur[3]]);
      ck = key(cur[0], cur[1]);
      cur = next.get(ck);
      if (!cur) break;
    }
    if (loop.length > best.length) best = loop;
  }
  return removeCollinear(simplifyRing(removeCollinear(best), 1.5));
}

/** Douglas–Peucker on a closed ring: removes the 1 px steps that wall ends leave in the raster. */
function simplifyRing(ring, epsilon) {
  if (ring.length <= 4) return ring;
  // Split at the vertex farthest from the first one; simplify both halves.
  let far = 0;
  let farD = -1;
  ring.forEach((p, i) => {
    const d = Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]);
    if (d > farD) {
      farD = d;
      far = i;
    }
  });
  const first = douglasPeucker(ring.slice(0, far + 1), epsilon);
  const second = douglasPeucker([...ring.slice(far), ring[0]], epsilon);
  return [...first.slice(0, -1), ...second.slice(0, -1)];
}

function douglasPeucker(points, epsilon) {
  if (points.length <= 2) return points;
  const a = points[0];
  const b = points[points.length - 1];
  let index = 0;
  let max = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = distToSegment(points[i], a, b);
    if (d > max) {
      max = d;
      index = i;
    }
  }
  if (max <= epsilon) return [a, b];
  const left = douglasPeucker(points.slice(0, index + 1), epsilon);
  return [...left.slice(0, -1), ...douglasPeucker(points.slice(index), epsilon)];
}

function removeCollinear(points) {
  const out = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p = points[(i + n - 1) % n];
    const c = points[i];
    const q = points[(i + 1) % n];
    const cross = (c[0] - p[0]) * (q[1] - c[1]) - (c[1] - p[1]) * (q[0] - c[0]);
    if (Math.abs(cross) > 1e-9) out.push(c);
  }
  return out;
}

function rectPolygon([x1, y1, x2, y2]) {
  return [pt([x1, y1]), pt([x2, y1]), pt([x2, y2]), pt([x1, y2])];
}

// ---------- One floor ----------

function buildFloor(source, level, floorId) {
  const { key: fixture, truth, size } = source;
  const zoom = truth.image.render.zoom;
  const mpp = DOOR_WIDTH_M / truth.scale.singleDoorOpeningPx;
  const offset = [truth.image.render.offsetX, truth.image.render.offsetY];

  const gaps = [
    ...truth.doors.map((d) => ({
      center: d.center,
      width: d.width,
      kind: wallKindAt(truth, d.center),
    })),
    ...truth.openings.map((o) => ({
      center: o.center,
      width: o.width,
      kind: wallKindAt(truth, o.center),
    })),
  ];
  const realWalls = truth.walls.filter((w) => w.kind !== "detail");
  const merged = mergeAcrossGaps(realWalls, gaps);
  const walls = merged.map((w, i) => ({
    id: `${floorId}-wall-${pad(i + 1)}`,
    origin: "manual",
    confidence: 1,
    a: pt(w.a),
    b: pt(w.b),
    thicknessPx: round(w.strokePx),
    kind: w.kind,
  }));

  // Raster: walls, with door and opening gaps closed, then outside, then rooms from labels.
  const raster = new Raster(size.width, size.height);
  for (const w of realWalls) raster.stroke(w.a, w.b, Math.max(w.strokePx / 2, 1.5));
  for (const g of gaps) {
    const host = walls.find((w) => onLine(w, g.center, 1) && distToSegment(g.center, w.a, w.b) < 1);
    const d = host ? wallDir(host) : [1, 0];
    const h = g.width / 2 + 1;
    raster.stroke(
      [g.center[0] - d[0] * h, g.center[1] - d[1] * h],
      [g.center[0] + d[0] * h, g.center[1] + d[1] * h],
      1.5,
    );
  }
  raster.fill(0, 0, -2);

  const info = ROOM_INFO[fixture] ?? {};
  const rooms = [];
  truth.rooms.forEach((r, i) => {
    const seed = [Math.round(r.labelAt[0]), Math.round(r.labelAt[1] - 6 * zoom)];
    const value = i + 1;
    if (raster.fill(seed[0], seed[1], value) === 0)
      throw new Error(`${fixture}: room ${r.label} seed is not free`);
    const extra = r.type ? r : (info[r.label] ?? { type: "unknown" });
    rooms.push({
      value,
      marker: r.marker,
      spec: {
        id: `${floorId}-room-${pad(i + 1)}`,
        origin: "manual",
        confidence: 1,
        polygon: traceRegion(raster, value).map(pt),
        ...(r.label ? { label: r.label } : {}),
        ...(extra.name ? { name: extra.name } : {}),
        type: extra.type,
        bookable: r.bookable,
        restricted: r.restricted,
        ...(r.label ? { labelSource: "user" } : {}),
      },
    });
  });
  // Remaining enclosed space (corridors) becomes unlabeled corridor rooms.
  let corridorNo = 0;
  for (let y = 0; y < size.height; y++)
    for (let x = 0; x < size.width; x++) {
      if (raster.cells[y * size.width + x] !== 0) continue;
      const value = 1000 + corridorNo;
      const count = raster.fill(x, y, value);
      if (count < 400) continue; // slivers between double wall lines
      corridorNo++;
      rooms.push({
        value,
        spec: {
          id: `${floorId}-room-${pad(truth.rooms.length + corridorNo)}`,
          origin: "manual",
          confidence: 1,
          polygon: traceRegion(raster, value).map(pt),
          name: "Corridor",
          type: "corridor",
          bookable: false,
          restricted: false,
        },
      });
    }
  const roomAt = (p) => {
    const x = Math.round(p[0]);
    const y = Math.round(p[1]);
    const v = raster.cells[y * size.width + x];
    return rooms.find((r) => r.value === v)?.spec.id;
  };

  const doors = [
    ...truth.doors.map((d) => doorSpec(d, d.kind, walls, raster, size)),
    ...truth.openings.map((o) => doorSpec(o, "opening", walls, raster, size)),
  ]
    .sort((p, q) => p.center[1] - q.center[1] || p.center[0] - q.center[0])
    .map((d, i) => ({ id: `${floorId}-door-${pad(i + 1)}`, ...d }));

  // Generated badges name their POI kind directly; fixture badges map from the glyph.
  const badges = truth.badges.filter((b) => b.poi ?? GLYPH_TO_POI[b.glyph]);
  const pois = badges.map((b, i) => {
    const roomId = roomAt(b.center);
    return {
      id: `${floorId}-poi-${pad(i + 1)}`,
      origin: "manual",
      confidence: 1,
      kind: b.poi ?? GLYPH_TO_POI[b.glyph],
      position: pt(b.center),
      ...(roomId ? { roomId } : {}),
    };
  });
  const badgePois = badges.map((b, i) => ({ badge: b, poi: pois[i] }));
  const roomMarkers = rooms
    .filter((r) => r.marker)
    .map((r) => ({ marker: r.marker, roomId: r.spec.id }));

  const obstacles = truth.obstacles.map((o, i) => ({
    id: `${floorId}-obstacle-${pad(i + 1)}`,
    origin: "manual",
    confidence: 1,
    kind: o.kind,
    polygon: rectPolygon(o.bbox),
  }));

  const bookableAreas = truth.bookableAreas.map((b, i) => {
    const roomId = roomAt([(b.bbox[0] + b.bbox[2]) / 2, (b.bbox[1] + b.bbox[3]) / 2]);
    return {
      id: `${floorId}-bookable-${pad(i + 1)}`,
      origin: "manual",
      confidence: 1,
      polygon: rectPolygon(b.bbox),
      statusAtCapture: b.overlay === "green" ? "available" : "booked",
      caption: b.caption,
      captionTruncated: b.truncated === true,
      ...(roomId ? { roomId } : {}),
    };
  });

  const restrictedAreas = truth.restricted.map((r, i) => ({
    id: `${floorId}-restricted-${pad(i + 1)}`,
    origin: "manual",
    confidence: 1,
    polygon: rectPolygon(r.bbox),
  }));

  const floor = {
    id: floorId,
    name: truth.floorName,
    level,
    elevationM: (level - 1) * FLOOR_TO_FLOOR_M,
    wallHeightM: WALL_HEIGHT_M,
    source: {
      imageHash: `preset:${fixture}`,
      widthPx: size.width,
      heightPx: size.height,
      ...(source.fileName ? { fileName: source.fileName } : {}),
    },
    // Floor 1 SVG units are the reference: plan = mpp · px − mpp · offset (alignmentToFloor1).
    transform: {
      metersPerPixel: round6(mpp),
      rotationRad: 0,
      translateM: [round6(-mpp * offset[0]), round6(-mpp * offset[1])],
    },
    scaleEstimate: {
      method: "manual",
      metersPerPixel: round6(mpp),
      confidence: 1,
      samples: truth.doors.length,
    },
    walls,
    doors,
    rooms: rooms.map((r) => r.spec),
    pois,
    obstacles,
    bookableAreas,
    restrictedAreas,
    texts: [],
  };
  return { floor, truth, zoom, badgePois, roomMarkers };
}

function round6(v) {
  return Math.round(v * 1e6) / 1e6;
}

function wallKindAt(truth, center) {
  let best = { kind: "interior", d: Infinity };
  for (const w of truth.walls) {
    if (w.kind === "detail" || !onLine(w, center, 1)) continue;
    const d = distToSegment(center, w.a, w.b);
    if (d < best.d) best = { kind: w.kind, d };
  }
  return best.kind;
}

function doorSpec(d, kind, walls, raster, size) {
  const host = walls.find((w) => onLine(w, d.center, 1) && distToSegment(d.center, w.a, w.b) < 1);
  if (!host) throw new Error(`No host wall for door at ${d.center}`);
  let angle = Math.atan2(host.b[1] - host.a[1], host.b[0] - host.a[0]);
  if (angle < 0) angle += Math.PI;
  if (angle >= Math.PI - 1e-9) angle -= Math.PI;
  const dir = [Math.cos(angle), Math.sin(angle)];
  const normal = [-dir[1], dir[0]];
  const sideCell = (s) => {
    const x = Math.round(d.center[0] + normal[0] * s * 10);
    const y = Math.round(d.center[1] + normal[1] * s * 10);
    return x < 0 || y < 0 || x >= size.width || y >= size.height
      ? -2
      : raster.cells[y * size.width + x];
  };
  const leadsOutside = sideCell(1) === -2 || sideCell(-1) === -2;
  const base = {
    origin: "manual",
    confidence: 1,
    kind,
    center: pt(d.center),
    widthPx: round(d.width),
    wallAngleRad: round6(angle),
    hostWallIds: [host.id],
    leadsOutside,
  };
  if (kind === "opening") return { ...base, swingSide: 0 };
  const swing = d.swingDirection[0] * normal[0] + d.swingDirection[1] * normal[1];
  const swingSide = swing >= 0 ? 1 : -1;
  if (kind === "double") return { ...base, swingSide, leafLengthPx: round(d.leaves[0].length) };
  const hinge = d.leaves[0].hinge;
  const along = (hinge[0] - d.center[0]) * dir[0] + (hinge[1] - d.center[1]) * dir[1];
  return {
    ...base,
    swingSide,
    hinge: along < 0 ? "start" : "end",
    leafLengthPx: round(d.leaves[0].length),
  };
}

// ---------- Building ----------

/** Builds one preset `BuildingSpec` (plain JSON). */
export function buildPreset(def) {
  const built = def.floors.map((fixture, i) => ({
    fixture,
    ...buildFloor(floorSource(fixture), i + 1, `f${i + 1}`),
  }));
  const floors = built.map((b) => b.floor);
  const tagged = built.flatMap((b) => b.badgePois.map((x) => ({ ...x, floorId: b.floor.id })));
  const connectors = tagged.some((x) => x.badge.connector)
    ? taggedConnectors(tagged)
    : groupedConnectors(floors);
  const startDesks = floors.flatMap((f) =>
    f.pois
      .filter((p) => p.kind === "workstation")
      .map((p) => ({ floorId: f.id, poiId: p.id, position: p.position })),
  );
  const vendors = tagged
    .filter((x) => x.badge.vendor)
    .map((x) => ({ floorId: x.floorId, position: x.poi.position, kind: x.badge.vendor }));
  const markers = { startDesks, npcHomes: {}, vendors, extra: {} };
  for (const b of built)
    for (const { marker, roomId } of b.roomMarkers) {
      const ref = { floorId: b.floor.id, roomId };
      if (marker === "trainingRoom") markers.trainingRoom = ref;
      else markers.extra[marker] = ref;
    }
  if (def.spawnNearDoor) markers.spawn = spawnNearDoor(built[0], def.spawnNearDoor);
  if (def.spawn) markers.spawn = def.spawn;
  const itRoom = floors.flatMap((f) =>
    f.rooms.filter((r) => r.type === "it").map((r) => ({ floorId: f.id, roomId: r.id })),
  )[0];
  if (itRoom) markers.itRoom = itRoom;
  return {
    schemaVersion: 2,
    id: def.id,
    name: def.name,
    createdAt: STAMP,
    updatedAt: STAMP,
    generator: { app: "9to5", version: "presets-1" },
    profileId: "default",
    doorWidthM: DOOR_WIDTH_M,
    defaults: { wallHeightM: WALL_HEIGHT_M, floorToFloorM: FLOOR_TO_FLOOR_M },
    floors,
    connectors,
    markers,
  };
}

const CONNECTOR_NAMES = { "stair-a": "Stair A", "stair-b": "Stair B", "elevator-1": "Elevator" };

/** Generated floors tag each stairs or elevator badge with its connector id. */
function taggedConnectors(tagged) {
  const byId = new Map();
  for (const { badge, poi, floorId } of tagged) {
    if (!badge.connector) continue;
    if (!byId.has(badge.connector))
      byId.set(badge.connector, {
        id: badge.connector,
        kind: poi.kind === "elevator" ? "elevator" : "stairs",
        name: CONNECTOR_NAMES[badge.connector] ?? badge.connector,
        stops: [],
      });
    byId.get(badge.connector).stops.push({ floorId, position: poi.position, poiId: poi.id });
  }
  return [...byId.values()];
}

/** Fixture floors have one stairwell and one elevator: every such badge is a stop. */
function groupedConnectors(floors) {
  const connectors = [];
  for (const [kind, kinds, id, name] of [
    ["stairs", ["stairs-up", "stairs-down"], "stair-a", "Stair A"],
    ["elevator", ["elevator"], "elevator-1", "Elevator"],
  ]) {
    const stops = floors.flatMap((f) =>
      f.pois
        .filter((p) => kinds.includes(p.kind))
        .map((p) => ({ floorId: f.id, position: p.position, poiId: p.id })),
    );
    if (stops.length > 0) connectors.push({ id, kind, name, stops });
  }
  return connectors;
}

/** Spawn 1.5 m inside the given fixture door, on the side that is not outside. */
function spawnNearDoor(b, doorId) {
  const door = b.truth.doors.find((d) => d.id === doorId);
  const spec = b.floor.doors.find(
    (d) => d.center[0] === pt(door.center)[0] && d.center[1] === pt(door.center)[1],
  );
  const n = [-Math.sin(spec.wallAngleRad), Math.cos(spec.wallAngleRad)];
  const stepPx = 1.5 / b.floor.transform.metersPerPixel;
  const inside = [spec.center[0] + n[0] * stepPx, spec.center[1] + n[1] * stepPx];
  return { floorId: b.floor.id, position: pt(inside) };
}

/** Repository-relative path of a preset's building file. */
export function presetPath(id) {
  const def = PRESETS.find((p) => p.id === id);
  if (!def) throw new Error(`There is no preset called "${id}".`);
  return def.fixture
    ? `fixtures/buildings/${def.id}.building.json`
    : `content/preset/${def.folder}/building.json`;
}

/** The scenario metadata file of a preset scenario (docs/scenario-folders.md). */
function metaOf(def, spec) {
  return {
    format: "9to5-scenario",
    version: 1,
    name: def.name,
    description: def.description,
    author: "9to5 project",
    source: `Generated by tools/make-presets.mjs from ${def.folder === "loop-office" ? "a synthetic generator" : "the synthetic fixture floors"} (${spec.floors.length} floor${spec.floors.length === 1 ? "" : "s"} of plan data, no private plans).`,
    created: STAMP.slice(0, 10),
    modified: STAMP.slice(0, 10),
  };
}

/** Every generated file, as repository-relative path → text. */
export function buildAll() {
  const files = {};
  for (const def of PRESETS) {
    const spec = buildPreset(def);
    files[presetPath(def.id)] = JSON.stringify(spec, null, 1) + "\n";
    if (!def.fixture) {
      files[`content/preset/${def.folder}/scenario.json`] =
        JSON.stringify(metaOf(def, spec), null, 2) + "\n";
    }
  }
  return files;
}

function main() {
  const files = buildAll();
  const check = process.argv.includes("--check");
  let stale = 0;
  for (const [name, text] of Object.entries(files)) {
    const path = resolve(ROOT, name);
    if (check) {
      let current = "";
      try {
        current = readFileSync(path, "utf8");
      } catch {
        /* missing */
      }
      if (current !== text) {
        console.error(`${name} is out of date. Run: npm run presets`);
        stale++;
      }
    } else {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
      console.log(`wrote ${name}`);
    }
  }
  if (stale) process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
