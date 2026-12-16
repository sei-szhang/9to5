import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { ConnectorSpec, GameplayMarkers, RoomSpec, Vec2 } from "../../core";
import type { EditorFloor } from "../model/draft";
import { PICK_RADIUS_PX, type ConnectorPick } from "../model/plan-picks";

const COLORS = {
  room: "#eef0f3",
  wall: "#1d2733",
  door: "#2e7d32",
  mark: "#8e5cc2",
  linked: "#e07a00",
  pending: "#e07a00",
  start: "#1976d2",
};

/** Vector plan of one floor (issue #36): rooms, walls, doors, stairs/elevator marks, start points. */
export function PlanView(props: {
  readonly floor: EditorFloor;
  readonly markers: GameplayMarkers;
  readonly connectors: readonly ConnectorSpec[];
  readonly pending: ConnectorPick | undefined;
  /** Room fill color (default light gray); the Rooms step marks unlabeled rooms. */
  readonly roomFill?: (room: RoomSpec) => string;
  /** Room drawn with a thick outline. */
  readonly selectedRoomId?: string | undefined;
  /** Hide the start point / link list under the plan. */
  readonly hideList?: boolean;
  /** A plan click: the image pixel, and the pick radius in image pixels (18 screen pixels). */
  readonly onClick: (position: Vec2, radiusPx: number) => void;
}): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null);
  const { floor } = props;
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = floor.source.widthPx;
    canvas.height = floor.source.heightPx;
    draw(ctx, props);
  }, [props, floor]);
  const [hover, setHover] = useState<Vec2 | undefined>();
  return (
    <div class="editor-plan-wrap">
      <canvas
        ref={ref}
        class="editor-plan"
        aria-label={`Plan of ${floor.name}`}
        onMouseMove={(e) => {
          const canvas = e.currentTarget;
          setHover(planPoint(canvas.getBoundingClientRect(), canvas, e.clientX, e.clientY));
        }}
        onMouseLeave={() => {
          setHover(undefined);
        }}
        onClick={(e) => {
          const canvas = e.currentTarget;
          const box = canvas.getBoundingClientRect();
          const p = planPoint(box, canvas, e.clientX, e.clientY);
          const scale = Math.min(box.width / canvas.width, box.height / canvas.height);
          if (p) props.onClick(p, Math.max(PICK_RADIUS_PX, PICK_RADIUS_PX / scale));
        }}
      />
      <p class="muted editor-plan-xy">{hover ? `x ${xy(hover)}` : "x —, y —"}</p>
      {props.hideList ? null : <PlanList {...props} />}
    </div>
  );
}

/** "412, y 230": a plan point in whole image pixels. */
function xy(p: Vec2): string {
  return `${String(Math.round(p[0]))}, y ${String(Math.round(p[1]))}`;
}

/** Text list of this floor's start points and stairs/elevator stops, by x/y (issue #2 feedback). */
function PlanList(props: Parameters<typeof PlanView>[0]): JSX.Element {
  const { floor, markers, connectors } = props;
  const starts = markers.startDesks.filter((s) => s.floorId === floor.id);
  const stops = connectors.flatMap((c) =>
    c.stops.filter((s) => s.floorId === floor.id).map((s) => ({ name: c.name, s })),
  );
  return (
    <ul class="editor-plan-list">
      {starts.map((s, i) => (
        <li key={`s${String(i)}`}>
          Start point {i + 1}: x {xy(s.position)}
        </li>
      ))}
      {stops.map(({ name, s }, i) => (
        <li key={`c${String(i)}`}>
          {name}: x {xy(s.position)}
        </li>
      ))}
      {starts.length + stops.length === 0 ? (
        <li class="muted">No start points or floor links on this floor.</li>
      ) : null}
    </ul>
  );
}

/**
 * Image pixel under a client point. The canvas is drawn with `object-fit: contain`, so when its
 * box is capped by max-height the plan is letterboxed inside it (issue #2: clicks landed off).
 * Returns undefined for a click in the letterbox margin.
 */
export function planPoint(
  box: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  },
  image: { readonly width: number; readonly height: number },
  clientX: number,
  clientY: number,
): Vec2 | undefined {
  const scale = Math.min(box.width / image.width, box.height / image.height);
  if (!(scale > 0)) return undefined;
  const x = (clientX - box.left - (box.width - image.width * scale) / 2) / scale;
  const y = (clientY - box.top - (box.height - image.height * scale) / 2) / scale;
  return x < 0 || y < 0 || x > image.width || y > image.height ? undefined : [x, y];
}

function dot(ctx: CanvasRenderingContext2D, p: Vec2, r: number, fill: string, ring?: string): void {
  ctx.beginPath();
  ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (ring) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = ring;
    ctx.stroke();
  }
}

function label(ctx: CanvasRenderingContext2D, p: Vec2, text: string, size: number): void {
  ctx.font = `bold ${String(size)}px sans-serif`;
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = COLORS.linked;
  ctx.strokeText(text, p[0] + 16, p[1] + size / 3);
  ctx.fillText(text, p[0] + 16, p[1] + size / 3);
}

function draw(ctx: CanvasRenderingContext2D, props: Parameters<typeof PlanView>[0]): void {
  const { floor, markers, connectors, pending } = props;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const r of floor.rooms) {
    ctx.beginPath();
    r.polygon.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    });
    ctx.closePath();
    ctx.fillStyle = props.roomFill?.(r) ?? COLORS.room;
    ctx.fill();
    if (r.id === props.selectedRoomId) {
      ctx.lineWidth = Math.max(4, ctx.canvas.width / 200);
      ctx.strokeStyle = COLORS.start;
      ctx.stroke();
    }
  }
  ctx.strokeStyle = COLORS.wall;
  ctx.lineCap = "round";
  for (const w of floor.walls) {
    ctx.lineWidth = Math.max(2, w.thicknessPx);
    ctx.beginPath();
    ctx.moveTo(w.a[0], w.a[1]);
    ctx.lineTo(w.b[0], w.b[1]);
    ctx.stroke();
  }
  for (const d of floor.doors) dot(ctx, d.center, 3, COLORS.door);
  for (const p of floor.pois.filter((x) => x.kind.startsWith("stairs") || x.kind === "elevator")) {
    dot(ctx, p.position, 9, COLORS.mark);
  }
  for (const c of floor.connectorCandidates) dot(ctx, c.position, 9, COLORS.mark);
  const font = Math.max(14, Math.round(ctx.canvas.width / 70));
  for (const c of connectors) {
    for (const s of c.stops.filter((x) => x.floorId === floor.id)) {
      dot(ctx, s.position, 12, "transparent", COLORS.linked);
      label(ctx, s.position, c.name, font);
    }
  }
  if (pending?.floorId === floor.id) dot(ctx, pending.position, 15, "transparent", COLORS.pending);
  for (const s of markers.startDesks.filter((x) => x.floorId === floor.id)) {
    dot(ctx, s.position, 8, COLORS.start, "#fff");
  }
}
