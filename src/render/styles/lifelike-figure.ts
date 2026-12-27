/**
 * The Lifelike figure: adult proportions, about seven heads tall. Its moving parts are a torso, a
 * head, two arms and two legs.
 */
import * as THREE from "three";
import type { LookParams, Mood } from "../../core";
import { ball, box, Pieces, shade, tube, type Figure, type Limb } from "../figure";

/** Heights of the unscaled figure, meters. It faces local +x; y is up. */
const HIP_Y = 0.9;
const SHOULDER_Y = 1.42;
const SHOULDER_Z = 0.225;
const LEG_Z = 0.095;
const HEAD_Y = 1.65;
const HEAD_R = 0.118;
/** The player's head is larger and tipped up toward the camera, so its face reads (SCR-1470). */
const PLAYER_HEAD_SCALE = 1.3;
const PLAYER_HEAD_TILT = 0.4;
const NECK_Y = 1.52;

const SHOE = "#2b2420";
const EYE = "#2a1d18";
const MOUTH = "#7a2f2c";

/** How far down the arm each top reaches, 0..1. */
const SLEEVE: Readonly<Record<LookParams["top"], number>> = {
  "t-shirt": 0.34,
  "long-shirt": 1,
  suit: 1,
  hoodie: 1,
  sleeveless: 0,
  dress: 0.25,
};
const SKIRT_M = { dress: 0.42, skirt: 0.4, "long-skirt": 0.72 } as const;

const capsule = (r: number, length: number): THREE.BufferGeometry =>
  new THREE.CapsuleGeometry(r, length, 3, 10);

/** Mouth curve per mood: how far the middle sits below the corners, meters. */
const SMILE: Readonly<Record<Mood, number>> = {
  "very-sad": -0.018,
  sad: -0.01,
  neutral: 0,
  happy: 0.01,
  "very-happy": 0.018,
};

function skirtOf(look: LookParams): keyof typeof SKIRT_M | undefined {
  if (look.top === "dress") return "dress";
  return look.bottom === "pants" || look.bottom === "shorts" ? undefined : look.bottom;
}

function buildTorso(look: LookParams): Pieces {
  const pieces = new Pieces();
  const top = look.clothingColor;
  const lower = look.top === "dress" ? top : look.bottomColor;
  pieces.add(tube(0.19, 0.14, 0.46, 18), top, { at: [0, 1.2, 0], scale: [0.62, 1, 1] });
  pieces.add(capsule(0.072, 0.24), top, {
    at: [0, SHOULDER_Y - 0.01, 0],
    scale: [0.95, 1, 1],
    turn: [Math.PI / 2, 0, 0],
  });
  // Just inside the torso's hem: wider hips cross it and leave a jagged waist.
  pieces.add(capsule(0.136, 0.04), lower, { at: [0, 0.95, 0], scale: [0.62, 0.85, 1] });
  pieces.add(tube(0.042, 0.048, 0.1), look.skinColor, { at: [0, 1.5, 0] });
  const skirt = skirtOf(look);
  if (skirt) {
    const length = SKIRT_M[skirt];
    pieces.add(new THREE.CylinderGeometry(0.15, 0.16 + length * 0.16, length, 18, 1, true), lower, {
      at: [0, 1.0 - length / 2, 0],
      scale: [0.8, 1, 1.05],
    });
  }
  if (look.top === "suit") {
    pieces.add(box(0.012, 0.2, 0.09), "#f4f4f2", { at: [0.112, 1.31, 0] });
    pieces.add(box(0.012, 0.21, 0.032), "#5a1a24", { at: [0.119, 1.29, 0] });
  }
  if (look.top === "hoodie")
    pieces.add(ball(0.1, 2), shade(top, 0.82), {
      at: [-0.12, SHOULDER_Y + 0.01, 0],
      scale: [0.65, 0.85, 1.15],
    });
  return pieces;
}

