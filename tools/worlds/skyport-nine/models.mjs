// The models only Skyport Nine has, in night blue with neon edges. Meters, +Z front.
import { prop } from "../glb.mjs";

const NIGHT = "#141833";
const HULL = "#E8ECF5";
const STEEL = "#7C86A8";
const CYAN = "#21E6F0";
const PINK = "#FF3D9A";
const YELLOW = "#FFD23F";
const VIOLET = "#7A5CFF";
const GREEN = "#2BD9A6";

export const pylon = () => {
  const p = prop();
  p.cylinder(NIGHT, 0, 0, 0, 0.55, 0.12, 16);
  p.cylinder(STEEL, 0, 0.12, 0, 0.09, 0.75, 8);
  p.cylinder(NIGHT, 0, 0.87, 0, 0.5, 0.1, 16);
  p.cylinder(CYAN, 0, 0.97, 0, 0.42, 0.03, 16);
  p.cylinder(CYAN, 0, 1.0, 0, 0.05, 0.75, 8);
  p.box(CYAN, 0, 1.4, 0, 0.7, 0.45, 0.03);
  p.box(PINK, 0, 1.88, 0, 0.5, 0.06, 0.03);
  return p;
};

export const taxi = () => {
  const p = prop();
  p.box(HULL, 0, 0.45, 0, 1.7, 0.6, 2.6);
  p.box(NIGHT, 0, 1.05, 0.35, 1.3, 0.45, 1.3);
  p.box(CYAN, 0, 0.7, 1.31, 1.4, 0.1, 0.02);
  for (const x of [-1.25, 1.25])
    for (const z of [-0.9, 0.9]) {
      p.box(STEEL, x * 0.75, 0.75, z, 0.6, 0.1, 0.12);
      p.cylinder(NIGHT, x, 0.7, z, 0.45, 0.2, 14);
      p.cylinder(PINK, x, 0.9, z, 0.36, 0.02, 14);
    }
  for (const x of [-0.65, 0.65]) p.box(STEEL, x, 0, 0, 0.1, 0.45, 1.8);
  return p;
};

/** A landing pad: a flat ring that can be walked on. */
export const pad = () => {
  const p = prop();
  p.cylinder(NIGHT, 0, 0, 0, 1.9, 0.02, 24);
  p.cylinder(YELLOW, 0, 0.02, 0, 1.5, 0.005, 24);
  p.cylinder(NIGHT, 0, 0.025, 0, 1.3, 0.005, 24);
  p.box(CYAN, 0, 0.03, 0, 0.3, 0.005, 1.4);
  p.box(CYAN, 0, 0.03, 0, 1.4, 0.005, 0.3);
  return p;
};

export const charger = () => {
  const p = prop();
  p.box(NIGHT, 0, 0, 0, 1.2, 1.3, 0.55);
  for (const [i, c] of [GREEN, YELLOW, PINK].entries()) {
    p.box(c, -0.36 + i * 0.36, 0.85, 0.29, 0.22, 0.3, 0.02);
    p.cylinder(c, -0.36 + i * 0.36, 1.3, 0, 0.07, 0.25, 8);
  }
  p.box(CYAN, 0, 0.4, 0.29, 1.0, 0.06, 0.02);
  return p;
};

export const belt = () => {
  const p = prop();
  for (const x of [-1.8, -0.6, 0.6, 1.8]) p.box(STEEL, x, 0, 0, 0.1, 0.55, 0.7);
  p.box(NIGHT, 0, 0.55, 0, 4.0, 0.12, 0.8);
  p.box(CYAN, 0, 0.6, 0.41, 4.0, 0.03, 0.02);
  for (const [x, c, h] of [
    [-1.3, PINK, 0.35],
    [-0.1, YELLOW, 0.25],
    [1.2, VIOLET, 0.45],
  ])
    p.box(c, x, 0.67, 0, 0.6, h, 0.45);
  return p;
};

export const planner = () => {
  const p = prop();
  p.box(STEEL, 0, 0, 0, 0.12, 0.8, 0.12);
  p.box(NIGHT, 0, 0.75, 0, 1.2, 0.8, 0.14);
  for (let i = 0; i < 4; i += 1)
    for (let j = 0; j < 3; j += 1)
      p.box((i + j) % 2 ? CYAN : VIOLET, -0.42 + i * 0.28, 0.85 + j * 0.22, 0.08, 0.22, 0.16, 0.02);
  return p;
};

export const snackBar = () => {
  const p = prop();
  p.box(NIGHT, 0, 0, 0, 2.0, 1.0, 0.7);
  p.box(PINK, 0, 0.55, 0.36, 2.0, 0.08, 0.02);
  p.box(HULL, 0, 1.0, 0, 2.1, 0.06, 0.8);
  for (const [i, c] of [YELLOW, GREEN, PINK, CYAN].entries())
    p.cylinder(c, -0.7 + i * 0.46, 1.06, 0, 0.09, 0.2, 10);
  return p;
};

export const terminal = () => {
  const p = prop();
  p.box(NIGHT, 0, 0, 0, 0.8, 0.95, 0.6);
  p.box(NIGHT, 0, 0.95, -0.1, 0.9, 0.6, 0.12);
  p.box(GREEN, 0, 1.02, -0.03, 0.76, 0.46, 0.02);
  p.box(STEEL, 0, 0.95, 0.18, 0.6, 0.05, 0.2);
  return p;
};

