/**
 * Each style's ceiling (SCR-2260): how it colors the room's own shade, what it draws across it,
 * the lamps it hangs and the odd piece it adds here and there. Everything stays within
 * `CEILING_DROP_M` of the ceiling and `CEILING_REACH_M` of its spot.
 */
import * as THREE from "three";
import type { StyleId, Vec2 } from "../../core";
import { rect, spread, type Bounds, type Paint, type Triangle } from "../ceiling-paint";

/** Decor hangs no lower than this under the ceiling (m), well above anyone's head. */
export const CEILING_DROP_M = 0.45;
/** How far a fitting reaches from its spot (m). */
export const CEILING_REACH_M = 0.65;

/** The colors of one room's ceiling: from its walls, its floor, and two for the fittings. */
export interface Tones {
  readonly base: THREE.Color;
  readonly line: THREE.Color;
  readonly lamp: THREE.Color;
  readonly metal: THREE.Color;
  /** Any other color, as this style casts it. */
  readonly cast: (color: string) => THREE.Color;
}

/** One room being decorated. */
export interface Ceiling {
  readonly paint: Paint;
  readonly tris: readonly Triangle[];
  readonly bounds: Bounds;
  /** Height of the ceiling (m). */
  readonly y: number;
  /** The room's floor color as the world gives it. */
  readonly floor: string;
  readonly tones: Tones;
  readonly rnd: () => number;
}

/** A lamp or other piece hung at a spot. */
export type Fitting = (paint: Paint, at: Vec2, y: number, tones: Tones) => void;

/** How one rendering style does a ceiling. */
export interface CeilingStyle {
  /** A shade to lean the colors to, and how far. */
  readonly shade?: readonly [string, number];
  /** Drains every color to gray. */
  readonly gray?: boolean;
  readonly surface: (ceiling: Ceiling) => void;
  /** One kind of lamp per room. */
  readonly lamps: readonly Fitting[];
  /** At most one of these to a room. */
  readonly odd: readonly Fitting[];
}

const v = (at: Vec2, y: number): THREE.Vector3 => new THREE.Vector3(at[0], y, at[1]);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const tube = (top: number, bottom: number, h: number, sides = 16) =>
  new THREE.CylinderGeometry(top, bottom, h, sides);
const ring = (radius: number, thick: number, sides = 24) =>
  new THREE.TorusGeometry(radius, thick, 6, sides).rotateX(Math.PI / 2);

/** A many-pointed star as a thin slab, lying flat or standing upright. */
function star(points: number, outer: number, inner: number, upright = false) {
  const shape = new THREE.Shape(
    Array.from({ length: points * 2 }, (_, i) => {
      const r = i % 2 ? inner : outer;
      const a = (i * Math.PI) / points + Math.PI / 2;
      return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a));
    }),
  );
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
  return upright ? g : g.rotateX(Math.PI / 2);
}

/** The cord or chain something hangs by. */
const cord = (paint: Paint, at: Vec2, y: number, length: number, color: THREE.Color, w = 0.015) => {
  paint.solid(box(w, length, w), v(at, y - length / 2), color);
};

/** Lines across the room, `dir` x running along z and the other way about. */
function lines(c: Ceiling, dir: "x" | "z", step: number, width: number, shift = 0): Vec2[][] {
  const { min, max } = c.bounds;
  const half = width / 2;
  return dir === "x"
    ? spread(min[0], max[0], step).map((x) =>
        rect(x + shift - half, min[1], x + shift + half, max[1]),
      )
    : spread(min[1], max[1], step).map((z) =>
        rect(min[0], z + shift - half, max[0], z + shift + half),
      );
}

/** The way across the room's shorter side. */
const across = (c: Ceiling): "x" | "z" =>
  c.bounds.max[0] - c.bounds.min[0] >= c.bounds.max[1] - c.bounds.min[1] ? "x" : "z";

const draw = (c: Ceiling, shapes: Vec2[][], color: THREE.Color, depth = 0.006): void => {
  c.paint.within(shapes, c.tris, c.y - depth, color);
};

