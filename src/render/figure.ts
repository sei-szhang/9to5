/**
 * The meshes of a person (doc 07 §3): a big head on short legs, so faces and hair read from the
 * default camera. Everything that moves together is merged into one mesh with vertex colors, so a
 * figure costs six draw calls whatever it wears.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { LookParams, Mood } from "../core";
import { addFace, HEAD_R, HEAD_Y } from "./face";

/** Heights and radii of the unscaled figure, meters. It faces local +x; y is up. */
const HIP_Y = 0.7;
const SHOULDER_Y = 1.21;
const SHOULDER_Z = 0.27;
const LEG_Z = 0.105;
const ARM_M = 0.5;
const ARM_R = 0.072;
const LEG_R = 0.09;
const TORSO_TOP_R = 0.215;
const TORSO_BOTTOM_R = 0.19;
/** Depth of the torso as a share of its width. */
const TORSO_DEPTH = 0.75;

/** Where the player's head turns when it is tipped up, meters above the floor. */
const NECK_Y = 1.3;
const PLAYER_HEAD_SCALE = 1.2;
/** Radians the player's head is tipped back. */
const PLAYER_HEAD_TILT = 0.5;

const SHOE = "#23262b";

/** How much of each arm a top covers, 0..1. */
const SLEEVE: Readonly<Record<LookParams["top"], number>> = {
  "t-shirt": 0.34,
  "long-shirt": 1,
  suit: 1,
  hoodie: 1,
  sleeveless: 0,
  dress: 0.25,
};

/** Length of each skirt, meters. */
const SKIRT_M = { dress: 0.3, skirt: 0.29, "long-skirt": 0.53 } as const;

type Triple = readonly [number, number, number];
interface Placing {
  readonly at?: Triple;
  readonly scale?: Triple;
  readonly turn?: Triple;
}

/** Colored pieces that become one mesh. */
export class Pieces {
  private readonly list: THREE.BufferGeometry[] = [];

  add(source: THREE.BufferGeometry, color: THREE.ColorRepresentation, placing: Placing = {}): void {
    const geometry = source.index ? source.toNonIndexed() : source;
    if (geometry !== source) source.dispose();
    geometry.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...(placing.at ?? [0, 0, 0])),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...(placing.turn ?? [0, 0, 0]))),
        new THREE.Vector3(...(placing.scale ?? [1, 1, 1])),
      ),
    );
    geometry.deleteAttribute("uv");
    const c = new THREE.Color(color);
    const colors = new Float32Array(geometry.getAttribute("position").count * 3);
    for (let i = 0; i < colors.length; i += 3) colors.set([c.r, c.g, c.b], i);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.list.push(geometry);
  }

  /** The merged mesh, its origin moved to height `originY`. */
  mesh(material: THREE.Material, name: string, originY = 0): THREE.Mesh {
    const merged = mergeGeometries(this.list);
    for (const g of this.list) g.dispose();
    merged.translate(0, -originY, 0);
    const mesh = new THREE.Mesh(merged, material);
    mesh.position.y = originY;
    mesh.userData.restY = originY;
    mesh.name = name;
    return mesh;
  }
}

/** Primitive shapes for a figure's pieces. */
export const box = (x: number, y: number, z: number): THREE.BufferGeometry =>
  new THREE.BoxGeometry(x, y, z);
/** A faceted ball. */
export const ball = (r: number, detail = 1): THREE.BufferGeometry =>
  new THREE.IcosahedronGeometry(r, detail);
/** A tapered cylinder. */
export const tube = (
  top: number,
  bottom: number,
  height: number,
  sides = 10,
): THREE.BufferGeometry => new THREE.CylinderGeometry(top, bottom, height, sides);
/** A darker (below 1) or lighter shade of a color. */
export const shade = (color: string, k: number): string =>
  `#${new THREE.Color(color).multiplyScalar(k).getHexString()}`;

/** A limb that swings from its pivot. */
export interface Limb {
  readonly pivot: THREE.Group;
  readonly sign: number;
  readonly arm: boolean;
}

/** A built figure: `torso` breathes and bobs, the limbs swing. */
export interface Figure {
  readonly parts: readonly THREE.Object3D[];
  readonly torso: THREE.Object3D;
  /** Redraws the player's face; an NPC's stays as built. */
  setMood(mood: Mood): void;
  readonly limbs: readonly Limb[];
}

