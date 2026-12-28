// The models only Bitmap Basement has: the terminal (its starting point), office things of 1987
// and the machines of the tunnels. Meters, +Z front.
import { prop } from "../glb.mjs";

const BEIGE = "#D8CBA8";
const DARKBEIGE = "#A8986F";
const WOOD = "#8A5A36";
const DARK = "#2B2F38";
const GREEN = "#4FE08A";
const WHITE = "#F2EEDF";
const STEEL = "#8F99A6";
const RED = "#D9534F";
const BLUE = "#3E6FD8";
const YELLOW = "#F0C445";
const PURPLE = "#7A4FB0";

const legs = (p, w, d, h, color) => {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) p.box(color, x * (w / 2 - 0.08), 0, z * (d / 2 - 0.08), 0.07, h, 0.07);
};

/** A chunky beige computer with a green screen, floppy disks and a sticker on its side. */
export const terminal = () => {
  const p = prop();
  legs(p, 1.4, 0.8, 0.7, DARK);
  p.box(WOOD, 0, 0.7, 0, 1.4, 0.06, 0.8);
  p.box(DARKBEIGE, -0.15, 0.76, -0.1, 0.62, 0.12, 0.5);
  p.box(BEIGE, -0.15, 0.88, -0.12, 0.58, 0.48, 0.46);
  p.box(DARK, -0.15, 0.93, 0.12, 0.44, 0.36, 0.012);
  for (let i = 0; i < 5; i += 1)
    p.box(
      GREEN,
      -0.22 + (i % 2) * 0.04,
      0.99 + i * 0.055,
      0.128,
      0.22 - (i % 3) * 0.04,
      0.018,
      0.004,
    );
  p.box(BEIGE, -0.15, 0.76, 0.27, 0.54, 0.05, 0.2);
  p.box(DARKBEIGE, -0.15, 0.81, 0.27, 0.46, 0.008, 0.13);
  p.box(YELLOW, 0.145, 1.05, -0.12, 0.012, 0.16, 0.16);
  p.box(BLUE, 0.4, 0.76, 0.05, 0.16, 0.012, 0.16);
  p.box(RED, 0.47, 0.772, 0.1, 0.16, 0.012, 0.16);
  p.box(DARK, 0.45, 0.76, -0.22, 0.22, 0.2, 0.2);
  return p;
};

/** A desk with a small screen, for the programmers. */
export const crtDesk = () => {
  const p = prop();
  legs(p, 1.5, 0.8, 0.7, DARK);
  p.box(WOOD, 0, 0.7, 0, 1.5, 0.05, 0.8);
  p.box(BEIGE, 0, 0.75, -0.15, 0.46, 0.38, 0.38);
  p.box(DARK, 0, 0.8, 0.042, 0.34, 0.27, 0.01);
  p.box(GREEN, -0.05, 0.95, 0.05, 0.18, 0.015, 0.004);
  p.box(BEIGE, 0, 0.75, 0.24, 0.46, 0.04, 0.17);
  p.cylinder(RED, 0.55, 0.75, 0.1, 0.05, 0.1, 8);
  return p;
};

/** A slanted light table with sheets of squared paper. */
export const lightTable = () => {
  const p = prop();
  legs(p, 1.6, 0.9, 0.82, STEEL);
  p.box(STEEL, 0, 0.84, 0, 1.6, 0.05, 0.9, 12);
  p.box(WHITE, 0, 0.89, 0, 1.3, 0.012, 0.68, 12);
  const dots = [RED, BLUE, YELLOW, GREEN, PURPLE];
  for (let i = 0; i < 12; i += 1)
    p.box(
      dots[i % 5],
      -0.3 + (i % 4) * 0.09,
      0.91 - (Math.floor(i / 4) - 1) * 0.02,
      (Math.floor(i / 4) - 1) * 0.09,
      0.07,
      0.008,
      0.07,
      12,
    );
  return p;
};

export const foamPanel = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 1.6, 1.8, 0.08);
  for (let i = 0; i < 6; i += 1)
    for (let j = 0; j < 6; j += 1)
      p.box(
        (i + j) % 2 ? PURPLE : "#4A3A66",
        -0.65 + i * 0.26,
        0.1 + j * 0.28,
        0.06,
        0.22,
        0.24,
        0.05,
      );
  return p;
};

