import { polygonContains, shareDay, type Vec2, type WeekdayKey } from "../core";
import type { WallPiece } from "./geometry";
import { wallSpans, type WindowPlacement, type WindowRoom, type WindowSide } from "./windows";

/** A picture authored in the picture layout (SCR-550). Sizes are meters. */
export interface PictureSpec {
  readonly id: string;
  readonly floorId: string;
  readonly spaceId: string;
  readonly on: "wall" | "floor";
  readonly side?: WindowSide | undefined;
  readonly offsetM?: number | undefined;
  readonly bottomM?: number | undefined;
  readonly at?: Vec2 | undefined;
  readonly atPct?: Vec2 | undefined;
  readonly yawDeg?: number | undefined;
  readonly widthM?: number | undefined;
  readonly heightM?: number | undefined;
  /** The days it is there; every day when unset (SCR-1062). */
  readonly days?: readonly WeekdayKey[] | undefined;
}

/** The size and height a picture gets when the layout gives none. */
export const PICTURE_DEFAULTS = { widthM: 1.0, heightM: 0.7, bottomM: 1.0 } as const;

/** How far in front of a wall the player stands to look at a picture. */
const STAND_M = 0.7;
/** Gap between a wall face and the picture on it. */
const PROUD_M = 0.015;

/** One picture in plan meters. */
export interface PicturePlacement {
  readonly id: string;
  readonly roomId: string;
  readonly on: "wall" | "floor";
  /** Middle of the picture: on the wall face, or on the floor. */
  readonly center: Vec2;
  readonly width: number;
  /** Height on a wall, depth on the floor. */
  readonly height: number;
  /** Bottom edge above the floor (wall pictures). */
  readonly bottom: number;
  /** Three.js Y rotation. A wall picture's front (+z) faces into its room. */
  readonly rotationY: number;
  /** Index of the host wall piece; -1 on the floor. */
  readonly pieceIndex: number;
  /** Where the player stands to look at it. */
  readonly stand: Vec2;
}

/** A picture that cannot be placed. */
export interface PictureProblem {
  readonly id: string;
  readonly message: string;
}

const INWARD: Readonly<Record<WindowSide, Vec2>> = {
  north: [0, 1],
  south: [0, -1],
  east: [-1, 0],
  west: [1, 0],
};

interface Taken {
  readonly pieceIndex: number;
  readonly roomId: string;
  readonly lo: number;
  readonly hi: number;
  readonly bottom: number;
  readonly top: number;
  readonly what: string;
  readonly days?: PictureSpec["days"];
}

interface Context {
  readonly walls: readonly WallPiece[];
  readonly spans: ReturnType<typeof wallSpans>;
  readonly rooms: ReadonlyMap<string, WindowRoom>;
  readonly wallHeightM: number;
  readonly taken: Taken[];
}

const along = (side: WindowSide, p: Vec2): number =>
  side === "north" || side === "south" ? p[0] : p[1];

function onWall(cx: Context, p: PictureSpec): PicturePlacement | string {
  const side = p.side;
  if (!side) return 'A picture on a wall needs a "side".';
  const width = p.widthM ?? PICTURE_DEFAULTS.widthM;
  const height = p.heightM ?? PICTURE_DEFAULTS.heightM;
  const bottom = p.bottomM ?? PICTURE_DEFAULTS.bottomM;
  const mine = cx.spans.filter((sp) => sp.roomId === p.spaceId && sp.side === side);
  if (mine.length === 0) return `Room "${p.spaceId}" has no wall on its ${side} side.`;
  if (bottom + height > cx.wallHeightM) return "The picture is higher than the wall.";
  const longest = mine.reduce((a, b) => (b.hi - b.lo > a.hi - a.lo + 1e-9 ? b : a));
  const coord =
    p.offsetM === undefined
      ? (longest.lo + longest.hi) / 2
      : Math.min(...mine.map((sp) => sp.lo)) + p.offsetM;
  const lo = coord - width / 2;
  const hi = coord + width / 2;
  // Wall pieces end at doors, so fitting inside an unbroken run of spans keeps clear of them.
  const run = runFor(cx.walls, mine, lo, hi);
  if (!run) return "The picture overlaps a door or runs past the end of its wall.";
  const spots: Taken[] = run.map((sp) => ({
    pieceIndex: sp.pieceIndex,
    roomId: p.spaceId,
    lo,
    hi,
    bottom,
    top: bottom + height,
    what: `picture "${p.id}"`,
    days: p.days,
  }));
  const hit = cx.taken.find((t) => spots.some((spot) => collide(t, spot)));
  if (hit) return `The picture overlaps the ${hit.what}.`;
  const face = faceFor(cx.walls, run, side, coord, lo, hi);
  if (!face) return "The wall is too curved here for a picture this wide.";
  cx.taken.push(...spots);
  const { center, normal: n, pieceIndex } = face;
  return {
    id: p.id,
    roomId: p.spaceId,
    on: "wall",
    center,
    width,
    height,
    bottom,
    rotationY: Math.atan2(n[0], n[1]),
    pieceIndex,
    stand: [center[0] + n[0] * STAND_M, center[1] + n[1] * STAND_M],
  };
}

