import { THOUGHT_BUBBLE, THOUGHT_PREFIX } from "../core";

const W = 320;
const LINE_H = 26;
const PAD = 12;
const FONT = "600 20px system-ui, sans-serif";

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

/** A thought bubble: a cloud with three dots, trailing two small circles down to the head. */
function drawThought(accent: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W;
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
  oval(W / 2, 37, 66, 34);
  oval(W / 2 - 18, 83, 11, 9);
  oval(W / 2 - 4, 101, 7, 6);
  g.fillStyle = "#1b1f27";
  for (const dx of [-26, 0, 26]) {
    g.beginPath();
    g.arc(W / 2 + dx, 37, 8, 0, 2 * Math.PI);
    g.fill();
  }
  return canvas;
}

/** A speech bubble over a head: white rounded box with a tail, text wrapped to a few lines. */
export function drawSpeech(text: string, accent: string): HTMLCanvasElement {
  if (text === THOUGHT_BUBBLE) return drawThought(accent);
  const thought = text.startsWith(THOUGHT_PREFIX);
  const words = thought ? text.slice(THOUGHT_PREFIX.length) : text;
  const font = thought ? `italic ${FONT}` : FONT;
  const probe = document.createElement("canvas").getContext("2d");
  if (probe) probe.font = font;
  const lines = probe ? wrapLines(words, W - 4 * PAD, (s) => probe.measureText(s).width) : [words];
  const boxH = lines.length * LINE_H + 2 * PAD;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = boxH + (thought ? 30 : 16);
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  g.fillStyle = "#ffffff";
  g.strokeStyle = accent;
  g.lineWidth = 4;
  g.beginPath();
  g.roundRect(2, 2, W - 4, boxH - 2, thought ? 36 : 12);
  g.fill();
  g.stroke();
  if (thought) {
    // Two small circles lead down to the head in place of a tail.
    for (const [x, y, r] of [
      [W / 2 - 8, boxH + 9, 8],
      [W / 2, boxH + 23, 5],
    ] as const) {
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.stroke();
      g.fill();
    }
  } else {
    g.beginPath();
    g.moveTo(W / 2 - 10, boxH - 2);
    g.lineTo(W / 2, boxH + 14);
    g.lineTo(W / 2 + 10, boxH - 2);
    g.fill();
  }
  g.fillStyle = "#1b1f27";
  g.font = font;
  g.textBaseline = "middle";
  lines.forEach((l, i) => {
    g.fillText(l, 2 * PAD, PAD + LINE_H * i + LINE_H / 2);
  });
  return canvas;
}