export const mastPole = () => {
  const p = prop();
  p.box(NIGHT, 0, 0, 0, 0.9, 0.4, 0.9);
  p.cylinder(STEEL, 0, 0.4, 0, 0.07, 2.3, 8);
  p.box(STEEL, 0, 2.2, 0, 1.0, 0.05, 0.05);
  for (const x of [-0.48, 0.48]) p.cylinder(YELLOW, x, 2.2, 0, 0.12, 0.14, 8);
  p.cylinder(PINK, 0, 2.7, 0, 0.09, 0.14, 8);
  return p;
};

export const beacon = () => {
  const p = prop();
  p.cylinder(NIGHT, 0, 0, 0, 0.22, 0.6, 10);
  p.cylinder(YELLOW, 0, 0.6, 0, 0.17, 0.3, 10);
  p.cylinder(PINK, 0, 0.9, 0, 0.2, 0.08, 10);
  return p;
};

export const tower = () => {
  const p = prop();
  p.box(NIGHT, 0, 0, 0, 2.4, 0.85, 0.8);
  p.box(VIOLET, 0, 0.85, 0, 2.5, 0.06, 0.9);
  for (const x of [-0.8, 0, 0.8]) {
    p.box(NIGHT, x, 0.91, -0.2, 0.62, 0.42, 0.06);
    p.box(CYAN, x, 0.95, -0.16, 0.52, 0.34, 0.01);
  }
  return p;
};

export const cart = () => {
  const p = prop();
  p.box(STEEL, 0, 0.25, 0, 1.4, 0.08, 0.7);
  for (const x of [-0.6, 0.6])
    for (const z of [-0.25, 0.25]) p.cylinder(NIGHT, x, 0, z, 0.12, 0.25, 8);
  p.box(PINK, -0.35, 0.33, 0, 0.55, 0.4, 0.5);
  p.box(CYAN, 0.3, 0.33, 0, 0.6, 0.28, 0.45);
  p.box(YELLOW, 0.3, 0.61, 0, 0.45, 0.22, 0.4);
  p.box(STEEL, -0.7, 0.33, 0, 0.05, 0.75, 0.6);
  return p;
};

export const rack = () => {
  const p = prop();
  for (const x of [-0.72, 0.72]) p.box(STEEL, x, 0, 0, 0.06, 1.6, 0.4);
  for (const [i, y] of [0.15, 0.7, 1.25].entries()) {
    p.box(NIGHT, 0, y, 0, 1.5, 0.05, 0.44);
    const colors = [PINK, CYAN, YELLOW, VIOLET, GREEN];
    for (let k = 0; k < 3; k += 1)
      p.box(
        colors[(i + k) % 5],
        -0.45 + k * 0.45,
        y + 0.05,
        0,
        0.32,
        0.26 + ((i + k) % 2) * 0.1,
        0.3,
      );
  }
  return p;
};

export const locker = () => {
  const p = prop();
  p.box(VIOLET, 0, 0, 0, 1.3, 1.6, 0.45);
  for (const x of [-0.43, 0, 0.43]) {
    p.box(NIGHT, x, 0.08, 0.23, 0.38, 1.44, 0.02);
    p.box(CYAN, x + 0.1, 0.8, 0.25, 0.05, 0.14, 0.02);
  }
  return p;
};

export const kiosk = () => {
  const p = prop();
  p.box(NIGHT, 0, 0, 0, 1.8, 0.95, 0.7);
  for (const x of [-0.85, 0.85]) p.box(STEEL, x, 0.95, -0.28, 0.06, 1.0, 0.06);
  p.box(PINK, 0, 1.95, 0, 2.0, 0.14, 0.8);
  p.box(YELLOW, -0.4, 0.95, 0, 0.4, 0.22, 0.35);
  p.box(CYAN, 0.35, 0.95, 0, 0.5, 0.14, 0.35);
  return p;
};

export const pod = () => {
  const p = prop();
  p.box(NIGHT, 0, 0, 0, 1.8, 0.3, 0.8);
  p.box(VIOLET, 0, 0.3, 0.05, 1.7, 0.18, 0.66);
  p.box(PINK, 0, 0.3, -0.34, 1.8, 0.65, 0.14);
  for (const x of [-0.85, 0.85]) p.box(CYAN, x, 0.3, 0.05, 0.1, 0.34, 0.7);
  return p;
};

export const stool = () => {
  const p = prop();
  p.cylinder(STEEL, 0, 0, 0, 0.04, 0.4, 8);
  p.cylinder(CYAN, 0, 0.4, 0, 0.24, 0.08, 12);
  return p;
};

export const table = () => {
  const p = prop();
  p.cylinder(STEEL, 0, 0, 0, 0.1, 0.7, 8);
  p.box(HULL, 0, 0.7, 0, 1.8, 0.06, 0.9);
  p.box(CYAN, 0, 0.73, 0.46, 1.8, 0.02, 0.02);
  return p;
};

export const drum = () => {
  const p = prop();
  for (const [x, z, h, c] of [
    [-0.28, 0, 0.8, GREEN],
    [0.28, 0.05, 0.65, YELLOW],
    [0, -0.22, 0.9, STEEL],
  ])
    p.cylinder(c, x, 0, z, 0.24, h, 12);
  return p;
};

export const tree = () => {
  const p = prop();
  p.cylinder(NIGHT, 0, 0, 0, 0.28, 0.3, 10);
  p.cylinder(STEEL, 0, 0.3, 0, 0.04, 0.6, 6);
  for (const [y, r] of [
    [0.8, 0.32],
    [1.05, 0.24],
    [1.27, 0.14],
  ])
    p.cylinder(GREEN, 0, y, 0, r, 0.2, 10);
  return p;
};