/** Squares of a grid of about `size`, each with its column and row. */
function cells(c: Ceiling, size: number, gap: number): { shape: Vec2[]; i: number; j: number }[] {
  const { min, max } = c.bounds;
  const half = (size - gap) / 2;
  return spread(min[0], max[0], size).flatMap((x, i) =>
    spread(min[1], max[1], size).map((z, j) => ({
      shape: rect(x - half, z - half, x + half, z + half),
      i,
      j,
    })),
  );
}

// Lifelike: an office ceiling.

/** Beams over warm floors, a tile grid over cool ones, coffers over the rest. */
function office(c: Ceiling): void {
  const floor = new THREE.Color(c.floor).convertLinearToSRGB();
  const warm = floor.r - floor.b > 0.1;
  const cool = floor.b - floor.r > 0.02;
  const [step, width] = warm ? [1.5, 0.16] : cool ? [1.2, 0.035] : [2.4, 0.12];
  const ways = warm ? [across(c)] : (["x", "z"] as const);
  for (const way of ways) draw(c, lines(c, way, step, width), c.tones.line);
}

const panel: Fitting = (paint, at, y, t) => {
  paint.solid(box(1.0, 0.03, 0.5), v(at, y - 0.02), t.metal);
  paint.solid(box(0.9, 0.02, 0.4), v(at, y - 0.04), t.lamp);
};
const dome: Fitting = (paint, at, y, t) => {
  paint.solid(tube(0.3, 0.3, 0.04), v(at, y - 0.025), t.metal);
  paint.solid(tube(0.24, 0.16, 0.06), v(at, y - 0.07), t.lamp);
};
const pendant: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.22, t.metal, 0.02);
  paint.solid(tube(0.08, 0.26, 0.16), v(at, y - 0.3), t.line);
  paint.solid(tube(0.19, 0.19, 0.02), v(at, y - 0.39), t.lamp);
};
const fan: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.2, t.metal, 0.04);
  paint.solid(tube(0.11, 0.11, 0.1, 12), v(at, y - 0.24), t.metal);
  for (let i = 0; i < 2; i += 1)
    paint.solid(box(1.2, 0.015, 0.14), v(at, y - 0.22), t.line, (i * Math.PI) / 2);
  paint.solid(tube(0.08, 0.05, 0.05, 12), v(at, y - 0.31), t.lamp);
};
const vent: Fitting = (paint, at, y, t) => {
  paint.solid(box(0.55, 0.02, 0.55), v(at, y - 0.015), t.base);
  for (const dz of [-0.16, -0.05, 0.06, 0.17])
    paint.solid(box(0.45, 0.015, 0.05), v([at[0], at[1] + dz], y - 0.03), t.metal);
};

// Comic: halftone dots, bursts and a big bulb.

function dots(c: Ceiling): void {
  const { min, max } = c.bounds;
  const shapes = spread(min[0], max[0], 0.55).flatMap((x, i) =>
    spread(min[1], max[1], 0.55).map((z): Vec2[] => {
      const cz = z + (i % 2) * 0.27;
      return Array.from({ length: 8 }, (_, k): Vec2 => {
        const a = (k * Math.PI) / 4;
        return [x + 0.09 * Math.cos(a), cz + 0.09 * Math.sin(a)];
      });
    }),
  );
  draw(c, shapes, c.tones.line);
}
const burst: Fitting = (paint, at, y, t) => {
  paint.solid(star(12, 0.56, 0.38), v(at, y - 0.01), t.cast("#111111"));
  paint.solid(star(12, 0.48, 0.32), v(at, y - 0.035), t.cast("#FFD93B"));
  paint.solid(tube(0.2, 0.12, 0.08), v(at, y - 0.09), t.lamp);
};
const bulb: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.16, t.cast("#111111"), 0.035);
  paint.solid(tube(0.09, 0.09, 0.07), v(at, y - 0.19), t.cast("#111111"));
  paint.solid(new THREE.IcosahedronGeometry(0.11, 1), v(at, y - 0.32), t.cast("#FFE25A"));
};
const pow: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.08, t.cast("#111111"));
  paint.solid(star(9, 0.19, 0.11, true), v(at, y - 0.25), t.cast("#E3242B"));
  const front: Vec2 = [at[0], at[1] + 0.015];
  paint.solid(star(9, 0.11, 0.06, true), v(front, y - 0.25), t.cast("#FFD93B"));
};

// Pixel: a checkerboard and everything built from blocks.

