// The models only The Little Museum has: the catalogue desk (its starting point), the skeleton,
// the whale jaw, crates, clocks and the objects with games. Meters, +Z front.
import { prop } from "../glb.mjs";

const WOOD = "#A9713F";
const DARK = "#5C3D28";
const BRASS = "#C9A24B";
const PAPER = "#F3E9D2";
const BONE = "#E9DFC4";
const GREEN = "#2F6B55";
const INK = "#2B2F38";
const PINE = "#D2B075";
const RED = "#A8453B";
const TEAL = "#3F8E8A";
const STEEL = "#8D939B";

const legs = (p, w, d, h, color) => {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) p.box(color, x * (w / 2 - 0.07), 0, z * (d / 2 - 0.07), 0.08, h, 0.08);
};

/** Rows of small drawers with a brass label each on a front face. */
const drawers = (p, cols, rows, w, h, y, z) => {
  for (let i = 0; i < cols; i += 1)
    for (let j = 0; j < rows; j += 1) {
      const x = -w / 2 + (w / cols) * (i + 0.5);
      const dy = y + (h / rows) * j;
      p.box(PINE, x, dy, z, w / cols - 0.03, h / rows - 0.03, 0.02);
      p.box(BRASS, x, dy + h / rows / 2, z + 0.015, 0.08, 0.035, 0.008);
      p.box(PAPER, x, dy + h / rows / 2 + 0.005, z + 0.022, 0.06, 0.022, 0.003);
    }
};

/** A card catalogue cabinet with brass-labelled drawers and a green reading lamp. */
export const catalogueDesk = () => {
  const p = prop();
  legs(p, 1.4, 0.7, 0.55, DARK);
  p.box(WOOD, 0, 0.55, 0, 1.4, 0.55, 0.7);
  drawers(p, 5, 3, 1.3, 0.5, 0.57, 0.355);
  p.box(DARK, 0, 1.1, 0, 1.5, 0.05, 0.78);
  p.box(PAPER, 0.15, 1.155, 0.12, 0.42, 0.008, 0.3);
  p.cylinder(BRASS, -0.45, 1.15, -0.1, 0.1, 0.03, 10);
  p.box(BRASS, -0.45, 1.18, -0.1, 0.035, 0.34, 0.035);
  p.box(BRASS, -0.45, 1.5, -0.02, 0.035, 0.035, 0.2);
  p.box(GREEN, -0.45, 1.46, 0.08, 0.34, 0.12, 0.18);
  p.box(PAPER, -0.45, 1.445, 0.08, 0.3, 0.015, 0.14);
  p.box(RED, 0.52, 1.15, -0.15, 0.16, 0.2, 0.1);
  return p;
};

/** A long-necked skeleton on a low dais, seen from any side. */
export const skeleton = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 3.6, 0.18, 1.5);
  for (const [x, z] of [
    [-0.7, 0.3],
    [-0.7, -0.3],
    [0.6, 0.3],
    [0.6, -0.3],
  ]) {
    p.box(BONE, x, 0.18, z, 0.14, 0.75, 0.14);
    p.box(BONE, x, 0.18, z + 0.02, 0.26, 0.08, 0.24);
  }
  p.box(BONE, -0.05, 1.05, 0, 1.6, 0.14, 0.14);
  for (let i = 0; i < 6; i += 1) {
    const x = -0.65 + i * 0.25;
    for (const z of [-0.25, 0.25]) p.box(BONE, x, 0.65, z, 0.05, 0.45, 0.05, z < 0 ? -18 : 18);
    p.box(BONE, x, 1.08, 0, 0.05, 0.05, 0.5);
  }
  for (let i = 0; i < 5; i += 1) p.box(BONE, 0.82 + i * 0.16, 1.1 + i * 0.22, 0, 0.14, 0.26, 0.14);
  p.box(BONE, 1.68, 2.05, 0, 0.45, 0.24, 0.24);
  p.box(INK, 1.74, 2.17, 0.125, 0.07, 0.07, 0.01);
  p.box(INK, 1.74, 2.17, -0.125, 0.07, 0.07, 0.01);
  for (let i = 0; i < 7; i += 1)
    p.box(BONE, -0.95 - i * 0.16, 1.02 - i * 0.1, 0, 0.14, 0.11 - i * 0.008, 0.11 - i * 0.008);
  p.box(PAPER, 0, 0.18, 0.7, 0.5, 0.14, 0.04);
  return p;
};

