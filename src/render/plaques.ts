import * as THREE from "three";
import { PLAQUE_SIZE_M, type GeometryDescription } from "../world";

const CANVAS = { width: 256, height: 144 } as const;
/** Room around the text on the sign's canvas. */
const MARGIN = 14;

type Measure = (text: string, size: number) => number;

/**
 * The largest font size, at most `max`, at which `text` fits `width` on at most `maxLines` lines,
 * and those lines. Long names are never cut off (SCR-1691).
 */
export function fitText(
  text: string,
  measure: Measure,
  width: number,
  max: number,
  maxLines: number,
): { size: number; lines: string[] } {
  const words = text.trim().split(/\s+/);
  for (let size = max; ; size -= 2) {
    const lines: string[] = [];
    for (const word of words) {
      const last = lines[lines.length - 1];
      if (last !== undefined && measure(`${last} ${word}`, size) <= width)
        lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    // At the smallest size, keep what there is: fillText squeezes it into the width.
    if (size <= 16 || (lines.length <= maxLines && lines.every((l) => measure(l, size) <= width)))
      return { size, lines };
  }
}

/** Draws a room sign (label, and what the name adds to it) to a canvas texture. */
function plaqueTexture(text: string, subtext: string | undefined): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS.width;
  canvas.height = CANVAS.height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#2b2f36";
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const width = CANVAS.width - 2 * MARGIN;
    const font = (size: number) => `600 ${String(size)}px sans-serif`;
    const measure: Measure = (t, size) => {
      ctx.font = font(size);
      return ctx.measureText(t).width;
    };
    const draw = (block: { size: number; lines: string[] }, middle: number): void => {
      ctx.font = font(block.size);
      block.lines.forEach((line, i) => {
        const y = middle + (i - (block.lines.length - 1) / 2) * block.size * 1.1;
        ctx.fillText(line, CANVAS.width / 2, y, width);
      });
    };
    if (subtext) {
      draw(fitText(text, measure, width, 64, 1), 50);
      draw(fitText(subtext, measure, width, 30, 2), 108);
    } else draw(fitText(text, measure, width, 60, 2), CANVAS.height / 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** One plane per plaque, facing out of the room (doc 07 §2). */
export function plaqueMeshes(
  plaques: GeometryDescription["plaques"],
  elevation: number,
): THREE.Mesh[] {
  const geometry = new THREE.PlaneGeometry(PLAQUE_SIZE_M.width, PLAQUE_SIZE_M.height);
  return plaques.map((p) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ map: plaqueTexture(p.text, p.subtext) }),
    );
    mesh.position.set(p.position[0], p.position[1] + elevation, p.position[2]);
    mesh.rotation.y = p.rotationY;
    mesh.name = `plaque:${p.text}`;
    return mesh;
  });
}
