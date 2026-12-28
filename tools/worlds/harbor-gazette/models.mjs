// The models only The Harbor Gazette has: the copy desk (its starting point), the presses, the
// newsstand and the archive furniture. Meters, +Z front.
import { prop } from "../glb.mjs";

const OAK = "#6b4a30";
const DARK = "#2e2a28";
const IRON = "#45464c";
const STEEL = "#8c8f96";
const PAPER = "#e8e2d2";
const INK = "#141416";
const BRASS = "#c9a23a";
const RED = "#9c2f2a";
const LAMP = "#f2d68a";
const GREEN = "#3e5a4a";

const legs = (p, w, d, h, color = DARK) => {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) p.box(color, x * (w / 2 - 0.07), 0, z * (d / 2 - 0.07), 0.07, h, 0.07);
};

/** A desk with a typewriter, a candlestick telephone, a copy spike and a lamp. */
export const copyDesk = () => {
  const p = prop();
  legs(p, 1.5, 0.8, 0.72);
  p.box(OAK, 0, 0.72, 0, 1.5, 0.06, 0.8);
  p.box(GREEN, 0, 0.78, 0.05, 0.9, 0.008, 0.55);
  p.box(IRON, 0, 0.78, 0.05, 0.42, 0.1, 0.3);
  p.box(INK, 0, 0.88, 0.1, 0.34, 0.03, 0.18);
  p.box(PAPER, 0, 0.9, -0.08, 0.24, 0.22, 0.01, -10);
  p.cylinder(INK, -0.55, 0.78, 0.0, 0.07, 0.04, 10);
  p.cylinder(INK, -0.55, 0.82, 0.0, 0.015, 0.26, 8);
  p.cylinder(BRASS, -0.55, 1.08, 0.04, 0.04, 0.05, 8);
  p.cylinder(IRON, 0.45, 0.78, 0.2, 0.008, 0.25, 6);
  for (let i = 0; i < 4; i += 1) p.box(PAPER, 0.45, 0.8 + i * 0.04, 0.2, 0.17, 0.008, 0.2);
  p.cylinder(BRASS, 0.58, 0.78, -0.25, 0.06, 0.03, 10);
  p.cylinder(BRASS, 0.58, 0.8, -0.25, 0.012, 0.42, 6);
  p.box(GREEN, 0.48, 1.2, -0.2, 0.3, 0.09, 0.16);
  p.box(LAMP, 0.48, 1.18, -0.2, 0.22, 0.02, 0.11);
  return p;
};

/** A rotary press: two drums in an iron frame with a paper web. */
export const press = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 3.0, 0.2, 1.4);
  for (const x of [-1.4, 1.4]) p.box(IRON, x, 0.2, 0, 0.16, 1.7, 1.2);
  for (const x of [-0.7, 0.55]) {
    p.box(STEEL, x, 0.55, 0, 0.9, 0.7, 1.0);
    p.box(STEEL, x, 0.62, 0, 0.7, 0.56, 1.1);
  }
  p.box(PAPER, 0, 1.3, 0, 2.6, 0.03, 0.8, 6);
  p.box(IRON, 0, 1.9, 0, 3.0, 0.14, 0.3);
  p.cylinder(BRASS, 1.4, 1.2, 0.68, 0.18, 0.04, 12);
  p.box(RED, -1.4, 1.0, 0.64, 0.1, 0.1, 0.05);
  return p;
};

/** Lil's stall: a counter with papers under a striped awning. */
export const stall = () => {
  const p = prop();
  p.box(OAK, 0, 0, 0, 1.6, 0.9, 0.55);
  for (let i = 0; i < 4; i += 1)
    p.box(PAPER, -0.57 + i * 0.38, 0.9, 0.02, 0.3, 0.06 + (i % 2) * 0.05, 0.4);
  for (const x of [-0.78, 0.78]) p.box(DARK, x, 0, -0.25, 0.05, 2.05, 0.05);
  for (let i = 0; i < 6; i += 1)
    p.box(i % 2 ? PAPER : RED, -0.675 + i * 0.27, 2.0, 0.0, 0.27, 0.05, 0.75, 8);
  return p;
};

/** Rolls of newsprint and tied bundles. */
export const bales = () => {
  const p = prop();
  for (const x of [-0.45, 0.0]) p.cylinder(PAPER, x, 0, -0.05, 0.22, 0.75, 12);
  for (let i = 0; i < 3; i += 1) {
    p.box(PAPER, 0.5, i * 0.17, 0, 0.45, 0.15, 0.4);
    p.box(RED, 0.5, i * 0.17, 0, 0.04, 0.155, 0.41);
  }
  return p;
};

