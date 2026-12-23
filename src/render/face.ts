/**
 * Faces of the 3D figure (doc 07 §3): a colleague's own (`sad`, `neutral`, `happy`) and the five
 * expressions of the player, which follow Reputation (SCR-1470). Features are drawn large and, for
 * the strong expressions, with shapes beside the head, so they read from the default camera.
 */
import * as THREE from "three";
import type { LookParams, Mood } from "../core";

/** Radius of the head of the unscaled figure, meters. */
export const HEAD_R = 0.215;
/** Height of the middle of that head above the floor, meters. */
export const HEAD_Y = 1.5;

const EYE = "#1d2026";
const MOUTH = "#5a2a28";
const MOUTH_INSIDE = "#3a1214";
const TOOTH = "#ffffff";
const TONGUE = "#e8697a";
const CHEEK = "#e8908a";
const TEAR = "#35a2ff";
const SPARKLE = "#ffc81f";

interface Placing {
  readonly at?: readonly [number, number, number];
  readonly scale?: readonly [number, number, number];
  readonly turn?: readonly [number, number, number];
}
/** Where the face's pieces go: the head's merged mesh. */
export interface FacePieces {
  add(source: THREE.BufferGeometry, color: string, placing?: Placing): void;
}

/** How far forward the skin is at height `y` and side `z`, meters. */
function skinX(y: number, z: number): number {
  const dy = (y - HEAD_Y) / (HEAD_R * 1.04);
  const dz = z / (HEAD_R * 0.96);
  return HEAD_R * 0.96 * Math.sqrt(Math.max(0.05, 1 - dy * dy - dz * dz));
}

/**
 * A patch lying on the face: at each `u` from -1 (one side) to 1 it spans `z = u * halfWidth` from
 * `bottom(u)` up to `top(u)`, both heights relative to `y`.
 */