function checker(c: Ceiling): void {
  const squares = cells(c, 0.8, 0).filter(({ i, j }) => (i + j) % 2 === 0);
  draw(
    c,
    squares.map((s) => s.shape),
    c.tones.base.clone().lerp(c.tones.line, 0.55),
  );
}
const blockLamp: Fitting = (paint, at, y, t) => {
  paint.solid(box(0.6, 0.08, 0.6), v(at, y - 0.04), t.cast("#2B3252"));
  paint.solid(box(0.4, 0.08, 0.4), v(at, y - 0.12), t.lamp);
  paint.solid(box(0.2, 0.06, 0.2), v(at, y - 0.19), t.cast("#FFE25A"));
};
const cubeLamp: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.14, t.cast("#2B3252"), 0.05);
  paint.solid(box(0.34, 0.05, 0.34), v(at, y - 0.16), t.cast("#2B3252"));
  paint.solid(box(0.26, 0.2, 0.26), v(at, y - 0.28), t.cast("#E8B04B"));
};
const itemBlock: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.08, t.cast("#2B3252"), 0.05);
  paint.solid(box(0.3, 0.3, 0.3), v(at, y - 0.23), t.cast("#E8862B"));
  for (const dz of [-0.155, 0.155])
    paint.solid(box(0.1, 0.1, 0.02), v([at[0], at[1] + dz], y - 0.23), t.cast("#FFF1B8"));
};

// Storybook: dark timbers, lanterns, candle wheels and drying herbs.

/** Brighter than white, so the bloom picks it out. */
const flame = (t: Tones): THREE.Color => t.cast("#FFB050").multiplyScalar(2.2);

function timbers(c: Ceiling): void {
  const wood = c.tones.cast("#4A2E1C").lerp(c.tones.line, 0.25);
  draw(c, lines(c, across(c), 1.2, 0.2), wood);
  draw(c, lines(c, across(c) === "x" ? "z" : "x", 4, 0.3), wood, 0.009);
}
const lantern: Fitting = (paint, at, y, t) => {
  const iron = t.cast("#1A120C");
  cord(paint, at, y, 0.14, iron, 0.025);
  paint.solid(tube(0.04, 0.15, 0.08, 4), v(at, y - 0.17), iron);
  paint.solid(tube(0.09, 0.07, 0.16, 6), v(at, y - 0.29), flame(t));
  paint.solid(tube(0.11, 0.08, 0.03, 4), v(at, y - 0.39), iron);
};
const candleWheel: Fitting = (paint, at, y, t) => {
  const iron = t.cast("#1A120C");
  cord(paint, at, y, 0.3, iron);
  paint.solid(ring(0.45, 0.025), v(at, y - 0.32), t.cast("#5A3A22"));
  paint.solid(box(0.9, 0.02, 0.03), v(at, y - 0.32), iron);
  paint.solid(box(0.03, 0.02, 0.9), v(at, y - 0.32), iron);
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    const spot: Vec2 = [at[0] + 0.45 * Math.cos(a), at[1] + 0.45 * Math.sin(a)];
    paint.solid(tube(0.025, 0.025, 0.09, 6), v(spot, y - 0.25), t.cast("#E8DCC0"));
    paint.solid(tube(0, 0.022, 0.05, 6), v(spot, y - 0.18), flame(t));
  }
};
const herbs: Fitting = (paint, at, y, t) => {
  [-0.3, 0, 0.3].forEach((dx, i) => {
    const spot: Vec2 = [at[0] + dx, at[1]];
    cord(paint, spot, y, 0.1, t.cast("#8A7048"));
    paint.solid(
      tube(0.02, 0.09, 0.22, 7),
      v(spot, y - 0.21),
      t.cast(i % 2 ? "#8E6AA0" : "#6E8A4A"),
    );
  });
};

// Sketch: ruled squares, outlined lamps and a paper plane.

const PENCIL = "#3A3944";