export const synth = () => {
  const p = prop();
  legs(p, 1.3, 0.5, 0.75, STEEL);
  p.box(DARK, 0, 0.75, 0, 1.3, 0.1, 0.45);
  p.box(WHITE, 0, 0.85, 0.08, 1.15, 0.015, 0.24);
  for (let i = 0; i < 14; i += 1) p.box(DARK, -0.52 + i * 0.08, 0.865, 0.03, 0.035, 0.012, 0.13);
  p.box(RED, -0.45, 0.85, -0.14, 0.14, 0.02, 0.08);
  p.box(GREEN, 0.0, 0.85, -0.14, 0.3, 0.02, 0.08);
  return p;
};

export const whiteboard = () => {
  const p = prop();
  for (const x of [-0.85, 0.85]) p.box(STEEL, x, 0, 0, 0.05, 1.7, 0.05);
  p.box(STEEL, 0, 0.75, 0, 1.9, 1.05, 0.04);
  p.box(WHITE, 0, 0.8, 0.03, 1.8, 0.95, 0.01);
  for (let i = 0; i < 5; i += 1)
    p.box(i % 2 ? RED : BLUE, -0.6 + i * 0.3, 1.0 + (i % 3) * 0.18, 0.04, 0.22, 0.14, 0.005);
  return p;
};

/** The wall phone with a long cord, on a little table. */
export const phoneTable = () => {
  const p = prop();
  legs(p, 0.9, 0.6, 0.72, DARK);
  p.box(WOOD, 0, 0.72, 0, 0.9, 0.05, 0.6);
  p.box(RED, -0.1, 0.77, 0, 0.26, 0.09, 0.22);
  p.box(RED, -0.1, 0.87, 0, 0.3, 0.05, 0.07);
  p.box(DARK, 0.1, 0.77, 0.12, 0.02, 0.02, 0.2);
  p.box(WHITE, 0.25, 0.77, -0.05, 0.22, 0.01, 0.3);
  return p;
};

export const fax = () => {
  const p = prop();
  p.box(DARKBEIGE, 0, 0, 0, 0.7, 0.75, 0.55);
  p.box(BEIGE, 0, 0.75, 0, 0.62, 0.18, 0.45);
  p.box(WHITE, 0, 0.93, -0.08, 0.34, 0.02, 0.3, 20);
  p.box(DARK, 0.16, 0.93, 0.12, 0.2, 0.012, 0.12);
  return p;
};

export const pizzaStack = () => {
  const p = prop();
  legs(p, 1, 0.7, 0.72, DARK);
  p.box(WOOD, 0, 0.72, 0, 1, 0.05, 0.7);
  for (let i = 0; i < 4; i += 1) {
    p.box("#C79A5B", (i % 2) * 0.05 - 0.1, 0.77 + i * 0.065, 0, 0.45, 0.06, 0.45);
    p.box(RED, (i % 2) * 0.05 - 0.1, 0.8 + i * 0.065, 0.228, 0.3, 0.02, 0.004);
  }
  p.cylinder(BLUE, 0.35, 0.77, 0.1, 0.05, 0.16, 8);
  return p;
};

/** Open shelves of boxes, tapes or manuals. */
const shelves = (fill) => () => {
  const p = prop();
  for (const x of [-0.72, 0.72]) p.box(DARK, x, 0, 0, 0.06, 1.7, 0.38);
  for (let level = 0; level < 4; level += 1) {
    const y = 0.12 + level * 0.46;
    p.box(STEEL, 0, y, 0, 1.44, 0.05, 0.38);
    if (level < 3) fill(p, y + 0.05, level);
  }
  return p;
};
export const tapeShelf = shelves((p, y, level) => {
  for (let i = 0; i < 10; i += 1) {
    const x = -0.6 + i * 0.133;
    p.box([DARK, BLUE, DARK][(i + level) % 3], x, y, 0, 0.09, 0.28, 0.26);
    p.box(WHITE, x, y + 0.1, 0.132, 0.05, 0.12, 0.004);
  }
});
export const boxShelf = shelves((p, y, level) => {
  for (let i = 0; i < 4; i += 1) {
    const x = -0.5 + i * 0.33;
    p.box([RED, PURPLE, BLUE, YELLOW][(i + level) % 4], x, y, 0, 0.26, 0.34, 0.1);
    p.box(WHITE, x, y + 0.2, 0.052, 0.18, 0.06, 0.004);
  }
});