/** True when two things on one wall piece cover each other on a day. */
const collide = (t: Taken, spot: Taken): boolean =>
  t.pieceIndex === spot.pieceIndex &&
  t.lo < spot.hi - 1e-6 &&
  t.hi > spot.lo + 1e-6 &&
  t.bottom < spot.top - 1e-6 &&
  t.top > spot.bottom + 1e-6 &&
  // A window goes through the wall; a picture on the other face is not in its way.
  (t.roomId === spot.roomId || t.what.startsWith("window")) &&
  shareDay(t.days, spot.days);

type Span = ReturnType<typeof wallSpans>[number];

/** Whether two pieces meet end to end, as the pieces of one curved wall do. */
function joined(a: WallPiece, b: WallPiece): boolean {
  const near = (p: Vec2, q: Vec2): boolean => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.02;
  return near(a.a, b.a) || near(a.a, b.b) || near(a.b, b.a) || near(a.b, b.b);
}

/** The spans that cover `lo` to `hi` without a gap: one on a straight wall, several on a curve. */
function runFor(
  walls: readonly WallPiece[],
  mine: readonly Span[],
  lo: number,
  hi: number,
): Span[] | undefined {
  const one = mine.find((s) => lo >= s.lo - 1e-6 && hi <= s.hi + 1e-6);
  if (one) return [one];
  const run: Span[] = [];
  for (const s of [...mine].sort((a, b) => a.lo - b.lo)) {
    const last = run[run.length - 1];
    const a = last && walls[last.pieceIndex];
    const b = walls[s.pieceIndex];
    if (last && a && b && s.lo <= last.hi + 0.02 && joined(a, b)) run.push(s);
    else if (s.lo <= lo + 1e-6) run.splice(0, run.length, s);
    else continue;
    if (s.hi >= hi - 1e-6) return run;
  }
  return undefined;
}

/** How far a wall may bulge from a picture's flat back before it looks detached. */
const BULGE_M = 0.25;

/**
 * Where the flat face of a picture goes: on its piece, or across a run of pieces along the chord
 * from `lo` to `hi`, moved out to clear every corner that bulges into the room.
 */
