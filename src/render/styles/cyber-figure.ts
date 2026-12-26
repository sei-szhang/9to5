/**
 * The Cyber figure: a street runner in a long dark jacket, with light seams, a glowing visor and
 * lit soles. The lit pieces are brighter than white, so the glow pass picks them out.
 */
import * as THREE from "three";
import type { LookParams, Mood } from "../../core";
import { ball, box, Pieces, tube, type Figure } from "../figure";
import { addMouth, lookHash, rigged } from "./rig";

/** Heights of the unscaled figure, meters. It faces local +x; y is up. */
const HIP_Y = 0.73;
const SHOULDER_Y = 1.22;
const HEAD_Y = 1.49;
const NEONS = ["#27e8ff", "#ff3fd0", "#7dff6a", "#ffb12b", "#9d6bff"];
const SCALE = 1.1;

/** Vertex colors above this are light pieces: the shader leaves them unshaded and bright. */
const LIT_MARK = 1;

/** A neon color pushed past white. */
function neonColor(look: LookParams): THREE.Color {
  const hex = NEONS[lookHash(look) % NEONS.length] ?? "#27e8ff";
  return new THREE.Color(hex).multiplyScalar(1.25);
}

/** Lambert for the clothes; pieces brighter than white shine by themselves. */
function material(): THREE.MeshLambertMaterial {
  const made = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  made.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `if (max(vColor.r, max(vColor.g, vColor.b)) > ${LIT_MARK.toFixed(1)}) outgoingLight = vColor.rgb;
      else outgoingLight += vColor.rgb * 0.35;
      #include <opaque_fragment>`,
    );
  };
  made.customProgramCacheKey = () => "cyber-figure";
  return made;
}

type V = readonly [number, number, number];

/** A light piece: its color is past white. */
function lit(pieces: Pieces, geometry: THREE.BufferGeometry, color: THREE.Color, at: V): void {
  pieces.add(geometry, color, { at });
}

function buildTorso(look: LookParams, neon: THREE.Color): Pieces {
  const pieces = new Pieces();
  const coat = `#${new THREE.Color(look.clothingColor).lerp(new THREE.Color("#8a6cff"), 0.12).getHexString()}`;
  pieces.add(tube(0.21, 0.29, 0.56, 8), coat, { at: [0, 0.94, 0], scale: [0.72, 1, 1] });
  pieces.add(box(0.26, 0.17, 0.56), coat, { at: [0, 1.18, 0] });
  pieces.add(tube(0.12, 0.15, 0.13, 10), coat, { at: [0, 1.31, 0] });
  lit(pieces, box(0.012, 0.52, 0.028), neon, [0.165, 0.97, 0]);
  lit(pieces, box(0.012, 0.5, 0.03), neon, [-0.165, 0.98, 0]);
  lit(pieces, box(0.015, 0.035, 0.34), neon, [-0.14, 1.19, 0]);
  lit(pieces, box(0.34, 0.028, 0.62), neon, [0, 0.67, 0]);
  for (const side of [-1, 1]) lit(pieces, box(0.2, 0.025, 0.14), neon, [0, 1.275, side * 0.23]);
  return pieces;
}

function buildHead(look: LookParams, neon: THREE.Color, mood: Mood | undefined): Pieces {
  const pieces = new Pieces();
  pieces.add(ball(0.2, 3), look.skinColor, { at: [0, HEAD_Y, 0], scale: [0.95, 1.05, 0.95] });
  lit(pieces, box(0.07, 0.07, 0.3), neon, [0.165, HEAD_Y + 0.03, 0]);
  addMouth(pieces, mood, { x: 0.19, y: HEAD_Y - 0.08 }, "#5a2a28");
  if (!look.hasHair) return pieces;
  pieces.add(
    new THREE.SphereGeometry(0.22, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
    look.hairColor,
    { at: [-0.025, HEAD_Y + 0.02, 0], scale: [1, 1.12, 1.02], turn: [0, 0, 0.5] },
  );
  if (lookHash(look) % 2)
    pieces.add(new THREE.CapsuleGeometry(0.09, 0.2, 3, 10), look.hairColor, {
      at: [-0.14, 1.4, 0],
      scale: [0.7, 1, 1.7],
    });
  return pieces;
}

function buildArm(look: LookParams, neon: THREE.Color): Pieces {
  const pieces = new Pieces();
  pieces.add(tube(0.075, 0.055, 0.52, 8), look.clothingColor, { at: [0, -0.24, 0] });
  lit(pieces, tube(0.064, 0.064, 0.035, 8), neon, [0, -0.46, 0]);
  pieces.add(ball(0.06), look.skinColor, { at: [0, -0.56, 0] });
  return pieces;
}

function buildLeg(neon: THREE.Color): Pieces {
  const pieces = new Pieces();
  pieces.add(tube(0.08, 0.065, 0.62), "#2c2048", { at: [0, -0.31, 0] });
  pieces.add(box(0.27, 0.11, 0.14), "#17122e", { at: [0.05, -0.65, 0] });
  lit(pieces, box(0.29, 0.03, 0.155), neon, [0.05, -0.715, 0]);
  return pieces;
}

/** Builds the meshes of one look. */
export function buildCyberFigure(look: LookParams, mood?: Mood): Figure {
  const neon = neonColor(look);
  const figure = rigged(
    {
      material: material(),
      torso: buildTorso(look, neon),
      head: (next) => buildHead(look, neon, next),
      arm: () => buildArm(look, neon),
      leg: () => buildLeg(neon),
      hip: { y: HIP_Y, z: 0.11 },
      shoulder: { y: SHOULDER_Y, z: 0.34 },
      spread: 0.12,
    },
    mood,
  );
  for (const part of figure.parts) {
    part.scale.setScalar(SCALE);
    part.position.multiplyScalar(SCALE);
    if (part.userData.restY !== undefined) part.userData.restY = part.position.y;
  }
  return figure;
}
