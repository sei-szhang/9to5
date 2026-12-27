// The models only Capeside Support has: the hero hotline (its starting point), the van and jet
// bike, the signal lamp, the shrink ray and a few smaller things. Meters, +Z front.
import { prop } from "../glb.mjs";

const RED = "#D7372F";
const BLUE = "#2456C5";
const YELLOW = "#F5C518";
const GREEN = "#2E9E5B";
const PURPLE = "#7B52AB";
const INK = "#1B1B2F";
const STEEL = "#9AA3AD";
const WHITE = "#F7F4EC";
const WOOD = "#B98252";

export const hotline = () => {
  const p = prop();
  for (const x of [-0.6, 0.6]) for (const z of [-0.3, 0.3]) p.box(INK, x, 0, z, 0.08, 0.72, 0.08);
  p.box(BLUE, 0, 0.72, 0, 1.4, 0.08, 0.8);
  p.cylinder(STEEL, -0.1, 0.8, -0.1, 0.34, 0.12, 14);
  p.cylinder(YELLOW, -0.1, 0.92, -0.1, 0.25, 0.14, 14);
  p.cylinder(RED, -0.1, 1.06, -0.1, 0.1, 0.06, 10);
  p.box(RED, -0.1, 1.16, 0.12, 0.46, 0.08, 0.1);
  p.box(RED, -0.3, 1.1, 0.12, 0.13, 0.09, 0.14);
  p.box(RED, 0.1, 1.1, 0.12, 0.13, 0.09, 0.14);
  for (const [i, c] of [GREEN, YELLOW, RED].entries())
    p.cylinder(c, 0.38 + i * 0.12, 0.8, 0.18, 0.04, 0.07, 8);
  p.box(INK, 0.62, 0.8, -0.3, 0.04, 0.55, 0.04);
  p.box(RED, 0.62, 0.98, -0.25, 0.3, 0.34, 0.03, 8);
  return p;
};

export const van = () => {
  const p = prop();
  p.box(RED, 0, 0.35, 0, 3.6, 1.1, 1.8);
  p.box(RED, -0.35, 1.45, 0, 2.6, 0.55, 1.7);
  p.box("#BFE3F5", 1.0, 1.45, 0, 0.12, 0.45, 1.5);
  p.box(YELLOW, 0, 0.8, 0.91, 3.4, 0.18, 0.02);
  p.box(YELLOW, -0.6, 2.0, 0, 0.5, 0.16, 0.5);
  for (const x of [-1.2, 1.2]) for (const z of [-0.85, 0.85]) p.box(INK, x, 0, z, 0.6, 0.6, 0.22);
  return p;
};

export const jetBike = () => {
  const p = prop();
  p.box(INK, 0, 0, 0, 0.5, 0.14, 0.4);
  p.box(STEEL, 0, 0.14, 0, 0.1, 0.35, 0.1);
  p.box(BLUE, 0, 0.45, 0, 1.7, 0.3, 0.4);
  p.box(INK, -0.2, 0.75, 0, 0.6, 0.1, 0.3);
  p.box(STEEL, 0.6, 0.75, 0, 0.08, 0.3, 0.5);
  for (const z of [-0.3, 0.3]) p.box(YELLOW, -0.75, 0.45, z, 0.5, 0.22, 0.2);
  return p;
};

export const signalLamp = () => {
  const p = prop();
  p.cylinder(INK, 0, 0, 0, 0.45, 0.12, 14);
  p.cylinder(STEEL, 0, 0.12, 0, 0.1, 0.7, 8);
  p.box(INK, 0, 0.8, 0, 0.9, 0.9, 0.55, -20);
  p.box(YELLOW, 0, 0.92, 0.3, 0.72, 0.68, 0.04, -20);
  p.box(INK, 0, 1.15, 0.34, 0.3, 0.18, 0.02, -20);
  return p;
};

