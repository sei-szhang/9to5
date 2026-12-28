import { FLAG_PATH, onDay, type Vec2, type WeekdayKey } from "../core";
import type { FloorModel } from "../world";

/** What a map symbol stands for. */
export type MarkerKind =
  "computer" | "item" | "person" | "meeting" | "goal" | "locked" | "unlocked" | "treasure";

/** An interactable thing that can show up on the maps once its room has been explored. */
export interface MapMarker {
  readonly id: string;
  readonly floorId: string;
  /** The room it stands in; the marker appears once this room is discovered. */
  readonly roomId: string;
  readonly position: Vec2;
  readonly kind: MarkerKind;
  /** "Your computer", or the person's name. */
  readonly label: string;
  /** Shown before its room is explored (meeting rooms, SCR-140). */
  readonly always?: boolean;
  /** The days it is there; every day when unset (SCR-1062). */
  readonly days?: readonly WeekdayKey[] | undefined;
  /** A goal of an active task or meeting is done here (SCR-1040): drawn as a flag. */
  readonly goal?: boolean;
  /** The starting point's own mark, in place of the computer picture (SCR-2000). */
  readonly glyph?: string | undefined;
}

/** Serializable form of {@link Discovery}, small enough to put into a save. */
export interface DiscoveryState {
  /** Discovered rooms as `floorId/roomId`, sorted. */
  readonly rooms: readonly string[];
  /** Doors and floors whose lock the player came across (SCR-204), sorted; absent in older saves. */
  readonly access?: readonly string[];
}

const key = (floorId: string, roomId: string): string => `${floorId}/${roomId}`;

/**
 * Which rooms the player has explored in this run (human feedback item 4). A room counts once its
 * contents are shown: the player is inside it or one of its doors is open. It never resets, so it
 * carries over from day to day.
 */
export class Discovery {
  private readonly rooms = new Set<string>();
  /** Ids of doors and floors whose lock the player knows of. */
  private readonly locks = new Set<string>();
  /** Floors the player has been on; only their maps are shown (SCR-350). */
  private readonly floors = new Set<string>();
  /** Bumps whenever a room is added, so drawing code can cache. */
  revision = 0;

  constructor(state?: DiscoveryState) {
    for (const r of state?.rooms ?? []) this.rooms.add(r);
    this.encounter(state?.access ?? []);
  }

  /** Marks `floorId` as been on. Returns true the first time. */
  visitFloor(floorId: string): boolean {
    if (this.floors.has(floorId)) return false;
    this.floors.add(floorId);
    this.revision += 1;
    return true;
  }

  /** True once the player has been on the floor. */
  visitedFloor(floorId: string): boolean {
    return this.floors.has(floorId);
  }

  /** Marks rooms of `floorId` as explored. Returns true when any was new. */
  discover(floorId: string, roomIds: Iterable<string>): boolean {
    let added = false;
    for (const id of roomIds) {
      const k = key(floorId, id);
      this.floors.add(floorId);
      if (!this.rooms.has(k)) {
        this.rooms.add(k);
        added = true;
      }
    }
    if (added) this.revision += 1;
    return added;
  }

  /** Every floor and room is known from the start: a building with no run to explore it in. */
  knowAll(models: readonly Pick<FloorModel, "floorId" | "rooms">[]): void {
    for (const m of models) {
      this.visitFloor(m.floorId);
      this.discover(
        m.floorId,
        m.rooms.map((r) => r.id),
      );
    }
  }

  /** Notes locks (door and floor ids) the player came across. */
  encounter(ids: Iterable<string>): void {
    for (const id of ids) {
      if (this.locks.has(id)) continue;
      this.locks.add(id);
      this.revision += 1;
    }
  }

  /** True once the player came across the lock of door or floor `id`. */
  hasEncountered(id: string): boolean {
    return this.locks.has(id);
  }

