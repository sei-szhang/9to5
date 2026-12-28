// The models only The Millwheel Bakery has: the order board (its starting point), the spiral
// stair, the ovens, Big Berta, the millstones and the rest of the mill. Meters, +Z front.
import { prop } from "../glb.mjs";

const OAK = "#A9743F";
const DARK = "#6B4A33";
const BRICK = "#B4533A";
const FLOUR = "#F3EBDA";
const SACK = "#C9A97A";
const SLATE = "#3A4550";
const BRASS = "#D4A73C";
const IRON = "#4A4A50";
const STONE = "#A8A49A";
const BERRY = "#7A3D63";
const LEAF = "#5E8C4A";
const CRUST = "#C9843B";
const ORANGE = "#E08A2E";
const WHITE = "#FBF8F0";
const BLUE = "#4C7FB0";

const legs = (p, w, d, h, color = DARK) => {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) p.box(color, x * (w / 2 - 0.08), 0, z * (d / 2 - 0.08), 0.08, h, 0.08);
};

/** A floury slate on an oak easel, with a brass order bell and slips on a spike. */
export const orderBoard = () => {
  const p = prop();
  for (const x of [-0.55, 0.55]) p.box(OAK, x, 0, 0, 0.08, 1.55, 0.08);
  p.box(OAK, 0, 0, -0.3, 0.08, 1.4, 0.08);
  p.box(OAK, 0, 0.82, 0, 1.3, 0.85, 0.07);
  p.box(SLATE, 0, 0.9, 0.04, 1.14, 0.68, 0.02);
  for (let i = 0; i < 4; i += 1)
    p.box(FLOUR, -0.12, 1.02 + i * 0.13, 0.055, 0.65 - (i % 2) * 0.2, 0.025, 0.004);
  p.box(OAK, 0, 0.76, 0.14, 1.3, 0.05, 0.28);
  p.cylinder(BRASS, -0.4, 0.81, 0.16, 0.11, 0.08, 10);
  p.cylinder(BRASS, -0.4, 0.89, 0.16, 0.03, 0.05, 8);
  p.cylinder(IRON, 0.4, 0.81, 0.16, 0.012, 0.3, 6);
  for (let i = 0; i < 4; i += 1)
    p.box(i % 2 ? WHITE : FLOUR, 0.4, 0.84 + i * 0.045, 0.16, 0.18, 0.012, 0.18);
  return p;
};

/** Wooden treads winding up round a pole. */
export const spiralStair = () => {
  const p = prop();
  p.cylinder(DARK, 0, 0, 0, 0.09, 2.9, 10);
  for (let i = 0; i < 14; i += 1) {
    const a = (i * Math.PI) / 7;
    const y = 0.16 + i * 0.155;
    for (let k = 1; k <= 3; k += 1)
      p.box(OAK, Math.cos(a) * 0.2 * k, y, Math.sin(a) * 0.2 * k, 0.26, 0.05, 0.26);
    p.box(BRASS, Math.cos(a) * 0.68, y, Math.sin(a) * 0.68, 0.03, 0.8, 0.03);
  }
  return p;
};

/** A domed brick oven with an iron door and a chimney. */
export const oven = () => {
  const p = prop();
  p.box(STONE, 0, 0, 0, 2.0, 0.55, 1.4);
  p.box(BRICK, 0, 0.55, 0, 1.9, 0.6, 1.3);
  p.box(BRICK, 0, 1.15, 0, 1.55, 0.3, 1.1);
  p.box(BRICK, 0, 1.45, 0, 1.0, 0.22, 0.8);
  p.box(IRON, 0, 0.66, 0.66, 0.8, 0.5, 0.04);
  p.box(ORANGE, 0, 0.72, 0.69, 0.55, 0.12, 0.01);
  p.box(BRASS, 0, 1.0, 0.7, 0.22, 0.05, 0.03);
  p.cylinder(BRICK, 0.55, 1.67, -0.2, 0.2, 1.1, 10);
  return p;
};

/** Big Berta: a very long oven peel on a stand. */
export const peel = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 0.6, 0.08, 0.4);
  p.box(OAK, 0, 0.08, -0.05, 0.08, 1.55, 0.06);
  p.box(OAK, 0, 1.55, -0.05, 0.56, 0.6, 0.05);
  p.cylinder(CRUST, 0, 1.72, 0.02, 0.14, 0.09, 10);
  p.box(BRASS, 0, 0.8, -0.05, 0.14, 0.05, 0.09);
  return p;
};

