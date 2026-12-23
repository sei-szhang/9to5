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
  // Wall pieces end at doors, so fitting inside one span keeps clear of them.
  const sp = mine.find((s) => lo >= s.lo - 1e-6 && hi <= s.hi + 1e-6);
  if (!sp) return "The picture overlaps a door or runs past the end of its wall.";
  const spot: Taken = {
    pieceIndex: sp.pieceIndex,
    roomId: p.spaceId,
    lo,
    hi,
    bottom,
    top: bottom + height,
    what: `picture "${p.id}"`,
    days: p.days,
  };
  const hit = cx.taken.find(
    (t) =>
      t.pieceIndex === spot.pieceIndex &&
      t.lo < hi - 1e-6 &&
      t.hi > lo + 1e-6 &&
      t.bottom < spot.top - 1e-6 &&
      t.top > bottom + 1e-6 &&
      // A window goes through the wall; a picture on the other face is not in its way.
      (t.roomId === p.spaceId || t.what.startsWith("window")) &&
      shareDay(t.days, p.days),
  );
  if (hit) return `The picture overlaps the ${hit.what}.`;
  const w = cx.walls[sp.pieceIndex];
  if (!w) return "The picture is not on a wall.";
  const a = along(side, w.a);
  const b = along(side, w.b);
  const t = b === a ? 0.5 : (coord - a) / (b - a);
  const n = INWARD[side];
  const off = w.thickness / 2 + PROUD_M;
  const center: Vec2 = [
    w.a[0] + (w.b[0] - w.a[0]) * t + n[0] * off,
    w.a[1] + (w.b[1] - w.a[1]) * t + n[1] * off,
  ];
  cx.taken.push(spot);
  return {
    id: p.id,
    roomId: p.spaceId,
    on: "wall",
    center,
    width,
    height,
    bottom,
    rotationY: Math.atan2(n[0], n[1]),
    pieceIndex: sp.pieceIndex,
    stand: [center[0] + n[0] * STAND_M, center[1] + n[1] * STAND_M],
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
