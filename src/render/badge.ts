/** What a coworker offers now (docs/workweek/gameplay-design.md, "Coworkers"). */
export interface CoworkerBadge {
  readonly kind: "ambient" | "conversation" | "task" | "meeting";
  /** Text beside the icon, e.g. "Task offer". */
  readonly label: string;
  /** Social capital awards this coworker gave the player, 0..3: drawn as circles (SCR-090). */
  readonly social?: number;
  /** The quest mark over the label (SCR-560). */
  readonly mark?: "!" | "?" | undefined;
}

/** Radius and gap of the social capital circles, in canvas pixels. */
const DOT_R = 8;
const DOT_GAP = 6;

/** Up to three filled circles starting at `x`, centered on row `y`. */
function drawDots(g: CanvasRenderingContext2D, count: number, x: number, y: number): void {
  for (let i = 0; i < Math.min(3, count); i += 1) {
    g.beginPath();
    g.arc(x + DOT_R + i * (2 * DOT_R + DOT_GAP), y, DOT_R, 0, Math.PI * 2);
    g.fillStyle = "#F2C14E";
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = "rgba(20, 24, 30, 0.85)";
    g.stroke();
  }
}

/** Width of `count` circles. */
function dotsWidth(count: number): number {
  const n = Math.min(3, count);
  return n <= 0 ? 0 : n * 2 * DOT_R + (n - 1) * DOT_GAP;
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
  else if (kind === "meeting") {
    // A calendar page.
    roundRect(g, x + 1, y + 4, 24, 23, 3);
    g.stroke();
    g.fillRect(x + 1, y + 4, 24, 7);
    g.fillRect(x + 6, y + 16, 5, 5);
  } else if (kind === "conversation") {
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
  meeting: "#5E35B1",
};

/**
 * The label over a coworker: the availability badge (icon and text) on top, then a personality
 * color swatch with the name and title (the swatch color stays the personality cue). Social
 * capital circles (none until the first award) sit right of the availability badge.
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
    const dots = badge.social ?? 0;
    const w = Math.min(W, 52 + g.measureText(text).width + 14);
    const x = (W - w - (dots > 0 ? dotsWidth(dots) + 10 : 0)) / 2;
    g.fillStyle = KIND_FILL[badge.kind];
    roundRect(g, x, 2, w, 38, 10);
    g.fill();
    drawIcon(g, badge.kind, x + 12, 6);
    g.fillStyle = "#ffffff";
    g.fillText(text, x + 50, 22);
    if (dots > 0) drawDots(g, dots, x + w + 10, 21);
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