function faceFor(
  walls: readonly WallPiece[],
  run: readonly Span[],
  side: WindowSide,
  coord: number,
  lo: number,
  hi: number,
): { center: Vec2; normal: Vec2; pieceIndex: number } | undefined {
  const pointOn = (c: number): { point: Vec2; wall: WallPiece; pieceIndex: number } | undefined => {
    const sp = run.find((s) => c >= s.lo - 0.02 && c <= s.hi + 0.02);
    const wall = sp && walls[sp.pieceIndex];
    if (!sp || !wall) return undefined;
    const a = along(side, wall.a);
    const b = along(side, wall.b);
    const t = b === a ? 0.5 : (c - a) / (b - a);
    const point: Vec2 = [
      wall.a[0] + (wall.b[0] - wall.a[0]) * t,
      wall.a[1] + (wall.b[1] - wall.a[1]) * t,
    ];
    return { point, wall, pieceIndex: sp.pieceIndex };
  };
  const mid = pointOn(coord);
  const start = pointOn(lo);
  const end = pointOn(hi);
  if (!mid || !start || !end) return undefined;
  const off = mid.wall.thickness / 2 + PROUD_M;
  const [dx, dy] = [end.point[0] - start.point[0], end.point[1] - start.point[1]];
  const len = Math.hypot(dx, dy) || 1;
  const inward = INWARD[side];
  const sign = -dy * inward[0] + dx * inward[1] < 0 ? -1 : 1;
  const n: Vec2 = [(-dy / len) * sign, (dx / len) * sign];
  // The chord's point at `coord`, which on a straight wall is the wall's own.
  const axis = along(side, end.point) - along(side, start.point);
  const t = axis === 0 ? 0.5 : (coord - along(side, start.point)) / axis;
  const chord: Vec2 = [start.point[0] + dx * t, start.point[1] + dy * t];
  // How far each corner inside the picture's width stands out of the chord, into the room or away.
  const out = run
    .flatMap((s) => [walls[s.pieceIndex]?.a, walls[s.pieceIndex]?.b])
    .filter((q): q is Vec2 => !!q && along(side, q) > lo && along(side, q) < hi)
    .map((q) => (q[0] - start.point[0]) * n[0] + (q[1] - start.point[1]) * n[1]);
  if (out.some((d) => Math.abs(d) > BULGE_M)) return undefined;
  const lift = off + Math.max(0, ...out);
  return {
    center: [chord[0] + n[0] * lift, chord[1] + n[1] * lift],
    normal: n,
    pieceIndex: mid.pieceIndex,
  };
}

function onFloor(cx: Context, p: PictureSpec): PicturePlacement | string {
  const room = cx.rooms.get(p.spaceId);
  if (!room) return `Unknown room "${p.spaceId}".`;
  const xs = room.polygon.map((q) => q[0]);
  const ys = room.polygon.map((q) => q[1]);
  const pct = p.atPct ?? [50, 50];
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const center: Vec2 = p.at ?? [
    x0 + ((Math.max(...xs) - x0) * pct[0]) / 100,
    y0 + ((Math.max(...ys) - y0) * pct[1]) / 100,
  ];
  const width = p.widthM ?? PICTURE_DEFAULTS.widthM;
  const height = p.heightM ?? PICTURE_DEFAULTS.heightM;
  const yaw = ((p.yawDeg ?? 0) * Math.PI) / 180;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i = 0, j = 0]): Vec2 => {
    const x = (i * width) / 2;
    const y = (j * height) / 2;
    return [center[0] + x * c - y * s, center[1] + x * s + y * c];
  });
  if (!corners.every((q) => polygonContains(room.polygon, q)))
    return "The picture does not lie inside its room.";
  return {
    id: p.id,
    roomId: p.spaceId,
    on: "floor",
    center,
    width,
    height,
    bottom: 0,
    rotationY: -yaw,
    pieceIndex: -1,
    stand: center,
  };
}

/**
 * Where the pictures of one floor go (SCR-550). A wall picture must fit on one stretch of its
 * room's side, clear of doors, windows and other pictures; a floor picture inside its room.
 * Those that cannot come back as problems.
 */
export function placePictures(
  walls: readonly WallPiece[],
  rooms: readonly WindowRoom[],
  windows: readonly WindowPlacement[],
  pictures: readonly PictureSpec[],
  wallHeightM: number,
): { placements: PicturePlacement[]; problems: PictureProblem[] } {
  const spans = wallSpans(walls, rooms);
  const cx: Context = {
    walls,
    spans,
    rooms: new Map(rooms.map((r) => [r.id, r])),
    wallHeightM,
    taken: windows.flatMap((w) => {
      const host = spans.find((sp) => sp.pieceIndex === w.pieceIndex && sp.roomId === w.roomId);
      if (!host) return [];
      const c = along(host.side, w.center);
      return [
        {
          pieceIndex: w.pieceIndex,
          roomId: w.roomId,
          lo: c - w.width / 2,
          hi: c + w.width / 2,
          bottom: w.sill,
          top: w.sill + w.height,
          what: `window "${w.id}"`,
        },
      ];
    }),
  };
  const placements: PicturePlacement[] = [];
  const problems: PictureProblem[] = [];
  for (const p of pictures) {
    const r = p.on === "wall" ? onWall(cx, p) : onFloor(cx, p);
    if (typeof r === "string") problems.push({ id: p.id, message: r });
    else placements.push(r);
  }
  return { placements, problems };
}