export const chalkboard = () => {
  const p = prop();
  for (const x of [-0.55, 0.55]) p.box(OAK, x, 0, 0, 0.07, 1.6, 0.07);
  p.box(OAK, 0, 0.65, 0, 1.2, 0.95, 0.05);
  p.box(SLATE, 0, 0.72, 0.03, 1.05, 0.8, 0.02);
  for (let i = 0; i < 5; i += 1) p.box(FLOUR, -0.2, 0.85 + i * 0.12, 0.045, 0.5, 0.022, 0.004);
  for (let i = 0; i < 5; i += 1) p.box(BRASS, 0.3, 0.85 + i * 0.12, 0.045, 0.06, 0.04, 0.004);
  return p;
};

/** A writing table with a spike full of order slips. */
export const orderSpike = () => {
  const p = prop();
  legs(p, 1.1, 0.7, 0.75);
  p.box(OAK, 0, 0.75, 0, 1.1, 0.06, 0.7);
  p.cylinder(IRON, -0.15, 0.81, 0, 0.015, 0.45, 6);
  for (let i = 0; i < 7; i += 1)
    p.box(i % 2 ? WHITE : FLOUR, -0.15, 0.86 + i * 0.045, 0, 0.26, 0.01, 0.2);
  p.cylinder(BLUE, 0.3, 0.81, -0.1, 0.06, 0.12, 8);
  return p;
};

export const scales = () => {
  const p = prop();
  legs(p, 1.3, 0.7, 0.75);
  p.box(OAK, 0, 0.75, 0, 1.3, 0.07, 0.7);
  p.cylinder(BRASS, 0, 0.82, 0, 0.05, 0.55, 8);
  p.box(BRASS, 0, 1.34, 0, 0.95, 0.05, 0.06);
  for (const x of [-0.45, 0.45]) {
    p.box(IRON, x, 1.08, 0, 0.012, 0.28, 0.012);
    p.cylinder(BRASS, x, 1.05, 0, 0.19, 0.04, 12);
  }
  p.cylinder(IRON, 0.45, 1.09, 0, 0.07, 0.1, 8);
  p.cylinder(IRON, 0.5, 0.82, 0.2, 0.06, 0.09, 8);
  return p;
};

export const millstone = () => {
  const p = prop();
  p.cylinder(DARK, 0, 0, 0, 0.8, 0.25, 16);
  p.cylinder(STONE, 0, 0.25, 0, 0.72, 0.22, 16);
  p.cylinder(STONE, 0, 0.49, 0, 0.66, 0.22, 16);
  p.cylinder(DARK, 0, 0.71, 0, 0.09, 1.2, 8);
  p.box(OAK, 0, 1.6, 0, 1.0, 0.08, 0.08);
  return p;
};

export const sacks = () => {
  const p = prop();
  const sack = (x, y, z) => {
    p.cylinder(SACK, x, y, z, 0.24, 0.42, 8);
    p.cylinder(SACK, x, y + 0.42, z, 0.1, 0.12, 8);
    p.box(BERRY, x, y + 0.16, z + 0.235, 0.16, 0.1, 0.01);
  };
  sack(-0.45, 0, 0);
  sack(0.05, 0, 0.05);
  sack(0.52, 0, -0.05);
  sack(-0.2, 0.46, -0.05);
  return p;
};

/** A handcart with two big wheels, stacked with boxes. */
export const cart = () => {
  const p = prop();
  p.box(OAK, 0, 0.45, 0, 1.3, 0.1, 0.75);
  for (const z of [-0.42, 0.42]) {
    p.box(IRON, -0.2, 0.08, z, 0.64, 0.64, 0.06);
    p.box(IRON, -0.2, 0.08, z, 0.64, 0.64, 0.06, 45);
    p.box(BRASS, -0.2, 0.34, z + Math.sign(z) * 0.04, 0.12, 0.12, 0.03);
  }
  p.box(DARK, 0.6, 0, 0, 0.08, 0.45, 0.6);
  p.box(DARK, 0.85, 0.55, 0, 0.55, 0.05, 0.05);
  p.box(FLOUR, -0.3, 0.55, 0, 0.45, 0.35, 0.45);
  p.box(BERRY, -0.3, 0.72, 0, 0.47, 0.06, 0.47);
  p.box(SACK, 0.25, 0.55, 0, 0.35, 0.22, 0.4);
  return p;
};