/** Builds the meshes of one look. They share one material. */
export function buildFigure(look: LookParams, mood?: Mood): Figure {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const torso = buildTorso(look).mesh(material, "torso", HIP_Y);
  const head = headMesh(look, material, mood);
  const limbs: Limb[] = [];
  const dress = look.top === "dress";
  // What covers each leg: trousers or shorts; a skirt or dress leaves the legs bare.
  const trouser = dress ? 0 : look.bottom === "pants" ? 1 : look.bottom === "shorts" ? 0.45 : 0;
  for (const side of [-1, 1]) {
    for (const arm of [false, true]) {
      const pivot = new THREE.Group();
      pivot.position.set(0, arm ? SHOULDER_Y : HIP_Y, side * (arm ? SHOULDER_Z : LEG_Z));
      // Arms hang a little away from the body.
      if (arm) pivot.rotation.x = -side * 0.09;
      const pieces = arm
        ? buildArm(SLEEVE[look.top], look.clothingColor, look.skinColor)
        : buildLeg(trouser, dress ? look.clothingColor : look.bottomColor, look.skinColor);
      pivot.add(pieces.mesh(material, arm ? "arm" : "leg"));
      limbs.push({ pivot, sign: arm ? -side : side, arm });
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

/** Everything between the hips and the head, with what each top adds (SCR-850). */
function buildTorso(look: LookParams): Pieces {
  const pieces = new Pieces();
  const dress = look.top === "dress";
  const top = look.clothingColor;
  const lower = dress ? top : look.bottomColor;
  const height = SHOULDER_Y + 0.07 - HIP_Y;
  const flat: Triple = [TORSO_DEPTH, 1, 1];
  pieces.add(tube(TORSO_TOP_R, TORSO_BOTTOM_R, height, 12), top, {
    at: [0, HIP_Y + height / 2, 0],
    scale: flat,
  });
  pieces.add(ball(TORSO_TOP_R), top, {
    at: [0, SHOULDER_Y + 0.055, 0],
    scale: [TORSO_DEPTH, 0.36, 1],
  });
  pieces.add(tube(TORSO_BOTTOM_R * 0.99, TORSO_BOTTOM_R * 0.9, 0.1, 12), lower, {
    at: [0, HIP_Y - 0.045, 0],
    scale: flat,
  });
  pieces.add(tube(0.06, 0.066, 0.1, 8), look.skinColor, { at: [0, SHOULDER_Y + 0.1, 0] });

  /** The front of the torso at height `y`. */
  const front = (y: number): number =>
    (TORSO_BOTTOM_R + (TORSO_TOP_R - TORSO_BOTTOM_R) * ((y - HIP_Y) / height)) * TORSO_DEPTH;
  if (look.top === "suit") {
    const collar = SHOULDER_Y + 0.07;
    const shirt = new THREE.ShapeGeometry(
      new THREE.Shape([
        new THREE.Vector2(-0.085, collar),
        new THREE.Vector2(0, SHOULDER_Y - 0.24),
        new THREE.Vector2(0.085, collar),
      ]),
    );
    shirt.rotateY(Math.PI / 2);
    pieces.add(shirt, "#ffffff", { at: [front(collar) + 0.008, 0, 0] });
    const tieY = SHOULDER_Y - 0.09;
    pieces.add(box(0.012, 0.23, 0.04), "#8c2433", { at: [front(tieY) + 0.014, tieY, 0] });
  }
  if (look.top === "hoodie") {
    // The hood, folded down behind the neck, and two drawstrings.
    pieces.add(ball(0.14), shade(top, 0.82), {
      at: [-TORSO_TOP_R * TORSO_DEPTH - 0.01, SHOULDER_Y + 0.02, 0],
      scale: [0.7, 0.85, 1.15],
    });
    for (const z of [-0.04, 0.04])
      pieces.add(box(0.012, 0.17, 0.014), "#eef0f2", {
        at: [front(SHOULDER_Y - 0.09) + 0.01, SHOULDER_Y - 0.08, z],
      });
  }
  if (look.top === "long-shirt")
    for (const side of [-1, 1])
      pieces.add(box(0.02, 0.035, 0.085), shade(top, 1.35), {
        at: [0.063, SHOULDER_Y + 0.085, side * 0.045],
        turn: [side * 0.45, 0, 0],
      });
  if (look.top === "t-shirt")
    pieces.add(new THREE.TorusGeometry(0.075, 0.012, 4, 14), shade(top, 0.75), {
      at: [0, SHOULDER_Y + 0.092, 0],
      turn: [Math.PI / 2, 0, 0],
    });

  const skirt = dress
    ? "dress"
    : look.bottom === "pants" || look.bottom === "shorts"
      ? undefined
      : look.bottom;
  if (skirt) {
    const length = SKIRT_M[skirt];
    pieces.add(
      new THREE.CylinderGeometry(
        TORSO_BOTTOM_R * 0.98,
        TORSO_BOTTOM_R * 1.1 + length * 0.13,
        length,
        14,
        1,
        true,
      ),
      lower,
      { at: [0, HIP_Y + 0.06 - length / 2, 0], scale: [0.82, 1, 1.1] },
    );
  }
  return pieces;
}

/** A crown tipped back to show the forehead, a mass down the back of the head and a fringe. */
function addHair(pieces: Pieces, color: string): void {
  const r = HEAD_R * 1.09;
  const y = HEAD_Y + 0.008;
  const shell = (radius: number, phi: number, sweep: number, from: number, span: number) =>
    new THREE.SphereGeometry(radius, 14, 7, phi, sweep, from, span);
  pieces.add(shell(r, 0, Math.PI * 2, 0, Math.PI * 0.36), color, {
    at: [-0.012, y, 0],
    scale: [1, 1.04, 1.02],
    turn: [0, 0, 0.28],
  });
  pieces.add(
    shell(r * 0.995, -Math.PI * 0.6, Math.PI * 1.2, Math.PI * 0.25, Math.PI * 0.46),
    color,
    {
      at: [-0.01, y, 0],
    },
  );
  pieces.add(ball(HEAD_R * 0.42), color, {
    at: [HEAD_R * 0.52, y + HEAD_R * 0.66, HEAD_R * 0.18],
    scale: [0.9, 0.55, 1.6],
    turn: [0.25, 0, -0.45],
  });
}

/**
 * The head as a mesh. The player's (the one with a mood) is a little larger and tipped up toward
 * the camera, which looks down, so that the face can be read from there (SCR-1470).
 */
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

/** Head, ears, face and hair. */
function buildHead(look: LookParams, mood: Mood | undefined): Pieces {
  const pieces = new Pieces();
  const skin = look.skinColor;
  pieces.add(ball(HEAD_R, 2), skin, { at: [0, HEAD_Y, 0], scale: [0.96, 1.04, 0.96] });
  const brow = look.hasHair ? look.hairColor : shade(skin, 0.6);
  for (const side of [-1, 1])
    pieces.add(ball(HEAD_R * 0.22, 0), shade(skin, 0.92), {
      at: [-0.005, HEAD_Y - 0.005, side * HEAD_R * 0.96],
      scale: [0.8, 1, 0.45],
    });
  addFace(pieces, look, brow, mood);
  if (look.hasHair) addHair(pieces, look.hairColor);
  return pieces;
}

/** A tapered limb piece from `from` to `to` meters below the pivot, with a round top. */
function addSegment(
  pieces: Pieces,
  length: number,
  radius: number,
  from: number,
  to: number,
  color: string,
  grow: number,
): void {
  if (to - from <= 0.001) return;
  const at = (d: number): number => radius * (1 - 0.35 * (d / length)) + grow;
  pieces.add(tube(at(from), at(to), to - from, 8), color, { at: [0, -(from + to) / 2, 0] });
  pieces.add(ball(at(from)), color, { at: [0, -from, 0] });
}

/** Sleeve, bare arm and hand. */
function buildArm(sleeve: number, cloth: string, skin: string): Pieces {
  const pieces = new Pieces();
  const end = ARM_M - 0.03;
  const covered = Math.min(sleeve * ARM_M * 0.9, end);
  addSegment(pieces, ARM_M, ARM_R, 0, covered, cloth, 0.004);
  addSegment(pieces, ARM_M, ARM_R, covered, end, skin, -0.008);
  pieces.add(ball(ARM_R * 0.82), skin, {
    at: [0.008, -ARM_M + 0.01, 0],
    scale: [0.85, 1.2, 0.8],
  });
  return pieces;
}

/** Trouser leg or bare leg, and the shoe. */
function buildLeg(trouser: number, cloth: string, skin: string): Pieces {
  const pieces = new Pieces();
  const end = HIP_Y - 0.05;
  const covered = Math.min(trouser * (HIP_Y - 0.06), end);
  addSegment(pieces, HIP_Y, LEG_R, 0, covered, cloth, 0.004);
  addSegment(pieces, HIP_Y, LEG_R, covered, end, skin, -0.008);
  const y = -HIP_Y + 0.04;
  pieces.add(box(LEG_R * 2.6, 0.075, LEG_R * 1.7), SHOE, { at: [LEG_R * 0.45, y, 0] });
  pieces.add(tube(LEG_R * 0.85, LEG_R * 0.85, 0.075, 8), SHOE, { at: [LEG_R * 1.7, y, 0] });
  return pieces;
}