function patch(
  y: number,
  z: number,
  halfWidth: number,
  top: (u: number) => number,
  bottom: (u: number) => number,
  lift: number,
): THREE.BufferGeometry {
  const across = 12;
  const up = 4;
  const positions: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= across; i++) {
    const u = (i / across) * 2 - 1;
    for (let j = 0; j <= up; j++) {
      const py = y + bottom(u) + ((top(u) - bottom(u)) * j) / up;
      const pz = z + u * halfWidth;
      positions.push(skinX(py, pz) + lift, py, pz);
    }
  }
  for (let i = 0; i < across; i++)
    for (let j = 0; j < up; j++) {
      const a = i * (up + 1) + j;
      const b = a + up + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A line on the face: `line(u)` is its height relative to `y`. */
function stroke(
  y: number,
  z: number,
  halfWidth: number,
  line: (u: number) => number,
  thickness: number,
  lift = 0.01,
): THREE.BufferGeometry {
  return patch(
    y,
    z,
    halfWidth,
    (u) => line(u) + thickness / 2,
    (u) => line(u) - thickness / 2,
    lift,
  );
}

const R = HEAD_R;
const EYE_Y = HEAD_Y + R * 0.08;
const EYE_Z = R * 0.34;
const MOUTH_Y = HEAD_Y - R * 0.4;

/** How steeply the brows lift in the middle (negative: they lower there), radians. */
const BROW_TILT = { "very-sad": 0.62, sad: 0.4, neutral: -0.05, happy: -0.12, "very-happy": -0.22 };

function addBrows(pieces: FacePieces, mood: Mood, color: string): void {
  const strong = mood === "very-sad" || mood === "very-happy";
  const lift = mood === "very-happy" ? 0.33 : 0.25;
  for (const side of [-1, 1])
    pieces.add(new THREE.BoxGeometry(0.014, strong ? 0.024 : 0.016, R * 0.36), color, {
      at: [R * 0.9 + 0.004, EYE_Y + R * lift, side * EYE_Z],
      turn: [side * BROW_TILT[mood], 0, 0],
    });
}

function addEyes(pieces: FacePieces, mood: Mood): void {
  for (const side of [-1, 1]) {
    const z = side * EYE_Z;
    if (mood === "very-happy")
      // Eyes shut with joy: ^ ^
      pieces.add(
        stroke(EYE_Y, z, R * 0.18, (u) => R * (0.08 - 0.14 * u * u), 0.022, 0.014),
        EYE,
      );
    else if (mood === "very-sad")
      // Squeezed shut: the outer ends droop.
      pieces.add(
        stroke(EYE_Y, z, R * 0.18, (u) => R * (0.05 - 0.1 * Math.max(0, u * side)), 0.022, 0.014),
        EYE,
      );
    else
      pieces.add(new THREE.IcosahedronGeometry(R * 0.13, 1), EYE, {
        at: [R * 0.9, EYE_Y, z],
        scale: [0.55, 1.2, 1],
      });
  }
}

function addCheeks(pieces: FacePieces, size: number): void {
  for (const side of [-1, 1])
    pieces.add(new THREE.IcosahedronGeometry(R * 0.13 * size, 0), CHEEK, {
      at: [R * 0.9 - 0.022, HEAD_Y - R * 0.22, side * R * 0.56],
      scale: [0.3, 0.6, 1],
    });
}

function addMouth(pieces: FacePieces, mood: Mood): void {
  if (mood === "neutral") {
    pieces.add(
      stroke(MOUTH_Y, 0, R * 0.2, () => 0, 0.014),
      MOUTH,
    );
  } else if (mood === "happy") {
    pieces.add(
      stroke(MOUTH_Y, 0, R * 0.36, (u) => R * 0.17 * (u * u - 0.5), 0.022),
      MOUTH,
    );
  } else if (mood === "sad") {
    pieces.add(
      stroke(MOUTH_Y, 0, R * 0.3, (u) => R * 0.16 * (0.4 - u * u), 0.022),
      MOUTH,
    );
  } else if (mood === "very-happy") {
    // :D — a wide open half circle with a row of teeth.
    const half = R * 0.5;
    const top = R * 0.1;
    const bottom = (u: number): number => top - R * 0.44 * Math.sqrt(1 - u * u);
    pieces.add(
      patch(MOUTH_Y, 0, half, () => top, bottom, 0.01),
      MOUTH_INSIDE,
    );
    pieces.add(
      patch(
        MOUTH_Y,
        0,
        half * 0.88,
        () => top - 0.003,
        (u) => Math.max(bottom(u * 0.88), top - R * 0.13),
        0.015,
      ),
      TOOTH,
    );
    pieces.add(
      patch(
        MOUTH_Y,
        0,
        half * 0.5,
        (u) => bottom(u * 0.5) + R * 0.12 * (1 - u * u),
        (u) => bottom(u * 0.5),
        0.015,
      ),
      TONGUE,
    );
  } else {
    // Wailing: an open mouth that is wide at the bottom.
    const half = R * 0.34;
    const bottom = -R * 0.2;
    const top = (u: number): number => bottom + R * 0.34 * Math.sqrt(1 - u * u) + 0.006;
    pieces.add(
      patch(MOUTH_Y, 0, half, top, () => bottom, 0.01),
      MOUTH_INSIDE,
    );
    pieces.add(
      patch(
        MOUTH_Y,
        0,
        half * 0.6,
        (u) => bottom + R * 0.11 * (1 - u * u),
        () => bottom,
        0.015,
      ),
      TONGUE,
    );
  }
}

/** A drop, point up, round below. */
function addDrop(
  pieces: FacePieces,
  at: readonly [number, number, number],
  size: number,
  roll: number,
): void {
  const turn = [roll, 0, 0] as const;
  pieces.add(new THREE.IcosahedronGeometry(size, 1), TEAR, { at, scale: [0.6, 1, 1] });
  const tip = new THREE.ConeGeometry(size * 0.9, size * 1.8, 8);
  tip.translate(0, size * 1.25, 0);
  pieces.add(tip, TEAR, { at, scale: [0.6, 1, 1], turn });
}

/** A four-pointed star, as three crossed spikes. */
function addStar(pieces: FacePieces, at: readonly [number, number, number], size: number): void {
  for (const scale of [
    [0.25, 1, 0.25],
    [0.25, 0.25, 1],
    [1, 0.25, 0.25],
  ] as const)
    pieces.add(new THREE.OctahedronGeometry(size), SPARKLE, { at, scale });
}

/**
 * Tears on the face, and shapes beside the head that show from any side: drops when sad, sparkles
 * when happy, more and larger at the two ends.
 */
function addEffects(pieces: FacePieces, mood: Mood): void {
  if (mood === "sad") {
    addDrop(pieces, [R * 0.92, EYE_Y - R * 0.32, EYE_Z * 1.35], R * 0.11, 0);
    addDrop(pieces, [0, HEAD_Y + R * 0.45, R * 1.45], R * 0.24, -0.6);
  } else if (mood === "very-sad") {
    for (const side of [-1, 1]) {
      // Streams down both cheeks.
      pieces.add(
        stroke(EYE_Y - R * 0.45, side * EYE_Z * 1.2, R * 0.1, () => R * 0.36, R * 0.74, 0.012),
        TEAR,
      );
      addDrop(pieces, [R * 0.82, EYE_Y - R * 0.5, side * EYE_Z * 1.2], R * 0.15, 0);
      // Drops flying off both sides.
      addDrop(pieces, [0, HEAD_Y + R * 0.75, side * R * 1.5], R * 0.3, side * -0.8);
      addDrop(pieces, [0, HEAD_Y - R * 0.05, side * R * 1.75], R * 0.22, side * -1.2);
    }
  } else if (mood === "happy") {
    addStar(pieces, [0, HEAD_Y + R * 0.6, R * 1.5], R * 0.4);
  } else if (mood === "very-happy") {
    for (const side of [-1, 1]) {
      addStar(pieces, [0, HEAD_Y + R * 0.85, side * R * 1.6], R * 0.65);
      addStar(pieces, [0, HEAD_Y - R * 0.15, side * R * 1.75], R * 0.4);
    }
    addStar(pieces, [0, HEAD_Y + R * 1.9, 0], R * 0.45);
  }
}

/** A colleague's own face, as they were authored. */
function addOwnFace(pieces: FacePieces, look: LookParams, browColor: string): void {
  for (const side of [-1, 1]) {
    const z = side * EYE_Z;
    pieces.add(new THREE.IcosahedronGeometry(R * 0.13, 1), EYE, {
      at: [R * 0.9, EYE_Y, z],
      scale: [0.55, 1.2, 1],
    });
    // Brows lift in the middle on a sad face.
    pieces.add(new THREE.BoxGeometry(0.012, 0.016, R * 0.34), browColor, {
      at: [R * 0.9 + 0.002, EYE_Y + R * 0.24, z],
      turn: [side * (look.face === "sad" ? 0.28 : -0.05), 0, 0],
    });
    if (look.face === "happy") addCheeks(pieces, 1);
  }
  const r = R * 0.26;
  const x = R * 0.9;
  if (look.face === "neutral") {
    pieces.add(new THREE.BoxGeometry(0.008, 0.012, r * 1.5), MOUTH, { at: [x + 0.01, MOUTH_Y, 0] });
    return;
  }
  const happy = look.face === "happy";
  const arc = new THREE.TorusGeometry(r, 0.009, 4, 10, Math.PI * 0.7);
  arc.rotateZ(Math.PI * (happy ? 1.15 : 0.15));
  arc.rotateY(Math.PI / 2);
  pieces.add(arc, MOUTH, { at: [x + 0.006, MOUTH_Y + (happy ? r * 0.6 : -r * 0.6), 0] });
}

/** Eyes, brows and mouth: the player's `mood` when given, else the person's own face. */
export function addFace(
  pieces: FacePieces,
  look: LookParams,
  browColor: string,
  mood: Mood | undefined,
): void {
  if (mood === undefined) {
    addOwnFace(pieces, look, browColor);
    return;
  }
  addBrows(pieces, mood, browColor);
  addEyes(pieces, mood);
  addMouth(pieces, mood);
  if (mood === "happy") addCheeks(pieces, 1.1);
  if (mood === "very-happy") addCheeks(pieces, 1.5);
  addEffects(pieces, mood);
}