  /** Forgets every explored room and known lock (before restoring an earlier save). */
  clear(): void {
    if (this.rooms.size === 0 && this.locks.size === 0 && this.floors.size === 0) return;
    this.floors.clear();
    this.rooms.clear();
    this.locks.clear();
    this.revision += 1;
  }

  /** Explored rooms and known locks become exactly those of a save. */
  restore(state: DiscoveryState): void {
    this.clear();
    for (const k of state.rooms) {
      const i = k.indexOf("/");
      this.discover(k.slice(0, i), [k.slice(i + 1)]);
    }
    this.encounter(state.access ?? []);
  }

  has(floorId: string, roomId: string): boolean {
    return this.rooms.has(key(floorId, roomId));
  }

  /** The markers there on `day` on `floorId` whose room has been explored. */
  visible(markers: readonly MapMarker[], floorId: string, day = 0): MapMarker[] {
    return markers.filter(
      (m) =>
        m.floorId === floorId &&
        onDay(m.days, day) &&
        (m.always === true || this.has(floorId, m.roomId)),
    );
  }

  toJSON(): DiscoveryState {
    const rooms = [...this.rooms].sort();
    return this.locks.size > 0 ? { rooms, access: [...this.locks].sort() } : { rooms };
  }
}

/** Draws marker symbols with `toPx` mapping plan meters to canvas pixels. */
export function drawMarkers(
  ctx: CanvasRenderingContext2D,
  markers: readonly MapMarker[],
  toPx: (p: Vec2) => Vec2,
  size = 5,
  highlightId?: string,
): void {
  for (const m of markers) {
    const q = toPx(m.position);
    const hot = m.id === highlightId;
    const r = hot ? size * 1.5 : size;
    ctx.lineWidth = hot ? 2 : 1.25;
    ctx.strokeStyle = hot ? "#f2c94c" : "#ffffff";
    if (m.goal === true) {
      drawGoal(ctx, q, r * 1.5);
    } else if (m.kind === "computer") {
      ctx.fillStyle = "#e07a00";
      ctx.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r);
      ctx.strokeRect(q[0] - r, q[1] - r, 2 * r, 2 * r);
      if (m.glyph === undefined) {
        ctx.fillStyle = "#4fc3f7";
        ctx.fillRect(q[0] - r * 0.6, q[1] - r * 0.6, r * 1.2, r * 0.8);
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 ${String(Math.round(r * 1.7))}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(m.glyph, q[0], q[1] + r * 0.1, 2 * r);
      }
    } else if (m.kind === "meeting") {
      // A calendar page: purple sheet with a white header strip.
      ctx.fillStyle = "#7e57c2";
      ctx.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r);
      ctx.strokeRect(q[0] - r, q[1] - r, 2 * r, 2 * r);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(q[0] - r, q[1] - r, 2 * r, r * 0.55);
      ctx.fillRect(q[0] - r * 0.5, q[1] - r * 0.05, r * 0.35, r * 0.35);
      ctx.fillRect(q[0] + r * 0.15, q[1] - r * 0.05, r * 0.35, r * 0.35);
    } else if (m.kind === "item") {
      // A usable item: a teal diamond with a white center.
      ctx.fillStyle = "#00897b";
      drawDiamond(ctx, q, r * 1.3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      drawDiamond(ctx, q, r * 0.45);
      ctx.fill();
    } else if (m.kind === "treasure") {
      // Treasure Sense: a gold star.
      ctx.fillStyle = "#ffb300";
      drawStar(ctx, q, r * 1.4);
      ctx.fill();
      ctx.stroke();
    } else if (m.kind === "locked" || m.kind === "unlocked") {
      drawPadlock(ctx, q, r, m.kind === "locked");
    } else {
      ctx.fillStyle = "#d9534f";
      ctx.beginPath();
      ctx.arc(q[0], q[1], r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(q[0], q[1] - r * 0.3, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(q[0] - r * 0.45, q[1] + r * 0.05, r * 0.9, r * 0.4);
    }
  }
}

/** The task goal symbol: a yellow disc with a dark flag. */
function drawGoal(ctx: CanvasRenderingContext2D, q: Vec2, r: number): void {
  ctx.fillStyle = GOAL_FILL;
  ctx.beginPath();
  ctx.arc(q[0], q[1], r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = GOAL_INK;
  const scale = (r * 1.45) / 20;
  ctx.save();
  ctx.translate(q[0] - 12.5 * scale, q[1] - 12 * scale);
  ctx.scale(scale, scale);
  ctx.fill(new Path2D(FLAG_PATH));
  ctx.restore();
}

const GOAL_FILL = "#f2c94c";
const GOAL_INK = "#1c1f24";

/** Whether task goals wait on floors above or below `floorId` (SCR-1040). */
export function goalDirections(
  floors: readonly { readonly id: string; readonly level: number }[],
  floorId: string,
  goals: readonly MapMarker[],
): { readonly up: boolean; readonly down: boolean } {
  const level = (id: string): number => floors.find((f) => f.id === id)?.level ?? 0;
  const here = level(floorId);
  return {
    up: goals.some((g) => level(g.floorId) > here),
    down: goals.some((g) => level(g.floorId) < here),
  };
}

/** A corner badge on the minimap: a flag with an arrow toward each floor direction with a goal. */
export function drawOffFloorGoals(
  ctx: CanvasRenderingContext2D,
  directions: { readonly up: boolean; readonly down: boolean },
): void {
  const { up, down } = directions;
  if (!up && !down) return;
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = "#ffffff";
  drawGoal(ctx, [11, 11], 7);
  ctx.fillStyle = GOAL_FILL;
  ctx.font = "800 11px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`${up ? "▲" : ""}${down ? "▼" : ""}`, 21, 12);
}

function drawDiamond(ctx: CanvasRenderingContext2D, q: Vec2, r: number): void {
  ctx.beginPath();
  ctx.moveTo(q[0], q[1] - r);
  ctx.lineTo(q[0] + r, q[1]);
  ctx.lineTo(q[0], q[1] + r);
  ctx.lineTo(q[0] - r, q[1]);
  ctx.closePath();
}

/** A padlock: red and shut, or green with its shackle swung open (shape and color both differ). */
function drawPadlock(ctx: CanvasRenderingContext2D, q: Vec2, r: number, locked: boolean): void {
  const color = locked ? "#d32f2f" : "#2e7d32";
  const edge = ctx.strokeStyle;
  const width = ctx.lineWidth;
  const x = q[0] + (locked ? 0 : r * 0.7);
  const shackle = (): void => {
    ctx.beginPath();
    ctx.arc(x, q[1] - r * 0.2, r * 0.6, Math.PI, 0);
    ctx.stroke();
  };
  ctx.lineWidth = width + r * 0.6;
  shackle();
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.4;
  shackle();
  ctx.strokeStyle = edge;
  ctx.lineWidth = width;
  ctx.fillStyle = color;
  ctx.fillRect(q[0] - r, q[1] - r * 0.2, 2 * r, r * 1.3);
  ctx.strokeRect(q[0] - r, q[1] - r * 0.2, 2 * r, r * 1.3);
}

/**
 * The rooms whose contents are shown on a floor: the one the player stands in and every room
 * behind an open door (SCR-031). The session uses it for rendering and for {@link Discovery}; the
 * headless playtest harness (`test/helpers/playtest.ts`) uses it to explore exactly the same way.
 */
export function shownRooms(
  model: FloorModel,
  openDoorIds: ReadonlySet<string>,
  currentRoomId: string | undefined,
): Set<string> {
  const shown = new Set<string>(currentRoomId !== undefined ? [currentRoomId] : []);
  for (const d of model.geometry.doors)
    if (openDoorIds.has(d.door.id)) for (const r of d.roomIds) shown.add(r);
  return shown;
}

/** A five-pointed star path. */
function drawStar(ctx: CanvasRenderingContext2D, [x, y]: Vec2, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    const k = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
}
