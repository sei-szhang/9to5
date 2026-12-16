import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import type { ConnectorSpec, GameplayMarkers, Vec2 } from "../../core";
import type { EditorFloor } from "../model/draft";
import type { ConnectorPick } from "../model/plan-picks";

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
  readonly onClick: (position: Vec2) => void;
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
  return (
    <canvas
      ref={ref}
      class="editor-plan"
      aria-label={`Plan of ${floor.name}`}
      onClick={(e) => {
        const canvas = e.currentTarget;
        const box = canvas.getBoundingClientRect();
        props.onClick([
          ((e.clientX - box.left) * canvas.width) / box.width,
          ((e.clientY - box.top) * canvas.height) / box.height,
        ]);
      }}
    />
  );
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

function draw(ctx: CanvasRenderingContext2D, props: Parameters<typeof PlanView>[0]): void {
  const { floor, markers, connectors, pending } = props;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = COLORS.room;
  for (const r of floor.rooms) {
    ctx.beginPath();
    r.polygon.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    });
    ctx.closePath();
    ctx.fill();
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
  const linked = connectors.flatMap((c) => c.stops.filter((s) => s.floorId === floor.id));
  for (const p of floor.pois.filter((x) => x.kind.startsWith("stairs") || x.kind === "elevator")) {
    dot(ctx, p.position, 9, COLORS.mark);
  }
  for (const c of floor.connectorCandidates) dot(ctx, c.position, 9, COLORS.mark);
  for (const s of linked) dot(ctx, s.position, 12, "transparent", COLORS.linked);
  if (pending?.floorId === floor.id) dot(ctx, pending.position, 15, "transparent", COLORS.pending);
  for (const s of markers.startDesks.filter((x) => x.floorId === floor.id)) {
    dot(ctx, s.position, 8, COLORS.start, "#fff");
  }
}