function ruled(c: Ceiling): void {
  // Faint and thin: the style's own pass outlines both edges, which doubles every line.
  const pencil = c.tones.cast(PENCIL).lerp(c.tones.base, 0.6);
  for (const way of ["x", "z"] as const) draw(c, lines(c, way, 2.2, 0.012), pencil);
}
const scribbleLamp: Fitting = (paint, at, y, t) => {
  const pencil = t.cast(PENCIL);
  cord(paint, at, y, 0.18, pencil, 0.012);
  paint.solid(tube(0.05, 0.22, 0.14, 8), v(at, y - 0.25), t.base);
  paint.solid(ring(0.22, 0.008, 16), v(at, y - 0.32), pencil);
  paint.solid(ring(0.24, 0.006, 11), v([at[0] + 0.02, at[1]], y - 0.33), pencil);
  paint.solid(new THREE.IcosahedronGeometry(0.07, 1), v(at, y - 0.34), t.lamp);
};
const doodleSun: Fitting = (paint, at, y, t) => {
  const pencil = t.cast(PENCIL);
  paint.solid(tube(0.24, 0.24, 0.02), v(at, y - 0.015), t.lamp);
  paint.solid(ring(0.25, 0.01, 14), v(at, y - 0.03), pencil);
  paint.solid(ring(0.27, 0.007, 9), v([at[0] - 0.02, at[1] + 0.02], y - 0.035), pencil);
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const spot: Vec2 = [at[0] + 0.42 * Math.cos(a), at[1] + 0.42 * Math.sin(a)];
    paint.solid(box(0.16, 0.012, 0.018), v(spot, y - 0.02), pencil, -a);
  }
};
const plane: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.24, t.cast(PENCIL), 0.008);
  for (const turn of [-0.3, 0.3]) {
    const wing = new THREE.ConeGeometry(0.16, 0.5, 3).scale(1, 1, 0.12).rotateX(Math.PI / 2);
    paint.solid(wing, v(at, y - 0.27), t.cast("#FBF8EE"), turn);
  }
};

// Noir: slats, lamps on long cords and a broad still fan.

function slats(c: Ceiling): void {
  draw(c, lines(c, across(c), 0.45, 0.09), c.tones.line.clone().multiplyScalar(0.55));
}
const coneLamp: Fitting = (paint, at, y, t) => {
  const dark = t.cast("#202024");
  cord(paint, at, y, 0.24, dark);
  paint.solid(tube(0.04, 0.3, 0.16), v(at, y - 0.31), dark);
  paint.solid(tube(0.22, 0.22, 0.015), v(at, y - 0.4), t.lamp);
};
const globe: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.12, t.cast("#202024"), 0.03);
  paint.solid(new THREE.SphereGeometry(0.15, 14, 10), v(at, y - 0.27), t.lamp);
};
const slowFan: Fitting = (paint, at, y, t) => {
  const dark = t.cast("#2A2A30");
  cord(paint, at, y, 0.22, dark, 0.05);
  paint.solid(tube(0.13, 0.13, 0.1, 12), v(at, y - 0.26), t.metal);
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + 0.4;
    const spot: Vec2 = [at[0] + 0.36 * Math.cos(a), at[1] - 0.36 * Math.sin(a)];
    paint.solid(box(0.5, 0.015, 0.17), v(spot, y - 0.26), dark, a);
  }
};

// Papercraft: patched card, paper lanterns, bunting and cut-outs on threads.

const CARD = ["#E0604C", "#F2B441", "#5AA9A0", "#7C8FD0"] as const;