const cabinet = (body) => {
  const p = prop();
  p.box(body, 0, 0, 0, 0.75, 0.9, 0.75);
  p.box(DARK, 0, 0.9, 0.2, 0.75, 0.08, 0.4, 14);
  p.box(RED, -0.15, 0.98, 0.26, 0.05, 0.08, 0.05);
  p.box(YELLOW, 0.1, 0.96, 0.28, 0.07, 0.03, 0.07);
  p.box(GREEN, 0.22, 0.96, 0.28, 0.07, 0.03, 0.07);
  p.box(body, 0, 0.9, -0.12, 0.75, 0.75, 0.5);
  p.box(DARK, 0, 1.05, 0.135, 0.56, 0.44, 0.01);
  for (let i = 0; i < 4; i += 1)
    p.box(GREEN, -0.16 + i * 0.11, 1.15 + (i % 2) * 0.14, 0.145, 0.07, 0.07, 0.004);
  p.box(YELLOW, 0, 1.65, -0.02, 0.75, 0.16, 0.3);
  return p;
};
export const arcadeCabinet = () => cabinet(BLUE);
export const arcadeRed = () => cabinet(RED);
export const arcadePurple = () => cabinet(PURPLE);

export const dotPrinter = () => {
  const p = prop();
  legs(p, 0.9, 0.6, 0.68, DARK);
  p.box(WOOD, 0, 0.68, 0, 0.9, 0.05, 0.6);
  p.box(BEIGE, 0, 0.73, 0, 0.68, 0.2, 0.42);
  p.box(DARK, 0, 0.93, 0, 0.5, 0.02, 0.08);
  p.box(WHITE, 0, 0.94, -0.14, 0.46, 0.3, 0.012, -20);
  p.box(WHITE, 0, 0.2, 0.22, 0.46, 0.55, 0.012);
  for (const x of [-0.37, 0.37]) p.box(DARK, x, 0.8, 0, 0.06, 0.08, 0.14);
  return p;
};

export const patchPanel = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 1.1, 1.8, 0.3);
  for (let j = 0; j < 6; j += 1) {
    p.box(STEEL, 0, 0.2 + j * 0.25, 0.155, 0.95, 0.16, 0.01);
    for (let i = 0; i < 7; i += 1)
      p.box(
        [RED, YELLOW, BLUE, GREEN, DARK][(i * 3 + j) % 5],
        -0.39 + i * 0.13,
        0.25 + j * 0.25,
        0.165,
        0.05,
        0.05,
        0.02,
      );
  }
  return p;
};

export const serverRack = () => {
  const p = prop();
  p.box(STEEL, 0, 0, 0, 0.8, 1.9, 0.7);
  for (let j = 0; j < 8; j += 1) {
    p.box(DARK, 0, 0.15 + j * 0.21, 0.355, 0.7, 0.16, 0.01);
    p.box(j % 3 ? GREEN : YELLOW, 0.22, 0.21 + j * 0.21, 0.365, 0.05, 0.04, 0.008);
    p.box(GREEN, 0.12, 0.21 + j * 0.21, 0.365, 0.05, 0.04, 0.008);
  }
  return p;
};

export const mattress = () => {
  const p = prop();
  p.box("#6A7FB0", 0, 0, 0, 1, 0.22, 2);
  p.box(WHITE, 0, 0.22, -0.72, 0.6, 0.1, 0.35);
  p.box(RED, 0, 0.22, 0.35, 1.02, 0.04, 1.1);
  return p;
};

export const cartridgeSafe = () => {
  const p = prop();
  p.box(DARK, 0, 0, 0, 1.4, 1.3, 0.6);
  for (let j = 0; j < 3; j += 1)
    for (let i = 0; i < 6; i += 1) {
      p.box(
        [RED, BLUE, YELLOW, PURPLE, GREEN][(i + j) % 5],
        -0.52 + i * 0.21,
        0.18 + j * 0.36,
        0.31,
        0.15,
        0.24,
        0.02,
      );
      p.box(WHITE, -0.52 + i * 0.21, 0.3 + j * 0.36, 0.325, 0.1, 0.07, 0.004);
    }
  p.box(YELLOW, 0, 1.3, 0, 0.3, 0.06, 0.2);
  return p;
};

export const cableReel = () => {
  const p = prop();
  p.cylinder(YELLOW, 0, 0, 0, 0.32, 0.07, 12);
  p.cylinder(DARK, 0, 0.07, 0, 0.22, 0.28, 12);
  p.cylinder(YELLOW, 0, 0.35, 0, 0.32, 0.07, 12);
  return p;
};