/** Two great curved bones on a stand. */
export const whaleJaw = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 2.8, 0.25, 0.8);
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8;
      p.box(BONE, side * (0.15 + 1.1 * Math.sin(t * 1.5)), 0.25 + i * 0.2, 0, 0.2, 0.24, 0.2);
    }
  p.box(TEAL, 0, 0.25, 0.3, 0.5, 0.12, 0.03);
  return p;
};

export const gurnardCase = () => {
  const p = prop();
  legs(p, 1.1, 0.5, 0.75, DARK);
  p.box(WOOD, 0, 0.75, 0, 1.1, 0.08, 0.5);
  p.box(TEAL, 0, 0.83, -0.2, 1.0, 0.42, 0.03);
  p.box(RED, 0, 0.95, 0, 0.45, 0.18, 0.1);
  p.box(RED, -0.3, 0.97, 0, 0.14, 0.14, 0.04);
  p.box(INK, 0.16, 1.06, 0.056, 0.04, 0.04, 0.008);
  for (const x of [-0.1, 0.1]) p.box(PINE, x, 0.87, 0.04, 0.03, 0.09, 0.03);
  for (const x of [-0.53, 0.53])
    for (const z of [-0.23, 0.23]) p.box(BRASS, x, 0.83, z, 0.02, 0.46, 0.02);
  p.box(BRASS, 0, 1.29, 0, 1.1, 0.02, 0.5);
  return p;
};

/** A packing crate, stencilled, with straw at the top. */
export const crate = () => {
  const p = prop();
  p.box(PINE, 0, 0, 0, 1.0, 0.7, 0.8);
  for (const y of [0.04, 0.6]) p.box(WOOD, 0, y, 0.405, 1.02, 0.07, 0.02);
  for (const x of [-0.47, 0.47]) p.box(WOOD, x, 0, 0.405, 0.07, 0.7, 0.02);
  p.box(RED, 0, 0.3, 0.41, 0.3, 0.14, 0.008);
  p.box(BRASS, -0.15, 0.7, 0.05, 0.4, 0.06, 0.4);
  p.box(PAPER, 0.25, 0.7, -0.1, 0.22, 0.02, 0.28);
  return p;
};

/** A tall case clock. */
export const tallClock = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 0.55, 0.3, 0.38);
  p.box(WOOD, 0, 0.3, 0, 0.4, 1.3, 0.3);
  p.box(INK, 0, 0.55, 0.155, 0.22, 0.75, 0.008);
  p.cylinder(BRASS, 0, 0.62, 0.13, 0.09, 0.04, 12);
  p.box(DARK, 0, 1.6, 0, 0.55, 0.55, 0.38);
  p.box(PAPER, 0, 1.68, 0.195, 0.38, 0.38, 0.008);
  p.box(INK, 0, 1.87, 0.202, 0.02, 0.14, 0.004);
  p.box(INK, 0.06, 1.86, 0.202, 0.12, 0.02, 0.004);
  p.box(BRASS, 0, 2.15, 0, 0.45, 0.08, 0.34);
  return p;
};

/** A cabinet of small drawers. */
export const drawerCabinet = () => {
  const p = prop();
  p.box(WOOD, 0, 0, 0, 1.2, 1.4, 0.45);
  drawers(p, 5, 8, 1.1, 1.3, 0.06, 0.23);
  p.box(DARK, 0, 1.4, 0, 1.28, 0.06, 0.5);
  return p;
};