function buildHead(look: LookParams, mood: Mood | undefined): Pieces {
  const pieces = new Pieces();
  const skin = look.skinColor;
  pieces.add(ball(HEAD_R, 4), skin, { at: [0.004, HEAD_Y, 0], scale: [0.94, 1.14, 0.9] });
  pieces.add(ball(0.016, 2), skin, { at: [0.115, HEAD_Y - 0.008, 0], scale: [1, 1.4, 1] });
  for (const side of [-1, 1]) {
    pieces.add(ball(0.026, 1), shade(skin, 0.92), {
      at: [-0.004, HEAD_Y - 0.006, side * 0.105],
      scale: [0.7, 1, 0.45],
    });
    pieces.add(ball(0.012, 1), EYE, { at: [0.104, HEAD_Y + 0.022, side * 0.038] });
    const lift = mood === "very-sad" || mood === "sad" ? -0.35 : 0.08;
    pieces.add(box(0.008, 0.008, 0.038), look.hasHair ? look.hairColor : shade(skin, 0.6), {
      at: [0.106, HEAD_Y + 0.047, side * 0.038],
      turn: [side * lift, 0, 0],
    });
  }
  // The mouth: three short strokes along a curve.
  const smile = SMILE[mood ?? "neutral"];
  const open = mood === "very-happy" || mood === "very-sad" ? 0.016 : 0.007;
  for (const step of [-1, 0, 1])
    pieces.add(box(0.008, step === 0 ? open : 0.007, 0.019), MOUTH, {
      at: [0.104 - Math.abs(step) * 0.004, HEAD_Y - 0.052 - (step === 0 ? smile : 0), step * 0.017],
    });
  if (look.hasHair) {
    pieces.add(
      new THREE.SphereGeometry(HEAD_R * 1.08, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      look.hairColor,
      { at: [-0.01, HEAD_Y + 0.022, 0], scale: [1, 1.1, 0.95], turn: [0, 0, 0.45] },
    );
    pieces.add(capsule(0.07, 0.04), look.hairColor, {
      at: [-0.048, HEAD_Y - 0.01, 0],
      scale: [0.9, 1, 1.35],
    });
  }
  return pieces;
}

function headMesh(look: LookParams, material: THREE.Material, mood: Mood | undefined): THREE.Mesh {
  const head = buildHead(look, mood).mesh(material, "head");
  if (mood !== undefined)
    head.geometry
      .translate(0, -NECK_Y, 0)
      .scale(PLAYER_HEAD_SCALE, PLAYER_HEAD_SCALE, PLAYER_HEAD_SCALE)
      .rotateZ(PLAYER_HEAD_TILT)
      .translate(0, NECK_Y, 0);
  return head;
}

/** Heights of the knee and elbow below the hip and shoulder. */
const KNEE = -0.44;
const ELBOW = -0.3;

/** A limb in two parts, the lower one hinged at the knee or elbow. */
interface Jointed {
  readonly upper: Pieces;
  readonly lower: Pieces;
}

function buildArm(look: LookParams): Jointed {
  const upper = new Pieces();
  const lower = new Pieces();
  const sleeve = SLEEVE[look.top];
  upper.add(capsule(0.048, 0.22), sleeve > 0 ? look.clothingColor : look.skinColor, {
    at: [0, -0.15, 0],
  });
  lower.add(capsule(0.038, 0.22), sleeve > 0.5 ? look.clothingColor : look.skinColor, {
    at: [0, -0.45, 0],
  });
  lower.add(ball(0.043, 1), look.skinColor, { at: [0.01, -0.64, 0], scale: [0.7, 1.35, 1] });
  return { upper, lower };
}

function buildLeg(look: LookParams): Jointed {
  const above = new Pieces();
  const below = new Pieces();
  const bare = skirtOf(look) !== undefined;
  const upper = bare ? look.skinColor : look.bottomColor;
  const lower = bare || look.bottom === "shorts" ? look.skinColor : look.bottomColor;
  above.add(capsule(0.073, 0.34), upper, { at: [0, -0.22, 0] });
  below.add(capsule(0.054, 0.36), lower, { at: [0, -0.62, 0] });
  below.add(capsule(0.052, 0.13), SHOE, { at: [0.05, -0.855, 0], turn: [0, 0, Math.PI / 2] });
  return { upper: above, lower: below };
}

/** Builds the meshes of one look. They share one material. */
export function buildLifelikeFigure(look: LookParams, mood?: Mood): Figure {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const torso = buildTorso(look).mesh(material, "torso", HIP_Y);
  const head = headMesh(look, material, mood);
  const limbs: Limb[] = [];
  for (const side of [-1, 1]) {
    for (const arm of [false, true]) {
      const pivot = new THREE.Group();
      pivot.position.set(0, arm ? SHOULDER_Y : HIP_Y, side * (arm ? SHOULDER_Z : LEG_Z));
      if (arm) pivot.rotation.x = -side * 0.07;
      const name = arm ? "arm" : "leg";
      const { upper, lower } = arm ? buildArm(look) : buildLeg(look);
      const bend = arm ? ELBOW : KNEE;
      const joint = new THREE.Group();
      joint.position.y = bend;
      const shin = lower.mesh(material, name);
      shin.position.y = -bend;
      joint.add(shin);
      pivot.add(upper.mesh(material, name), joint);
      limbs.push({ pivot, joint, sign: arm ? -side : side, arm });
    }
  }
  let shown = mood;
  const setMood = (next: Mood): void => {
    if (next === shown) return;
    shown = next;
    head.geometry.dispose();
    head.geometry = headMesh(look, material, next).geometry;
  };
  return { parts: [torso, head, ...limbs.map((l) => l.pivot)], torso, limbs, setMood };
}
