import type { RasterRGBA } from "../../src/importer";

type Rgb = readonly [number, number, number];
type Inside = (x: number, y: number) => boolean;

const SUB = 4;

/** Parses "#RRGGBB". */
export function rgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Synthetic plan raster for stage tests (doc 05 §11): anti-aliased shapes (4 × 4 supersampling)
 * painted over a white background in drawing order.
 */
export class TestCanvas implements RasterRGBA {
  readonly data: Uint8ClampedArray;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.data = new Uint8ClampedArray(width * height * 4).fill(255);
  }

  /** Paints the shape with per-pixel coverage inside the bounding box. */
  paint(box: readonly [number, number, number, number], inside: Inside, color: string): this {
    const c = rgb(color);
    const x0 = Math.max(0, Math.floor(box[0]));
    const y0 = Math.max(0, Math.floor(box[1]));
    const x1 = Math.min(this.width - 1, Math.ceil(box[2]));
    const y1 = Math.min(this.height - 1, Math.ceil(box[3]));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        let hits = 0;
        for (let sy = 0; sy < SUB; sy += 1) {
          for (let sx = 0; sx < SUB; sx += 1) {
            if (inside(x + (sx + 0.5) / SUB, y + (sy + 0.5) / SUB)) hits += 1;
          }
        }
        if (hits > 0) this.blend(x, y, c, hits / (SUB * SUB));
      }
    }
    return this;
  }

  private blend(x: number, y: number, c: Rgb, a: number): void {
    const i = (y * this.width + x) * 4;
    for (let k = 0; k < 3; k += 1) {
      this.data[i + k] = (this.data[i + k] ?? 255) * (1 - a) + (c[k] ?? 0) * a;
    }
  }

  /** Thick line (capsule) from a to b. */
  line(
    a: readonly [number, number],
    b: readonly [number, number],
    thickness: number,
    color = "#000000",
  ): this {
    const r = thickness / 2;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy || 1;
    const inside: Inside = (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2));
      return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) <= r;
    };
    const box = [
      Math.min(a[0], b[0]) - r - 1,
      Math.min(a[1], b[1]) - r - 1,
      Math.max(a[0], b[0]) + r + 1,
      Math.max(a[1], b[1]) + r + 1,
    ] as const;
    return this.paint(box, inside, color);
  }

  /** Axis-aligned filled rectangle. */
  rect(x: number, y: number, w: number, h: number, color: string): this {
    return this.paint(
      [x - 1, y - 1, x + w + 1, y + h + 1],
      (px, py) => px >= x && px <= x + w && py >= y && py <= y + h,
      color,
    );
  }

  /** Rectangle outline centered on the given edges. */
  strokeRect(
    x: number,
    y: number,
    w: number,
    h: number,
    thickness: number,
    color = "#000000",
  ): this {
    return this.line([x, y], [x + w, y], thickness, color)
      .line([x + w, y], [x + w, y + h], thickness, color)
      .line([x + w, y + h], [x, y + h], thickness, color)
      .line([x, y + h], [x, y], thickness, color);
  }

  /** Filled disk. */
  disk(cx: number, cy: number, r: number, color: string): this {
    return this.paint(
      [cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1],
      (x, y) => Math.hypot(x - cx, y - cy) <= r,
      color,
    );
  }

  /** A square closed room with walls on its edges. */
  room(x: number, y: number, w: number, h: number, thickness = 3): this {
    return this.strokeRect(x, y, w, h, thickness);
  }
}
