/**
 * The Storybook figure: guild folk in long robes with belts and capes, pointed hats or hoods,
 * some with beards or a staff. The robe hides the legs; boots step under it.
 */
import * as THREE from "three";
import type { LookParams, Mood } from "../../core";
import { ball, box, Pieces, tube, type Figure, type Limb } from "../figure";

/** Heights of the unscaled figure, meters. It faces local +x; y is up. */
const HIP_Y = 0.5;
const SHOULDER_Y = 1.02;
const HEAD_Y = 1.24;
const CLOAKS = ["#4b2f7a", "#7a2f2f", "#24573f", "#2b4374", "#7a5a22"];
const BRASS = "#e6c15a";
const LEATHER = "#5a3a1c";

/** A small, steady number from a look, to vary dress. */
function hash(look: LookParams): number {
  let h = 0;
  for (const c of look.clothingColor + look.skinColor + look.hairColor + look.top)
    h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** How far the middle of the mouth sits below its corners, meters. */
const SMILE: Readonly<Record<Mood, number>> = {
  "very-sad": -0.022,
  sad: -0.012,
  neutral: 0,
  happy: 0.012,
  "very-happy": 0.022,
};

function buildTorso(look: LookParams, cloak: string): Pieces {
  const pieces = new Pieces();
  const top = look.clothingColor;
  pieces.add(tube(0.17, 0.38, 0.92, 18), top, { at: [0, 0.5, 0] });
  pieces.add(new THREE.CylinderGeometry(0.385, 0.39, 0.07, 18, 1, true), "#c9a14a", {
    at: [0, 0.09, 0],
  });
  pieces.add(tube(0.215, 0.235, 0.075, 18), LEATHER, { at: [0, 0.79, 0] });
  pieces.add(box(0.04, 0.09, 0.09), BRASS, { at: [0.23, 0.79, 0] });
  pieces.add(ball(0.21, 2), top, { at: [0, 0.98, 0], scale: [0.8, 0.75, 1] });
  pieces.add(new THREE.CylinderGeometry(0.2, 0.46, 0.98, 16, 1, true, Math.PI, Math.PI), cloak, {
    at: [-0.05, 0.62, 0],
  });
  return pieces;
}

function buildHead(look: LookParams, cloak: string, mood: Mood | undefined): Pieces {
  const pieces = new Pieces();
  const h = hash(look);
  pieces.add(ball(0.19, 3), look.skinColor, { at: [0, HEAD_Y, 0] });
  for (const side of [-1, 1])
    pieces.add(ball(0.027, 1), "#1d1410", { at: [0.175, HEAD_Y + 0.02, side * 0.065] });
  const smile = SMILE[mood ?? "neutral"];
  for (const step of [-1, 0, 1])
    pieces.add(box(0.012, 0.014, 0.034), "#7a1f24", {
      at: [0.18 - Math.abs(step) * 0.008, HEAD_Y - 0.07 - (step === 0 ? smile : 0), step * 0.03],
    });
  if (look.hasHair)
    pieces.add(new THREE.CapsuleGeometry(0.11, 0.2, 3, 10), look.hairColor, {
      at: [-0.11, HEAD_Y - 0.1, 0],
      scale: [0.8, 1, 1.75],
    });
  // A beard for some, hanging below the mouth.
  if (h % 3 === 0)
    pieces.add(new THREE.ConeGeometry(0.11, 0.28, 10), look.hasHair ? look.hairColor : "#d8d2c4", {
      at: [0.12, HEAD_Y - 0.24, 0],
      scale: [0.7, 1, 1],
      turn: [Math.PI, 0, 0],
    });
  if (h % 4 < 3) {
    // A wide-brimmed pointed hat with a brass band.
    pieces.add(tube(0.38, 0.38, 0.035, 22), cloak, { at: [-0.02, HEAD_Y + 0.14, 0] });
    pieces.add(new THREE.ConeGeometry(0.22, 0.4, 16), cloak, { at: [-0.02, HEAD_Y + 0.34, 0] });
    pieces.add(new THREE.ConeGeometry(0.1, 0.3, 12), cloak, {
      at: [-0.11, HEAD_Y + 0.6, 0],
      turn: [0, 0, 0.6],
    });
    pieces.add(new THREE.CylinderGeometry(0.21, 0.225, 0.06, 18, 1, true), BRASS, {
      at: [-0.02, HEAD_Y + 0.19, 0],
    });
  } else {
    pieces.add(new THREE.SphereGeometry(0.245, 18, 12, Math.PI * 0.2, Math.PI * 1.6), cloak, {
      at: [-0.02, HEAD_Y + 0.03, 0],
      scale: [1, 1.1, 1],
      turn: [0, Math.PI, 0],
    });
  }
  return pieces;
}

function buildArm(look: LookParams): Pieces {
  const pieces = new Pieces();
  pieces.add(tube(0.055, 0.12, 0.42), look.clothingColor, { at: [0, -0.18, 0] });
  pieces.add(ball(0.055, 1), look.skinColor, { at: [0.02, -0.42, 0] });
  return pieces;
}

function buildBoot(): Pieces {
  const pieces = new Pieces();
  pieces.add(tube(0.06, 0.06, 0.36), LEATHER, { at: [0, -0.3, 0] });
  pieces.add(ball(0.09, 1), "#2b1d10", { at: [0.07, -0.45, 0], scale: [1.4, 0.7, 1] });
  return pieces;
}

/** A tall staff with a glowing stone: the player's, and some coworkers'. */
function staff(): THREE.Group {
  const group = new THREE.Group();
  const wood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.028, 1.55, 8),
    new THREE.MeshLambertMaterial({ color: LEATHER }),
  );
  wood.position.set(0.08, 0.8, 0.43);
  const stone = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.075, 1),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 3.4, 4) }),
  );
  stone.position.set(0.08, 1.63, 0.43);
  group.add(wood, stone);
  return group;
}

/** Builds the meshes of one look. */
export function buildStorybookFigure(look: LookParams, mood?: Mood): Figure {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const cloak = CLOAKS[hash(look) % CLOAKS.length] ?? "#4b2f7a";
  const torso = buildTorso(look, cloak).mesh(material, "torso", HIP_Y);
  const headMesh = (next: Mood | undefined): THREE.Mesh =>
    buildHead(look, cloak, next).mesh(material, "head");
  const head = headMesh(mood);
  const limbs: Limb[] = [];
  for (const side of [-1, 1]) {
    for (const arm of [false, true]) {
      const pivot = new THREE.Group();
      pivot.position.set(0, arm ? SHOULDER_Y : HIP_Y, side * (arm ? 0.27 : 0.12));
      if (arm) pivot.rotation.x = -side * 0.3;
      pivot.add((arm ? buildArm(look) : buildBoot()).mesh(material, arm ? "arm" : "leg"));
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
  const extras = mood !== undefined || hash(look) % 3 === 1 ? [staff()] : [];
  return { parts: [torso, head, ...extras, ...limbs.map((l) => l.pivot)], torso, limbs, setMood };
}
