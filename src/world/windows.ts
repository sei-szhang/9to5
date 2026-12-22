import { polygonContains, type Vec2 } from "../core";
import type { WallPiece } from "./geometry";

/** Compass side of a room in plan space: north is the smaller plan y (up on the map). */
export type WindowSide = "north" | "south" | "east" | "west";

/** A window authored in the building finishes (SCR-180). Sizes are meters. */
export interface ManualWindow {
  readonly id: string;
  readonly floorId: string;
  readonly spaceId: string;
  readonly side: WindowSide;
  /** Distance along the side from the room's west (north/south sides) or north (east/west) edge. */
  readonly offsetM?: number | undefined;
  readonly widthM?: number | undefined;
  readonly heightM?: number | undefined;
  readonly sillM?: number | undefined;
}

/** How windows are made for a scenario. */
export interface WindowConfig {
  /** Windows on exterior walls without any being authored. */
  readonly procedural: boolean;
  /** `floorId/spaceId` of rooms that get no procedural window. */
  readonly optOut: ReadonlySet<string>;
  readonly manual: readonly ManualWindow[];
}

/** Baseline window (doc 07, "Procedural exterior windows"). */
export const WINDOW_DEFAULTS = { widthM: 1.2, heightM: 0.9, sillM: 1.0, clearM: 0.2 } as const;

/** Room types that never get procedural windows. */
const NO_WINDOW_TYPES: ReadonlySet<string> = new Set(["corridor", "stair", "elevator"]);

/** One window in plan meters, set into `walls[pieceIndex]`. */
export interface WindowPlacement {
  readonly id: string;
  readonly roomId: string;
  readonly source: "procedural" | "manual";
  readonly center: Vec2;
  readonly width: number;
  readonly height: number;
  readonly sill: number;
  /** Wall thickness at the window. */
  readonly thickness: number;
  /** Three.js Y rotation of the wall piece (box x axis along it). */
  readonly rotationY: number;
  /** Index of the host wall piece, which the cutaway also hides the window with. */
  readonly pieceIndex: number;
}

/** A manual window that cannot be placed. */
export interface WindowProblem {
  readonly id: string;
  readonly message: string;
}

/** Room data the placement needs. */
export interface WindowRoom {
  readonly id: string;
  readonly type: string;
  readonly polygon: readonly Vec2[];
}

/** The part of one wall piece that lies along one edge of a room, with the side it looks out on. */
interface Span {
  readonly pieceIndex: number;
  readonly roomId: string;
  readonly side: WindowSide;
  /** Extent along the side's axis (x for north and south, z for east and west). */
  readonly lo: number;
  readonly hi: number;
}

function sideOf(n: Vec2): WindowSide | undefined {
  const [x, z] = n;
  if (Math.max(Math.abs(x), Math.abs(z)) < 0.7) return undefined;
  if (Math.abs(x) > Math.abs(z)) return x > 0 ? "east" : "west";
  return z > 0 ? "south" : "north";
}

/**
 * Every stretch of wall along a room edge. Pieces only split at doors, so one long exterior wall
 * can run along several rooms: each room takes the part of it beside its own edge.
 */
export function wallSpans(walls: readonly WallPiece[], rooms: readonly WindowRoom[]): Span[] {
  const out: Span[] = [];
  for (const room of rooms) {
    const poly = room.polygon;
    for (let i = 0; i < poly.length; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      if (!a || !b) continue;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1e-6) continue;
      const ux = (b[0] - a[0]) / len;
      const uz = (b[1] - a[1]) / len;
      let n: Vec2 = [uz, -ux];
      const probe: Vec2 = [(a[0] + b[0]) / 2 + n[0] * 0.05, (a[1] + b[1]) / 2 + n[1] * 0.05];
      if (polygonContains(poly, probe)) n = [-n[0], -n[1]];
      const side = sideOf(n);
      if (!side) continue;
      const edgeLo = Math.min(alongOf(side, a), alongOf(side, b));
      const edgeHi = Math.max(alongOf(side, a), alongOf(side, b));
      walls.forEach((w, pieceIndex) => {
        const wl = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
        if (wl < 1e-6) return;
        const parallel = Math.abs(((w.b[0] - w.a[0]) * uz - (w.b[1] - w.a[1]) * ux) / wl);
        const off = Math.abs((w.a[0] - a[0]) * uz - (w.a[1] - a[1]) * ux);
        if (parallel > 0.05 || off > w.thickness + 0.1) return;
        const lo = Math.max(edgeLo, Math.min(alongOf(side, w.a), alongOf(side, w.b)));
        const hi = Math.min(edgeHi, Math.max(alongOf(side, w.a), alongOf(side, w.b)));
        if (hi - lo > 0.01) out.push({ pieceIndex, roomId: room.id, side, lo, hi });
      });
    }
  }
  return out;
}

const horizontal = (side: WindowSide): boolean => side === "north" || side === "south";
const alongOf = (side: WindowSide, p: Vec2): number => (horizontal(side) ? p[0] : p[1]);

/** The point of piece `w` whose `side` axis coordinate is `coord`. */
function pointAt(w: WallPiece, side: WindowSide, coord: number): Vec2 {
  const a = alongOf(side, w.a);
  const b = alongOf(side, w.b);
  const t = b === a ? 0.5 : (coord - a) / (b - a);
  return [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t];
}

interface Context {
  readonly floorId: string;
  readonly walls: readonly WallPiece[];
  readonly spans: readonly Span[];
  readonly rooms: ReadonlyMap<string, WindowRoom>;
  readonly wallHeightM: number;
}