/** A goose with opinions. */
export const goose = () => {
  const p = prop();
  for (const x of [-0.08, 0.08]) p.box(ORANGE, x, 0, 0.04, 0.05, 0.22, 0.05);
  p.box(WHITE, 0, 0.2, -0.03, 0.34, 0.28, 0.5);
  p.box(WHITE, 0, 0.36, -0.3, 0.22, 0.12, 0.14);
  p.box(WHITE, 0, 0.42, 0.18, 0.11, 0.36, 0.11);
  p.box(WHITE, 0, 0.72, 0.22, 0.16, 0.15, 0.2);
  p.box(ORANGE, 0, 0.73, 0.37, 0.08, 0.05, 0.14);
  for (const x of [-0.085, 0.085]) p.box(IRON, x, 0.8, 0.26, 0.012, 0.03, 0.03);
  return p;
};

/** Open shelves, filled with whatever `fill` puts on each board. */
const shelves = (fill) => () => {
  const p = prop();
  for (const x of [-0.72, 0.72]) p.box(DARK, x, 0, 0, 0.06, 1.7, 0.4);
  for (let level = 0; level < 4; level += 1) {
    const y = 0.12 + level * 0.46;
    p.box(OAK, 0, y, 0, 1.44, 0.05, 0.4);
    if (level < 3) fill(p, y + 0.05, level);
  }
  return p;
};
export const crockShelf = shelves((p, y, level) => {
  for (let i = 0; i < 4; i += 1) {
    const x = -0.48 + i * 0.32;
    p.cylinder([FLOUR, BLUE, CRUST][(i + level) % 3], x, y, 0, 0.11, 0.24, 8);
    p.cylinder(DARK, x, y + 0.24, 0, 0.12, 0.035, 8);
  }
});
export const goodsShelf = shelves((p, y, level) => {
  for (let i = 0; i < 5; i += 1) {
    const x = -0.52 + i * 0.26;
    if (level === 0) p.box(SACK, x, y, 0, 0.2, 0.26, 0.24);
    else if (level === 1) p.cylinder(FLOUR, x, y, 0, 0.09, 0.1, 8);
    else p.box([BERRY, LEAF, BLUE][i % 3], x, y, 0, 0.18, 0.2, 0.2);
  }
});
export const proofRack = shelves((p, y) => {
  for (let i = 0; i < 4; i += 1) p.cylinder(FLOUR, -0.45 + i * 0.3, y, 0, 0.12, 0.1, 10);
});

export const mixingTable = () => {
  const p = prop();
  legs(p, 2.2, 1.0, 0.8);
  p.box(OAK, 0, 0.8, 0, 2.2, 0.08, 1.0);
  p.cylinder(BLUE, -0.65, 0.88, 0, 0.22, 0.18, 12);
  p.cylinder(FLOUR, -0.65, 1.04, 0, 0.19, 0.04, 12);
  p.cylinder(CRUST, -0.05, 0.88, -0.15, 0.18, 0.15, 12);
  p.box(BERRY, 0.55, 0.88, 0.05, 0.5, 0.06, 0.36);
  p.box(FLOUR, 0.55, 0.94, 0.05, 0.46, 0.015, 0.33);
  p.cylinder(OAK, 0.2, 0.88, 0.3, 0.04, 0.05, 8);
  return p;
};

/** A turntable with a cake of three tiers. */
export const cakeStand = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 0.5, 0.06, 0.5);
  p.cylinder(OAK, 0, 0.06, 0, 0.08, 0.7, 8);
  p.cylinder(BRASS, 0, 0.76, 0, 0.48, 0.05, 16);
  p.cylinder(FLOUR, 0, 0.81, 0, 0.38, 0.22, 16);
  p.cylinder(WHITE, 0, 1.03, 0, 0.28, 0.2, 16);
  p.cylinder(FLOUR, 0, 1.23, 0, 0.18, 0.18, 16);
  p.cylinder(BERRY, 0, 1.41, 0, 0.06, 0.08, 8);
  return p;
};

export const shopCounter = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 2.2, 0.1, 0.7);
  p.box(OAK, 0, 0.1, 0, 2.2, 0.85, 0.7);
  p.box(FLOUR, 0, 0.95, 0, 2.3, 0.05, 0.8);
  for (let i = 0; i < 3; i += 1) p.box(CRUST, -0.75 + i * 0.34, 1.0, 0, 0.26, 0.14, 0.18);
  p.cylinder(BERRY, 0.45, 1.0, 0.05, 0.16, 0.12, 12);
  p.cylinder(BRASS, 0.85, 1.0, 0, 0.1, 0.18, 8);
  return p;
};