/** A hand press with a lever, and ink. */
export const labelPress = () => {
  const p = prop();
  legs(p, 1.0, 0.6, 0.75, DARK);
  p.box(WOOD, 0, 0.75, 0, 1.0, 0.07, 0.6);
  p.box(INK, -0.1, 0.82, 0, 0.45, 0.1, 0.34);
  p.box(INK, -0.28, 0.92, 0, 0.08, 0.3, 0.3);
  p.box(INK, -0.08, 1.22, 0, 0.5, 0.09, 0.28);
  p.box(BRASS, 0.22, 1.28, 0, 0.45, 0.04, 0.04);
  p.box(PAPER, 0.05, 0.92, 0, 0.22, 0.008, 0.2);
  p.cylinder(RED, 0.36, 0.82, 0.12, 0.08, 0.1, 8);
  return p;
};

/** A frame on an easel with jigsaw blocks: how the wall will hang. */
export const cratePuzzle = () => {
  const p = prop();
  legs(p, 1.3, 0.7, 0.7, DARK);
  p.box(PINE, 0, 0.7, 0, 1.3, 0.08, 0.7);
  const colors = [RED, TEAL, BRASS, GREEN, PAPER, WOOD];
  for (let i = 0; i < 6; i += 1)
    p.box(
      colors[i],
      -0.42 + (i % 3) * 0.42,
      0.78,
      -0.16 + Math.floor(i / 3) * 0.32,
      0.36,
      0.07 + (i % 2) * 0.05,
      0.26,
    );
  return p;
};

/** A board of sockets, lamps and trailing cables. */
export const lightingBoard = () => {
  const p = prop();
  for (const x of [-0.55, 0.55]) p.box(STEEL, x, 0, 0, 0.06, 0.6, 0.3);
  p.box(INK, 0, 0.55, 0, 1.3, 0.9, 0.14);
  const colors = [RED, BRASS, TEAL, GREEN];
  for (let i = 0; i < 4; i += 1) {
    const x = -0.45 + i * 0.3;
    p.cylinder(colors[i], x, 1.45, 0, 0.07, 0.12, 8);
    for (const y of [0.7, 1.15]) p.box(PAPER, x, y, 0.075, 0.09, 0.09, 0.01);
    p.box(colors[(i + 1) % 4], x, 0.79, 0.085, 0.025, 0.36, 0.015);
  }
  return p;
};

/** An old vase on its plinth. */
export const vasePlinth = () => {
  const p = prop();
  p.box(PAPER, 0, 0, 0, 0.6, 0.95, 0.6);
  p.box(BRASS, 0, 0.6, 0.305, 0.28, 0.1, 0.008);
  p.cylinder(TEAL, 0, 0.95, 0, 0.1, 0.06, 12);
  p.cylinder(TEAL, 0, 1.01, 0, 0.2, 0.22, 12);
  p.cylinder(PAPER, 0, 1.23, 0, 0.19, 0.05, 12);
  p.cylinder(TEAL, 0, 1.28, 0, 0.09, 0.14, 12);
  p.cylinder(BRASS, 0, 1.42, 0, 0.13, 0.04, 12);
  return p;
};

/** A cafe counter with a cake under a dome and cups. */
export const cafeCounter = () => {
  const p = prop();
  p.box(GREEN, 0, 0, 0, 1.8, 0.95, 0.6);
  p.box(PAPER, 0, 0.95, 0, 1.9, 0.06, 0.7);
  p.cylinder(WOOD, -0.4, 1.01, 0, 0.2, 0.1, 12);
  p.cylinder(RED, -0.4, 1.11, 0, 0.17, 0.05, 12);
  for (let i = 0; i < 4; i += 1) p.cylinder(PAPER, 0.15 + i * 0.17, 1.01, 0.1, 0.05, 0.09, 8);
  p.box(STEEL, 0.65, 1.01, -0.15, 0.3, 0.34, 0.24);
  return p;
};

/** A plant of rolled paper leaves. */
export const paperTree = () => {
  const p = prop();
  p.cylinder(RED, 0, 0, 0, 0.2, 0.3, 10);
  p.box(DARK, 0, 0.3, 0, 0.06, 0.8, 0.06);
  for (const [y, r] of [
    [0.75, 0.34],
    [1.02, 0.26],
    [1.27, 0.17],
  ])
    p.cylinder(GREEN, 0, y, 0, r, 0.16, 7);
  return p;
};
