import { skin } from "./styles/current";
import { THOUGHT_BUBBLE, THOUGHT_PREFIX } from "../core";

const W = 320;
const LINE_H = 26;
/** Empty space around the text, sideways and above and below. */
const PAD_X = 14;
const PAD_Y = 8;
/** Narrowest box, so the tail still fits under it. */
const MIN_W = 48;
/** Widest line of text before it wraps. */
const WRAP_W = W - 48;
/** The empty thought bubble's width. */
const DOTS_W = 140;
const speechFont = (): string =>
  `600 ${String(Math.round(20 * skin().textScale))}px ${skin().font}`;

/** Splits `text` into lines no wider than `maxWidth` using `measure`. */
export function wrapLines(
  text: string,
  maxWidth: number,
  measure: (s: string) => number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line === "" ? word : `${line} ${word}`;
    if (line !== "" && measure(next) > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line !== "") lines.push(line);
  return lines;
}

/** The box fits its longest line, with a little room around it. */
export function bubbleWidth(lines: readonly string[], measure: (s: string) => number): number {
  const longest = Math.max(0, ...lines.map(measure));
  return Math.min(W, Math.max(MIN_W, Math.ceil(longest) + 2 * PAD_X));
}

/** A thought bubble: a cloud with three dots, trailing two small circles down to the head. */
function drawThought(accent: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = DOTS_W;
  canvas.height = 110;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  g.fillStyle = "#ffffff";
  g.strokeStyle = accent;
  g.lineWidth = 4;
  const oval = (x: number, y: number, rx: number, ry: number): void => {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    g.stroke();
    g.fill();
  };
  oval(DOTS_W / 2, 37, 66, 34);
  oval(DOTS_W / 2 - 18, 83, 11, 9);
  oval(DOTS_W / 2 - 4, 101, 7, 6);
  g.fillStyle = "#1b1f27";
  for (const dx of [-26, 0, 26]) {
    g.beginPath();
    g.arc(DOTS_W / 2 + dx, 37, 8, 0, 2 * Math.PI);
    g.fill();
  }
  return canvas;
}

/** A speech bubble over a head: white rounded box with a tail, text wrapped to a few lines. */
export function drawSpeech(text: string, accent: string): HTMLCanvasElement {
  if (text === THOUGHT_BUBBLE) return drawThought(accent);
  const thought = text.startsWith(THOUGHT_PREFIX);
  const words = thought ? text.slice(THOUGHT_PREFIX.length) : text;
  const font = thought ? `italic ${speechFont()}` : speechFont();
  const look = skin().speech;
  const probe = document.createElement("canvas").getContext("2d");
  if (probe) probe.font = font;
  // Without a canvas to measure with, assume the widest box.
  const measure = (s: string): number => probe?.measureText(s).width ?? WRAP_W;
  const lines = wrapLines(words, WRAP_W, measure);
  const width = bubbleWidth(lines, measure);
  const mid = width / 2;
  const boxH = lines.length * LINE_H + 2 * PAD_Y;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = boxH + (thought ? 30 : 16);
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  g.fillStyle = look.fill;
  g.strokeStyle = accent;
  g.lineWidth = 4;
  g.beginPath();
  g.roundRect(2, 2, width - 4, boxH - 2, thought ? Math.min(36, boxH / 2) : look.radius);
  g.fill();
  g.stroke();
  if (thought) {
    // Two small circles lead down to the head in place of a tail.
    for (const [x, y, r] of [
      [mid - 8, boxH + 9, 8],
      [mid, boxH + 23, 5],
    ] as const) {
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.stroke();
      g.fill();
    }
  } else {
    g.beginPath();
    g.moveTo(mid - 10, boxH - 2);
    g.lineTo(mid, boxH + 14);
    g.lineTo(mid + 10, boxH - 2);
    g.fill();
  }
  g.fillStyle = look.ink;
  g.font = font;
  g.textBaseline = "middle";
  g.textAlign = "center";
  lines.forEach((l, i) => {
    g.fillText(l, mid, PAD_Y + LINE_H * i + LINE_H / 2, width - 8);
  });
  return canvas;
}
