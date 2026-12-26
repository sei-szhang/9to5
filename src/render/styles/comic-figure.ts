/**
 * The Comic figure: a chunky hero with a V-shaped torso, big fists and boots, and a large head
 * with big eyes. Same moving parts as the other figures.
 */
import * as THREE from "three";
import type { LookParams, Mood } from "../../core";
import { ball, box, Pieces, tube, type Figure, type Limb } from "../figure";

/** Heights of the unscaled figure, meters. It faces local +x; y is up. */
const HIP_Y = 0.55;
const SHOULDER_Y = 0.99;
const SHOULDER_Z = 0.33;
const HEAD_Y = 1.4;
const BOOT = "#2a2d34";
const INK = "#111111";
const LIPS = "#7a1f24";

/** How far the middle of the mouth sits below its corners, meters. */
const SMILE: Readonly<Record<Mood, number>> = {
  "very-sad": -0.035,
  sad: -0.02,
  neutral: 0,
  happy: 0.02,
  "very-happy": 0.035,
};

function buildTorso(look: LookParams): Pieces {
  const pieces = new Pieces();
  const top = look.clothingColor;
  pieces.add(tube(0.3, 0.14, 0.48, 14), top, { at: [0, 0.76, 0], scale: [0.75, 1, 1] });
  pieces.add(ball(0.3, 2), top, { at: [0, SHOULDER_Y, 0], scale: [0.75, 0.3, 1] });
  pieces.add(tube(0.15, 0.17, 0.14, 14), look.top === "dress" ? top : look.bottomColor, {
    at: [0, 0.54, 0],
    scale: [0.8, 1, 1.1],
  });
  if (look.top === "suit") pieces.add(box(0.03, 0.26, 0.07), "#e3242b", { at: [0.21, 0.85, 0] });
  return pieces;
}

function buildHead(look: LookParams, mood: Mood | undefined): Pieces {
  const pieces = new Pieces();
  const skin = look.skinColor;
  pieces.add(ball(0.34, 3), skin, { at: [0, HEAD_Y - 0.02, 0], scale: [0.95, 1, 1] });
  const frown = mood === "sad" || mood === "very-sad" ? -0.35 : 0.3;
  for (const side of [-1, 1]) {
    pieces.add(ball(0.095, 2), "#ffffff", {
      at: [0.29, HEAD_Y, side * 0.12],
      scale: [0.45, 1.15, 0.95],
    });
    pieces.add(ball(0.045, 1), INK, {
      at: [0.335, HEAD_Y - 0.01, side * 0.11],
      scale: [0.5, 1.2, 1],
    });
    pieces.add(box(0.03, 0.035, 0.15), INK, {
      at: [0.31, HEAD_Y + 0.145, side * 0.12],
      turn: [side * -frown, 0, 0],
    });
  }
  const smile = SMILE[mood ?? "neutral"];
  for (const step of [-1, 0, 1])
    pieces.add(box(0.03, step === 0 && Math.abs(smile) > 0.03 ? 0.06 : 0.03, 0.075), LIPS, {
      at: [0.305 - Math.abs(step) * 0.012, HEAD_Y - 0.15 - (step === 0 ? smile : 0), step * 0.065],
    });
  if (look.hasHair) {
    const hair = look.hairColor;
    pieces.add(new THREE.SphereGeometry(0.365, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, {
      at: [-0.03, HEAD_Y, 0],
      scale: [1, 1.05, 1.02],
      turn: [0, 0, 0.35],
    });
    for (let i = 0; i < 5; i += 1) {
      const side = i % 2 ? 1 : -1;
      pieces.add(new THREE.ConeGeometry(0.11, 0.3, 6), hair, {
        at: [0.14 - i * 0.09, HEAD_Y + 0.33 - Math.abs(i - 1.5) * 0.03, side * 0.07],
        turn: [side * 0.35, 0, -0.9 + i * 0.35],
      });
    }
  }
  return pieces;
}

function buildArm(look: LookParams): Pieces {
  const pieces = new Pieces();
  pieces.add(new THREE.CapsuleGeometry(0.065, 0.24, 3, 10), look.clothingColor, {
    at: [0, -0.16, 0],
  });
  pieces.add(ball(0.12, 2), look.skinColor, { at: [0.02, -0.4, 0] });
  return pieces;
}

function buildLeg(look: LookParams): Pieces {
  const pieces = new Pieces();
  const bare = look.top === "dress" || (look.bottom !== "pants" && look.bottom !== "shorts");
  pieces.add(tube(0.09, 0.07, 0.36), bare ? look.skinColor : look.bottomColor, {
    at: [0, -0.19, 0],
  });
  pieces.add(ball(0.14, 2), BOOT, { at: [0.06, -0.43, 0], scale: [1.35, 0.85, 1.05] });
  return pieces;
}

/** Builds the meshes of one look. They share one material. */
export function buildComicFigure(look: LookParams, mood?: Mood): Figure {
  const material = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const torso = buildTorso(look).mesh(material, "torso", HIP_Y);
  const headMesh = (next: Mood | undefined): THREE.Mesh =>
    buildHead(look, next).mesh(material, "head");
  const head = headMesh(mood);
  const limbs: Limb[] = [];
  for (const side of [-1, 1]) {
    for (const arm of [false, true]) {
      const pivot = new THREE.Group();
      pivot.position.set(0, arm ? SHOULDER_Y : HIP_Y, side * (arm ? SHOULDER_Z : 0.13));
      if (arm) pivot.rotation.x = -side * 0.4;
      pivot.add((arm ? buildArm(look) : buildLeg(look)).mesh(material, arm ? "arm" : "leg"));
      limbs.push({ pivot, sign: arm ? -side : side, arm });
    }
  }
  let shown = mood;
  const setMood = (next: Mood): void => {
    if (next === shown) return;
    shown = next;
    head.geometry.dispose();
    head.geometry = headMesh(next).geometry;
  };
  return { parts: [torso, head, ...limbs.map((l) => l.pivot)], torso, limbs, setMood };
}