/** A rack of small drawers or pigeonholes. */
const drawers = (color, front, rows, cols) => () => {
  const p = prop();
  p.box(color, 0, 0, 0, 1.3, 1.45, 0.4);
  for (let r = 0; r < rows; r += 1)
    for (let c = 0; c < cols; c += 1) {
      const x = -0.65 + (1.3 / cols) * (c + 0.5);
      const y = 0.08 + (1.3 / rows) * r;
      p.box(front, x, y, 0.21, 1.3 / cols - 0.05, 1.3 / rows - 0.05, 0.02);
      p.box(BRASS, x, y + 0.08, 0.23, 0.07, 0.02, 0.015);
    }
  return p;
};
export const cardCabinet = drawers(OAK, "#7d5a3c", 6, 5);
export const mapRack = drawers(DARK, STEEL, 7, 1);
export const pigeonholes = drawers(OAK, INK, 4, 4);
export const typeCase = drawers(OAK, DARK, 8, 6);

/** Shelves of bound volumes and boxes. */
export const stacks = () => {
  const p = prop();
  for (const x of [-0.72, 0.72]) p.box(DARK, x, 0, 0, 0.06, 1.8, 0.42);
  for (let s = 0; s < 4; s += 1) {
    p.box(OAK, 0, 0.1 + s * 0.45, 0, 1.44, 0.04, 0.42);
    for (let i = 0; i < 9; i += 1)
      p.box(
        [RED, GREEN, PAPER, IRON][(i + s) % 4],
        -0.6 + i * 0.15,
        0.14 + s * 0.45,
        0,
        0.11,
        0.26 + ((i * 7 + s) % 3) * 0.04,
        0.34,
      );
  }
  return p;
};

export const safe = () => {
  const p = prop();
  p.box(GREEN, 0, 0, 0, 0.8, 1.1, 0.65);
  p.box(DARK, 0, 0.1, 0.33, 0.66, 0.9, 0.02);
  p.cylinder(BRASS, -0.1, 0.62, 0.34, 0.07, 0.03, 12);
  p.box(BRASS, 0.18, 0.55, 0.36, 0.04, 0.2, 0.03);
  return p;
};

/** A lit table for laying out pages. */
export const lightTable = () => {
  const p = prop();
  legs(p, 1.6, 0.9, 0.85, IRON);
  p.box(IRON, 0, 0.85, 0, 1.6, 0.12, 0.9);
  p.box(LAMP, 0, 0.97, 0, 1.45, 0.01, 0.76);
  for (const [x, z] of [
    [-0.4, 0.1],
    [0.25, -0.12],
  ])
    p.box(PAPER, x, 0.98, z, 0.42, 0.006, 0.3);
  return p;
};

/** A darkroom bench with trays under a red lamp. */
export const darkBench = () => {
  const p = prop();
  legs(p, 1.8, 0.7, 0.8, DARK);
  p.box(DARK, 0, 0.8, 0, 1.8, 0.07, 0.7);
  for (const x of [-0.55, 0, 0.55]) {
    p.box(IRON, x, 0.87, 0.05, 0.42, 0.07, 0.4);
    p.box("#4a5a6a", x, 0.93, 0.05, 0.36, 0.015, 0.34);
  }
  p.box(IRON, 0, 0.87, -0.32, 0.05, 0.75, 0.05);
  p.box(RED, 0, 1.6, -0.2, 0.3, 0.12, 0.2);
  return p;
};

/** A desk with a typewriter on it, the newsroom's own. */
export const typingDesk = () => {
  const p = prop();
  legs(p, 1.4, 0.7, 0.72);
  p.box(OAK, 0, 0.72, 0, 1.4, 0.05, 0.7);
  p.box(RED, 0, 0.77, 0.05, 0.4, 0.1, 0.28);
  p.box(INK, 0, 0.87, 0.09, 0.32, 0.03, 0.16);
  p.box(PAPER, 0, 0.88, -0.07, 0.22, 0.2, 0.01, -10);
  p.box(PAPER, 0.45, 0.77, 0, 0.24, 0.05, 0.32);
  return p;
};

export const coffeeCart = () => {
  const p = prop();
  legs(p, 0.9, 0.55, 0.72, STEEL);
  p.box(STEEL, 0, 0.72, 0, 0.9, 0.04, 0.55);
  p.box(STEEL, 0, 0.25, 0, 0.85, 0.03, 0.5);
  p.cylinder(IRON, -0.2, 0.76, 0, 0.14, 0.38, 10);
  for (let i = 0; i < 3; i += 1) p.cylinder(PAPER, 0.08 + i * 0.13, 0.76, 0.08, 0.045, 0.09, 8);
  return p;
};

/** A short flight of steps with a rail. */
export const flight = () => {
  const p = prop();
  for (let i = 0; i < 7; i += 1) p.box(OAK, -1.05 + i * 0.35, 0, 0, 0.35, 0.18 * (i + 1), 0.9);
  for (let i = 0; i < 4; i += 1)
    p.box(BRASS, -0.9 + i * 0.6, 0.18 * (i + 1), 0.45, 0.04, 0.9, 0.04);
  return p;
};
