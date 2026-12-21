/** What a coworker offers now (docs/workweek/gameplay-design.md, "Coworkers"). */
export interface CoworkerBadge {
  readonly kind: "ambient" | "conversation" | "task";
  /** Text beside the icon, e.g. "Task offer". */
  readonly label: string;
}

const W = 300;
const H = 84;

function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Icon shapes: one speech bubble (ambient), two bubbles (work talk), a clipboard (task offer). */
function drawIcon(
  g: CanvasRenderingContext2D,
  kind: CoworkerBadge["kind"],
  x: number,
  y: number,
): void {
  g.fillStyle = "#ffffff";
  g.strokeStyle = "#ffffff";
  g.lineWidth = 3;
  const bubble = (bx: number, by: number, s: number): void => {
    roundRect(g, bx, by, 22 * s, 15 * s, 5 * s);
    g.fill();
    g.beginPath();
    g.moveTo(bx + 5 * s, by + 14 * s);
    g.lineTo(bx + 4 * s, by + 21 * s);
    g.lineTo(bx + 11 * s, by + 14 * s);
    g.fill();
  };
  if (kind === "ambient") bubble(x, y + 2, 1.1);
  else if (kind === "conversation") {
    bubble(x, y, 0.85);
    bubble(x + 10, y + 9, 0.85);
  } else {
    roundRect(g, x + 3, y + 2, 20, 26, 3);
    g.stroke();
    g.fillRect(x + 8, y, 10, 5);
    g.fillRect(x + 8, y + 11, 10, 3);
    g.fillRect(x + 8, y + 18, 10, 3);
  }
}

/** Fill color of each badge kind (distinct from personality colors, which use the swatch). */
const KIND_FILL: Readonly<Record<CoworkerBadge["kind"], string>> = {
  ambient: "#3D4652",
  conversation: "#2E6B57",
  task: "#8A5A14",
};

/**
 * The label over a coworker: the availability badge (icon and text) on top, then a personality
 * color swatch with the name and title (the swatch color stays the personality cue).
 */
export function drawBadge(
  badge: CoworkerBadge | undefined,
  name: string,
  title: string,
  personality: { readonly label: string; readonly color: string },
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  g.font = "600 22px system-ui, sans-serif";
  g.textBaseline = "middle";
  if (badge) {
    const text = badge.label;
    const w = Math.min(W, 52 + g.measureText(text).width + 14);
    const x = (W - w) / 2;
    g.fillStyle = KIND_FILL[badge.kind];
    roundRect(g, x, 2, w, 38, 10);
    g.fill();
    drawIcon(g, badge.kind, x + 12, 6);
    g.fillStyle = "#ffffff";
    g.fillText(text, x + 50, 22);
  }
  g.font = "500 17px system-ui, sans-serif";
  const line = title ? `${name} · ${title}` : name;
  const lw = Math.min(W, g.measureText(line).width + 40);
  const lx = (W - lw) / 2;
  g.fillStyle = "rgba(20, 24, 30, 0.78)";
  roundRect(g, lx, 46, lw, 34, 8);
  g.fill();
  g.fillStyle = personality.color;
  g.fillRect(lx + 10, 55, 16, 16);
  g.fillStyle = "#ffffff";
  g.fillText(line, lx + 32, 64);
  return canvas;
}
