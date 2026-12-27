// The models only Two Names on the Door has: the drafting table (its starting point), the plan
// chest, a whiteboard, a beanbag, the long table, shelves and the model table. Meters, +Z front.
import { prop } from "../glb.mjs";

const WOOD = "#B98252";
const DARK = "#6B4A33";
const WHITE = "#F7F4EC";
const INK = "#2B2F38";
const STEEL = "#9AA3AD";
const RUST = "#B4533A";
const MOSS = "#6F7F5A";
const CARD = "#D9C9A6";
const BLUE = "#4C6FA8";

const legs = (p, w, d, h, color) => {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) p.box(color, x * (w / 2 - 0.08), 0, z * (d / 2 - 0.08), 0.07, h, 0.07);
};

/** A tilted drawing board with a parallel rule, a roll of tracing paper and two name plates. */
export const draftingTable = () => {
  const p = prop();
  legs(p, 1.5, 0.8, 0.82, DARK);
  p.box(WOOD, 0, 0.9, 0, 1.6, 0.05, 0.95, 18);
  p.box(WHITE, 0, 0.945, 0, 1.25, 0.012, 0.7, 18);
  p.box(STEEL, 0, 0.985, 0.04, 1.55, 0.02, 0.05, 18);
  p.box(INK, -0.2, 0.975, -0.08, 0.55, 0.004, 0.012, 18);
  p.box(INK, 0.15, 0.962, 0.0, 0.012, 0.004, 0.3, 18);
  p.box(CARD, 0, 1.06, -0.42, 0.9, 0.1, 0.1);
  p.box(RUST, -0.55, 0.72, 0.5, 0.28, 0.09, 0.03);
  p.box(MOSS, 0.55, 0.72, 0.5, 0.28, 0.09, 0.03);
  return p;
};

export const planChest = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 1.3, 0.08, 0.8);
  p.box(WOOD, 0, 0.08, 0, 1.3, 0.82, 0.8);
  for (let i = 0; i < 5; i += 1) {
    p.box(DARK, 0, 0.16 + i * 0.15, 0.4, 1.2, 0.015, 0.012);
    p.box(STEEL, -0.3, 0.2 + i * 0.15, 0.41, 0.14, 0.035, 0.02);
    p.box(STEEL, 0.3, 0.2 + i * 0.15, 0.41, 0.14, 0.035, 0.02);
  }
  p.box(WHITE, -0.2, 0.9, 0, 0.7, 0.015, 0.5);
  p.box(CARD, 0.42, 0.9, -0.1, 0.12, 0.12, 0.55);
  return p;
};

export const whiteboard = () => {
  const p = prop();
  for (const x of [-0.85, 0.85]) p.box(STEEL, x, 0, 0, 0.05, 1.7, 0.05);
  p.box(STEEL, 0, 0.75, 0, 1.9, 1.05, 0.04);
  p.box(WHITE, 0, 0.8, 0.03, 1.8, 0.95, 0.01);
  p.box(RUST, -0.4, 1.3, 0.04, 0.6, 0.02, 0.005);
  p.box(BLUE, 0.1, 1.15, 0.04, 0.9, 0.02, 0.005);
  p.box(MOSS, 0.4, 1.45, 0.04, 0.25, 0.25, 0.005);
  p.box(INK, -0.55, 1.0, 0.04, 0.3, 0.2, 0.005);
  return p;
};

export const beanbag = () => {
  const p = prop();
  p.cylinder(MOSS, 0, 0, 0, 0.42, 0.22, 12);
  p.cylinder(MOSS, 0, 0.22, -0.04, 0.34, 0.14, 12);
  p.cylinder(MOSS, 0, 0.36, -0.14, 0.24, 0.2, 12);
  return p;
};

/** One long table with a runner, two jugs and a row of mugs. */
export const longTable = () => {
  const p = prop();
  legs(p, 4.2, 1.1, 0.7, DARK);
  p.box(WOOD, 0, 0.7, 0, 4.2, 0.07, 1.1);
  p.box(RUST, -1, 0.77, 0, 1.8, 0.008, 0.35);
  p.box(BLUE, 1, 0.77, 0, 1.8, 0.008, 0.35);
  for (let i = -3; i <= 3; i += 1)
    p.cylinder(i % 2 ? WHITE : CARD, i * 0.55, 0.78, 0.3, 0.05, 0.1, 8);
  p.cylinder(STEEL, -0.2, 0.78, -0.2, 0.1, 0.26, 10);
  return p;
};

/** Open shelves with jars, or with binders. */
const shelves = (fill) => () => {
  const p = prop();
  for (const x of [-0.72, 0.72]) p.box(DARK, x, 0, 0, 0.06, 1.7, 0.38);
  for (let level = 0; level < 4; level += 1) {
    const y = 0.12 + level * 0.46;
    p.box(WOOD, 0, y, 0, 1.44, 0.05, 0.38);
    if (level < 3) fill(p, y + 0.05, level);
  }
  return p;
};
export const jarShelf = shelves((p, y, level) => {
  for (let i = 0; i < 5; i += 1) {
    const x = -0.52 + i * 0.26;
    p.cylinder(["#C79A3B", "#B4533A", "#6F7F5A"][(i + level) % 3], x, y, 0, 0.09, 0.2, 8);
    p.cylinder(STEEL, x, y + 0.2, 0, 0.095, 0.03, 8);
    p.box(WHITE, x, y + 0.06, 0.092, 0.1, 0.07, 0.005);
  }
});
export const binderShelf = shelves((p, y, level) => {
  for (let i = 0; i < 9; i += 1) {
    const x = -0.56 + i * 0.14;
    p.box([INK, BLUE, RUST][level % 3], x, y, 0, 0.11, 0.34, 0.28);
    p.box(WHITE, x, y + 0.2, 0.142, 0.07, 0.08, 0.004);
  }
});

export const modelTable = () => {
  const p = prop();
  legs(p, 1.6, 1.0, 0.82, DARK);
  p.box(WOOD, 0, 0.82, 0, 1.6, 0.06, 1.0);
  p.box(CARD, 0, 0.88, 0, 1.2, 0.03, 0.75);
  p.box(WHITE, -0.3, 0.91, -0.1, 0.3, 0.18, 0.25);
  p.box(WHITE, 0.15, 0.91, 0.05, 0.25, 0.3, 0.2);
  p.box(RUST, 0.15, 1.21, 0.05, 0.3, 0.05, 0.25, 12);
  p.cylinder(MOSS, 0.45, 0.91, -0.2, 0.06, 0.12, 8);
  p.cylinder(MOSS, -0.48, 0.91, 0.2, 0.05, 0.1, 8);
  return p;
};