function patchwork(c: Ceiling): void {
  const shades = [1.08, 0.9, 0.74].map((k) => c.tones.base.clone().multiplyScalar(k));
  const patches = cells(c, 1.3, 0.07).map(({ shape }) => ({
    shape,
    shade: Math.floor(c.rnd() * shades.length),
  }));
  shades.forEach((shade, k) => {
    const own = patches.filter((p) => p.shade === k).map((p) => p.shape);
    draw(c, own, shade);
  });
}
const paperLantern: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.1, t.cast("#8A6A48"));
  paint.solid(tube(0.07, 0.07, 0.04, 8), v(at, y - 0.11), t.cast("#8A6A48"));
  paint.solid(new THREE.IcosahedronGeometry(0.17, 0), v(at, y - 0.27), t.lamp);
};
const paperStar: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.1, t.cast("#8A6A48"));
  paint.solid(star(5, 0.18, 0.08, true), v(at, y - 0.27), t.cast(CARD[1]));
};
const bunting: Fitting = (paint, at, y, t) => {
  paint.solid(box(1.2, 0.012, 0.012), v(at, y - 0.1), t.cast("#8A6A48"));
  for (const end of [-0.6, 0.6]) cord(paint, [at[0] + end, at[1]], y, 0.1, t.cast("#8A6A48"));
  for (let i = 0; i < 5; i += 1) {
    const flag = new THREE.ConeGeometry(0.1, 0.2, 3).scale(1, 1, 0.1).rotateX(Math.PI);
    paint.solid(
      flag,
      v([at[0] - 0.48 + i * 0.24, at[1]], y - 0.21),
      t.cast(CARD[i % 4] ?? CARD[0]),
    );
  }
};
const cloud: Fitting = (paint, at, y, t) => {
  cord(paint, at, y, 0.14, t.cast("#8A6A48"), 0.008);
  for (const [dx, dy, r] of [
    [-0.16, -0.28, 0.11],
    [0, -0.24, 0.15],
    [0.17, -0.28, 0.11],
  ] as const) {
    const puff = tube(r, r, 0.025, 14).rotateX(Math.PI / 2);
    paint.solid(puff, v([at[0] + dx, at[1] + dx * 0.05], y + dy), t.cast("#FFF8EA"));
  }
};

// Cyber: neon seams, neon frames and a floating holo.

/** Neon stays saturated: it is its own light, not cast by the night. */
const NEON = { cyan: "#22D8F0", pink: "#F03CA8" } as const;
const neon = (color: string): THREE.Color => new THREE.Color(color).multiplyScalar(1.3);

function seams(c: Ceiling): void {
  draw(c, lines(c, "x", 2.4, 0.04), neon(NEON.cyan));
  draw(c, lines(c, "z", 2.4, 0.04), neon(NEON.pink), 0.009);
}
const neonRing: Fitting = (paint, at, y, t) => {
  paint.solid(tube(0.42, 0.42, 0.04, 6), v(at, y - 0.025), t.metal);
  paint.solid(ring(0.34, 0.03, 6), v(at, y - 0.07), neon(NEON.cyan));
  paint.solid(tube(0.1, 0.1, 0.03, 6), v(at, y - 0.06), neon(NEON.pink));
};
const lightBars: Fitting = (paint, at, y, t) => {
  for (const [dz, color] of [
    [-0.14, NEON.pink],
    [0.14, NEON.cyan],
  ] as const) {
    const spot: Vec2 = [at[0], at[1] + dz];
    paint.solid(box(1.1, 0.04, 0.12), v(spot, y - 0.03), t.metal);
    paint.solid(box(1.0, 0.03, 0.06), v(spot, y - 0.065), neon(color));
  }
};
const holo: Fitting = (paint, at, y, t) => {
  paint.solid(tube(0.1, 0.14, 0.05, 6), v(at, y - 0.03), t.metal);
  [0.14, 0.22, 0.3].forEach((r, i) => {
    paint.solid(ring(r, 0.008, 6), v(at, y - 0.16 - i * 0.1), neon(i % 2 ? NEON.pink : NEON.cyan));
  });
};

/** Every style's ceiling. */
export const CEILING_STYLES: Readonly<Record<StyleId, CeilingStyle>> = {
  lifelike: { surface: office, lamps: [panel, dome, pendant], odd: [fan, vent] },
  comic: { surface: dots, lamps: [burst, bulb], odd: [pow] },
  pixel: { surface: checker, lamps: [blockLamp, cubeLamp], odd: [itemBlock] },
  storybook: {
    shade: ["#3A2A1E", 0.4],
    surface: timbers,
    lamps: [lantern, candleWheel],
    odd: [herbs],
  },
  sketch: {
    shade: ["#EFE9D8", 0.6],
    surface: ruled,
    lamps: [scribbleLamp, doodleSun],
    odd: [plane],
  },
  noir: {
    shade: ["#15151A", 0.45],
    gray: true,
    surface: slats,
    lamps: [coneLamp, globe],
    odd: [slowFan],
  },
  papercraft: { surface: patchwork, lamps: [paperLantern, paperStar], odd: [bunting, cloud] },
  cyber: { shade: ["#140A2E", 0.65], surface: seams, lamps: [neonRing, lightBars], odd: [holo] },
};
