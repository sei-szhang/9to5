/** The Noir figure: a trench coat, broad shoulders, a fedora or set hair, and one red thing. */
import * as THREE from "three";
import type { LookParams, Mood } from "../../core";
import { ball, box, Pieces, tube, type Figure } from "../figure";
import { addMouth, lookHash, rigged } from "./rig";

/** Heights of the unscaled figure, meters. It faces local +x; y is up. */
const HIP_Y = 0.55;
const SHOULDER_Y = 1.22;
const HEAD_Y = 1.45;
const COATS = ["#cfc8b8", "#8d877c", "#e6e0d0", "#a9a296"];
/** The only color Noir keeps in people. */
const RED = "#d0111d";
const BLACK = "#141416";

const gray = (color: string): string => {
  const c = new THREE.Color(color);
  const v = c.r * 0.3 + c.g * 0.6 + c.b * 0.1;
  return `#${new THREE.Color(v, v, v).getHexString()}`;
};

function buildTorso(coat: string): Pieces {
  const pieces = new Pieces();
  pieces.add(tube(0.2, 0.34, 0.66, 8), coat, { at: [0, 0.73, 0], scale: [0.75, 1, 1] });
  pieces.add(box(0.25, 0.24, 0.64), coat, { at: [0, 1.15, 0] });
  pieces.add(box(0.265, 0.06, 0.45), BLACK, { at: [0, 0.93, 0] });
  for (const side of [-1, 1])
    pieces.add(new THREE.ConeGeometry(0.07, 0.24, 4), coat, {
      at: [0.11, 1.33, side * 0.11],
      scale: [0.6, 1, 1],
      turn: [0, 0, -0.35],
    });
  pieces.add(box(0.02, 0.3, 0.06), RED, { at: [0.14, 1.12, 0] });
  return pieces;
}

function buildHead(look: LookParams, mood: Mood | undefined): Pieces {
  const pieces = new Pieces();
  pieces.add(ball(0.15, 3), gray(look.skinColor), { at: [0, HEAD_Y, 0] });
  for (const side of [-1, 1])
    pieces.add(ball(0.018), BLACK, { at: [0.14, HEAD_Y + 0.02, side * 0.052] });
  addMouth(pieces, mood, { x: 0.142, y: HEAD_Y - 0.06 }, BLACK);
  if (lookHash(look) % 3 !== 2) {
    pieces.add(tube(0.29, 0.3, 0.025, 24), BLACK, { at: [0.01, 1.55, 0], turn: [0, 0, -0.1] });
    pieces.add(tube(0.13, 0.165, 0.17, 20), BLACK, { at: [0, 1.65, 0] });
    pieces.add(new THREE.CylinderGeometry(0.168, 0.17, 0.045, 20, 1, true), RED, {
      at: [0, 1.59, 0],
    });
  } else if (look.hasHair) {
    const hair = gray(look.hairColor);
    pieces.add(new THREE.SphereGeometry(0.175, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, {
      at: [-0.02, 1.48, 0],
      scale: [1, 1.1, 1.05],
      turn: [0, 0, 0.5],
    });
    pieces.add(new THREE.CapsuleGeometry(0.09, 0.22, 3, 10), hair, {
      at: [-0.09, 1.35, 0],
      scale: [0.8, 1, 1.6],
    });
  }
  return pieces;
}

function buildArm(look: LookParams, coat: string): Pieces {
  const pieces = new Pieces();
  pieces.add(tube(0.075, 0.06, 0.55, 8), coat, { at: [0, -0.24, 0] });
  pieces.add(ball(0.055), gray(look.skinColor), { at: [0, -0.55, 0] });
  return pieces;
}

function buildLeg(): Pieces {
  const pieces = new Pieces();
  pieces.add(tube(0.065, 0.055, 0.5), "#17171a", { at: [0, -0.25, 0] });
  pieces.add(box(0.24, 0.07, 0.12), "#050505", { at: [0.06, -0.515, 0] });
  return pieces;
}

/** Builds the meshes of one look. */
export function buildNoirFigure(look: LookParams, mood?: Mood): Figure {
  const coat = COATS[lookHash(look) % COATS.length] ?? "#cfc8b8";
  return rigged(
    {
      material: new THREE.MeshLambertMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        // A rim of light of their own, so people stand out from the dark floor.
        emissive: "#262626",
      }),
      torso: buildTorso(coat),
      head: (next) => buildHead(look, next),
      arm: () => buildArm(look, coat),
      leg: buildLeg,
      hip: { y: HIP_Y, z: 0.09 },
      shoulder: { y: SHOULDER_Y, z: 0.37 },
      spread: 0.1,
    },
    mood,
  );
}