type Base = Pick<WindowPlacement, "id" | "roomId" | "source" | "width" | "height" | "sill">;

/** The window of `base` centered at `coord` along span `sp`. */
function put(cx: Context, sp: Span, coord: number, base: Base): WindowPlacement {
  const w = cx.walls[sp.pieceIndex];
  if (!w) throw new RangeError(`No wall piece ${String(sp.pieceIndex)}`);
  return {
    ...base,
    center: pointAt(w, sp.side, coord),
    thickness: w.thickness,
    rotationY: Math.atan2(-(w.b[1] - w.a[1]), w.b[0] - w.a[0]),
    pieceIndex: sp.pieceIndex,
  };
}

function procedural(cx: Context, config: WindowConfig): WindowPlacement[] {
  const { widthM, heightM, sillM, clearM } = WINDOW_DEFAULTS;
  if (!config.procedural || sillM + heightM > cx.wallHeightM) return [];
  const manualSides = new Set(
    config.manual.filter((m) => m.floorId === cx.floorId).map((m) => `${m.spaceId}/${m.side}`),
  );
  const best = new Map<string, Span>();
  for (const sp of cx.spans) {
    const type = cx.rooms.get(sp.roomId)?.type;
    const key = `${sp.roomId}/${sp.side}`;
    const skip =
      !cx.walls[sp.pieceIndex]?.exterior ||
      type === undefined ||
      NO_WINDOW_TYPES.has(type) ||
      config.optOut.has(`${cx.floorId}/${sp.roomId}`) ||
      manualSides.has(key);
    if (skip) continue;
    const cur = best.get(key);
    if (!cur || sp.hi - sp.lo > cur.hi - cur.lo + 1e-9) best.set(key, sp);
  }
  return [...best]
    .filter(([, sp]) => sp.hi - sp.lo >= widthM + 2 * clearM)
    .map(([key, sp]) =>
      put(cx, sp, (sp.lo + sp.hi) / 2, {
        id: `${cx.floorId}/${key}`,
        roomId: sp.roomId,
        source: "procedural",
        width: widthM,
        height: heightM,
        sill: sillM,
      }),
    );
}

/** One manual window: its placement, or why it cannot go there. */
function manualWindow(cx: Context, m: ManualWindow): WindowPlacement | string {
  const width = m.widthM ?? WINDOW_DEFAULTS.widthM;
  const height = m.heightM ?? WINDOW_DEFAULTS.heightM;
  const sill = m.sillM ?? WINDOW_DEFAULTS.sillM;
  const mine = cx.spans.filter((sp) => sp.roomId === m.spaceId && sp.side === m.side);
  if (!cx.rooms.has(m.spaceId) || mine.length === 0)
    return `Room "${m.spaceId}" has no wall on its ${m.side} side.`;
  if (sill + height > cx.wallHeightM)
    return `The window is higher than the wall (sill ${String(sill)} m + height ${String(height)} m).`;
  // Centered on the longest exterior stretch, or the room's west/north edge plus the offset.
  const sideStart = Math.min(...mine.map((sp) => sp.lo));
  const longest = mine
    .filter((sp) => cx.walls[sp.pieceIndex]?.exterior)
    .reduce<Span | undefined>(
      (p, q) => (!p || q.hi - q.lo > p.hi - p.lo + 1e-9 ? q : p),
      undefined,
    );
  const fallback = (sideStart + Math.max(...mine.map((sp) => sp.hi))) / 2;
  const coord =
    m.offsetM !== undefined
      ? sideStart + m.offsetM
      : longest
        ? (longest.lo + longest.hi) / 2
        : fallback;
  const sp = mine.find((s) => coord >= s.lo - 1e-6 && coord <= s.hi + 1e-6);
  if (!sp) return "The window is not on a wall: a door or an opening is there.";
  if (!cx.walls[sp.pieceIndex]?.exterior)
    return "The window is on an interior wall; windows go on exterior walls.";
  if (coord - width / 2 < sp.lo - 1e-6 || coord + width / 2 > sp.hi + 1e-6)
    return "The window overlaps a door or runs past the end of its wall.";
  return put(cx, sp, coord, { id: m.id, roomId: m.spaceId, source: "manual", width, height, sill });
}

/**
 * Where the windows of one floor go (SCR-180). Procedural windows: on each side of a room that
 * has an exterior wall, one window centered on the longest clear span of it (spans stop at doors
 * and at the room's corners), if the span is at least the window plus 0.2 m either side; rooms
 * in `optOut`, corridors, stairs and elevators get none; a side with a manual window gets no
 * procedural one. Manual windows go where authored, or come back as a problem.
 */
export function placeWindows(
  floorId: string,
  walls: readonly WallPiece[],
  rooms: readonly WindowRoom[],
  config: WindowConfig,
  wallHeightM: number,
): { placements: WindowPlacement[]; problems: WindowProblem[] } {
  const cx: Context = {
    floorId,
    walls,
    spans: wallSpans(walls, rooms),
    rooms: new Map(rooms.map((r) => [r.id, r])),
    wallHeightM,
  };
  const placements = procedural(cx, config);
  const problems: WindowProblem[] = [];
  for (const m of config.manual) {
    if (m.floorId !== floorId) continue;
    const r = manualWindow(cx, m);
    if (typeof r === "string") problems.push({ id: m.id, message: r });
    else placements.push(r);
  }
  return { placements, problems };
}