export const shrinkRay = () => {
  const p = prop();
  p.box(INK, 0, 0, 0, 0.9, 0.5, 0.7);
  p.cylinder(STEEL, 0, 0.5, 0, 0.12, 0.45, 10);
  p.box(PURPLE, 0, 0.92, 0, 0.45, 0.35, 0.7);
  p.box(STEEL, 0, 1.02, 0.5, 0.16, 0.16, 0.4);
  p.box(GREEN, 0, 1.0, 0.74, 0.28, 0.24, 0.08);
  p.cylinder(RED, 0, 1.27, -0.1, 0.09, 0.08, 8);
  return p;
};

export const fusePanel = () => {
  const p = prop();
  p.box(INK, 0, 0, 0, 0.08, 1.0, 0.08);
  p.box(STEEL, 0, 0.7, 0, 0.8, 0.9, 0.18);
  for (let i = 0; i < 3; i += 1)
    for (let j = 0; j < 4; j += 1)
      p.box((i + j) % 3 === 0 ? RED : INK, -0.25 + i * 0.25, 0.82 + j * 0.19, 0.1, 0.1, 0.12, 0.04);
  return p;
};

export const mailBin = () => {
  const p = prop();
  p.box(BLUE, 0, 0, 0, 0.9, 0.7, 0.6);
  for (const [i, x] of [-0.25, 0, 0.22].entries())
    p.box(i === 1 ? "#F8C8DC" : WHITE, x, 0.68, 0, 0.28, 0.22, 0.04, -12 + i * 14);
  p.box(RED, 0, 0.35, 0.31, 0.2, 0.18, 0.02);
  return p;
};

export const vaultSafe = () => {
  const p = prop();
  p.box(INK, 0, 0, 0, 1.0, 1.3, 0.6);
  p.box(STEEL, 0, 0.1, 0.31, 0.82, 1.1, 0.05);
  p.cylinder(YELLOW, -0.1, 0.62, 0.34, 0.14, 0.05, 12);
  p.box(RED, 0.22, 0.6, 0.36, 0.06, 0.28, 0.05);
  return p;
};

export const soupPot = () => {
  const p = prop();
  p.box(WOOD, 0, 0, 0, 0.9, 0.85, 0.6);
  p.cylinder(STEEL, 0, 0.85, 0, 0.24, 0.3, 14);
  p.cylinder(GREEN, 0, 1.15, 0, 0.2, 0.02, 14);
  p.box(INK, 0.28, 1.08, 0, 0.12, 0.05, 0.1);
  p.box(INK, -0.28, 1.08, 0, 0.12, 0.05, 0.1);
  return p;
};

export const costumeRack = () => {
  const p = prop();
  for (const x of [-0.75, 0.75]) p.box(STEEL, x, 0, 0, 0.06, 1.6, 0.06);
  p.box(STEEL, 0, 1.58, 0, 1.56, 0.05, 0.05);
  for (const [i, c] of [RED, BLUE, GREEN, PURPLE, YELLOW].entries())
    p.box(c, -0.55 + i * 0.27, 0.45, 0, 0.18, 1.08, 0.34);
  return p;
};

export const pigeonCage = () => {
  const p = prop();
  p.box(WOOD, 0, 0, 0, 1.2, 0.7, 0.6);
  p.box(WOOD, 0, 1.45, 0, 1.3, 0.08, 0.7);
  for (let i = 0; i < 7; i += 1) p.box(STEEL, -0.55 + i * 0.183, 0.7, 0.27, 0.02, 0.75, 0.02);
  for (const x of [-0.3, 0.25]) {
    p.box("#8A8F98", x, 0.72, 0, 0.26, 0.18, 0.18);
    p.box("#8A8F98", x + 0.12, 0.88, 0, 0.11, 0.12, 0.11);
  }
  return p;
};

export const trophyWall = () => {
  const p = prop();
  p.box(WOOD, 0, 0, 0, 1.6, 0.8, 0.4);
  for (const [i, h] of [0.34, 0.5, 0.28, 0.42].entries()) {
    const x = -0.55 + i * 0.37;
    p.box(INK, x, 0.8, 0, 0.18, 0.08, 0.18);
    p.cylinder(YELLOW, x, 0.88, 0, 0.05, h * 0.5, 8);
    p.cylinder(YELLOW, x, 0.88 + h * 0.5, 0, 0.11, h * 0.5, 10);
  }
  return p;
};
