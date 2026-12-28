import { skin } from "./styles/current";
/** What an NPC offers now (docs/spec/05-gameplay.md, "NPCs"). */
export interface NpcBadge {
  readonly kind: "ambient" | "conversation" | "task" | "meeting";
  /** Text beside the icon, e.g. "Task offer". */
  readonly label: string;
  /** Social capital awards this NPC gave the player, 0..3: drawn as circles (SCR-090). */
  readonly social?: number;
  /** Today's AI chat with them has counted: one more circle, in its own color (SCR-672). */
  readonly chat?: boolean;
  /** The quest mark over the label (SCR-560). */
  readonly mark?: "!" | "flag" | undefined;
}

/** Radius and gap of the social capital circles, in canvas pixels. */
const DOT_R = 8;
const DOT_GAP = 4;
/** Space between the badge, the question circles and the AI chat circle. */
const GROUP_GAP = 5;
/** Question circles are gold; the AI chat circle is blue and stands apart. */
const QUESTION_FILL = "#F2C14E";
const CHAT_FILL = "#4FC3F7";

/** One filled circle whose left edge is at `x`, centered on row `y`. */
function drawDot(g: CanvasRenderingContext2D, x: number, y: number, fill: string): void {
  g.beginPath();
  g.arc(x + DOT_R, y, DOT_R, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = 2.5;
  g.strokeStyle = "rgba(20, 24, 30, 0.85)";
  g.stroke();
}

/** Up to three question circles starting at `x`, centered on row `y`. */
function drawDots(g: CanvasRenderingContext2D, count: number, x: number, y: number): void {
  for (let i = 0; i < Math.min(3, count); i += 1)
    drawDot(g, x + i * (2 * DOT_R + DOT_GAP), y, QUESTION_FILL);
}

/** Width of `count` circles. */
function dotsWidth(count: number): number {
  const n = Math.min(3, count);
  return n <= 0 ? 0 : n * 2 * DOT_R + (n - 1) * DOT_GAP;
}

/** Edges the path just filled with a heavy line. */
function stroke(g: CanvasRenderingContext2D, color: string): void {
  g.lineWidth = 3;
  g.strokeStyle = color;
  g.stroke();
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
function drawIcon(g: CanvasRenderingContext2D, kind: NpcBadge["kind"], x: number, y: number): void {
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

/**
 * The label over an NPC: the availability badge (icon and text) on top, then a personality
 * color swatch with the name and title (the swatch color stays the personality cue). Social
 * capital circles (none until the first award) sit right of the availability badge.
 */
export function drawBadge(
  badge: NpcBadge | undefined,
  name: string,
  title: string,
  personality: { readonly label: string; readonly color: string; readonly color2?: string },
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  const { font, badge: look } = skin();
  const size = (px: number): string => `${String(Math.round(px * skin().textScale))}px`;
  g.font = `600 ${size(22)} ${font}`;
  g.textBaseline = "middle";
  if (badge) {
    const text = badge.label;
    const dots = badge.social ?? 0;
    const w = Math.min(W, 52 + g.measureText(text).width + 14);
    const dotsAt = dots > 0 ? GROUP_GAP + dotsWidth(dots) : 0;
    const chatAt = badge.chat ? GROUP_GAP + 2 * DOT_R : 0;
    const x = (W - w - dotsAt - chatAt) / 2;
    g.fillStyle = look.kind[badge.kind];
    roundRect(g, x, 2, w, 38, look.radius);
    g.fill();
    if (look.outline) stroke(g, look.outline);
    drawIcon(g, badge.kind, x + 12, 6);
    g.fillStyle = look.ink;
    g.fillText(text, x + 50, 22);
    if (dots > 0) drawDots(g, dots, x + w + GROUP_GAP, 21);
    if (badge.chat) drawDot(g, x + w + dotsAt + GROUP_GAP, 21, CHAT_FILL);
  }
  g.font = `500 ${size(17)} ${font}`;
  const line = title ? `${name} · ${title}` : name;
  const lw = Math.min(W, g.measureText(line).width + 40);
  const lx = (W - lw) / 2;
  g.fillStyle = look.plate;
  roundRect(g, lx, 46, lw, 34, look.plateRadius);
  g.fill();
  if (look.outline) stroke(g, look.outline);
  g.fillStyle = personality.color;
  g.fillRect(lx + 10, 55, 16, 16);
  if (personality.color2) {
    g.fillStyle = personality.color2;
    g.fillRect(lx + 18, 55, 8, 16);
  }
  g.fillStyle = look.plateInk;
  g.fillText(line, lx + 32, 64);
  return canvas;
}
