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

/** A speech bubble over a head: white rounded box with a tail, text wrapped to a few lines. */
export function drawSpeech(text: string, accent: string): HTMLCanvasElement {
  const probe = document.createElement("canvas").getContext("2d");
  if (probe) probe.font = FONT;
  const lines = probe ? wrapLines(text, W - 2 * PAD, (s) => probe.measureText(s).width) : [text];
  const boxH = lines.length * LINE_H + 2 * PAD;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = boxH + 16;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  g.fillStyle = "#ffffff";
  g.strokeStyle = accent;
  g.lineWidth = 4;
  g.beginPath();
  g.roundRect(2, 2, W - 4, boxH - 2, 12);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(W / 2 - 10, boxH - 2);
  g.lineTo(W / 2, boxH + 14);
  g.lineTo(W / 2 + 10, boxH - 2);
  g.fill();
  g.fillStyle = "#1b1f27";
  g.font = FONT;
  g.textBaseline = "middle";
  lines.forEach((l, i) => {
    g.fillText(l, PAD, PAD + LINE_H * i + LINE_H / 2);
  });
  return canvas;
}
