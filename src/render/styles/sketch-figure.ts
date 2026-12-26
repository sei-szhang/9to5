/** The Sketch figure: a doodle with a bean body, a balloon head and noodle limbs. */
import * as THREE from "three";
import type { LookParams, Mood } from "../../core";
import { ball, Pieces, tube, type Figure } from "../figure";
import { addMouth, lookHash, rigged } from "./rig";

/** Heights of the unscaled figure, meters. It faces local +x; y is up. */
const HIP_Y = 0.62;
const SHOULDER_Y = 1.05;
const HEAD_Y = 1.46;
const PAPER = "#f7f4ea";
const INK = "#111111";

function buildHead(look: LookParams, mood: Mood | undefined): Pieces {
  const pieces = new Pieces();
  pieces.add(ball(0.31, 3), PAPER, { at: [0, HEAD_Y, 0] });
  for (const side of [-1, 1])
    pieces.add(ball(0.042), INK, { at: [0.3, HEAD_Y + 0.04, side * 0.1], scale: [0.5, 1.3, 1] });
  addMouth(pieces, mood, { x: 0.305, y: HEAD_Y - 0.1 }, INK);
  if (!look.hasHair) return pieces;
  // Scribbled curls on top, hanging lower on long hair.
  const drop = lookHash(look) % 2 ? 0.14 : 0.06;
  for (let i = 0; i < 9; i += 1) {
    const row = Math.floor(i / 3);
    pieces.add(new THREE.TorusGeometry(0.11, 0.022, 6, 12, Math.PI * 1.2), look.hairColor, {
      at: [0.1 - (i % 3) * 0.13, HEAD_Y + 0.26 - row * drop, (((i * 7) % 5) - 2) * 0.07],
      turn: [i * 0.5, i * 1.3, i * 0.4],
    });
  }
  return pieces;
}

function buildTorso(look: LookParams): Pieces {
  const pieces = new Pieces();
  pieces.add(new THREE.CapsuleGeometry(0.19, 0.26, 4, 12), look.clothingColor, {
    at: [0, 0.86, 0],
    scale: [0.85, 1, 1],
  });
  return pieces;
}

function buildArm(): Pieces {
  const pieces = new Pieces();
  pieces.add(tube(0.028, 0.028, 0.46, 8), PAPER, { at: [0, -0.23, 0] });
  pieces.add(ball(0.065), PAPER, { at: [0, -0.46, 0] });
  return pieces;
}

function buildLeg(): Pieces {
  const pieces = new Pieces();
  pieces.add(tube(0.032, 0.032, 0.55, 8), PAPER, { at: [0, -0.28, 0] });
  pieces.add(ball(0.09), "#444444", { at: [0.05, -0.55, 0], scale: [1.4, 0.7, 0.9] });
  return pieces;
}

/** Builds the meshes of one look. */
export function buildSketchFigure(look: LookParams, mood?: Mood): Figure {
  return rigged(
    {
      material: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      torso: buildTorso(look),
      head: (next) => buildHead(look, next),
      arm: buildArm,
      leg: buildLeg,
      hip: { y: HIP_Y, z: 0.1 },
      shoulder: { y: SHOULDER_Y, z: 0.22 },
      spread: 0.55,
    },
    mood,
  );
}
