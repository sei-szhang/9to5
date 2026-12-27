/**
 * How each style's people walk (SCR-1891): the same walk phase from the distance walked, played
 * differently. Looks only; nobody moves faster or slower.
 */
import * as THREE from "three";
import type { StyleId } from "../../core";
import type { Figure } from "../figure";

/** What one moment of a walk does to a figure. Angles in radians, lengths in meters. */
export interface Stride {
  readonly legs: number;
  readonly arms: number;
  /** How far the knees and elbows bend, for figures that have them. */
  readonly knee: number;
  readonly elbow: number;
  /** How far the body rises, leans forward, rocks sideways and squashes. */
  readonly bob: number;
  readonly lean: number;
  readonly roll: number;
  readonly squash: number;
}

interface Gait {
  /** Steps taken for the distance walked, against the plain walk. */
  readonly cadence: number;
  readonly stride: (phase: number, hurry: boolean, time: number) => Stride;
}

const STILL = { knee: 0, elbow: 0, bob: 0, lean: 0, roll: 0, squash: 0 };

/** Snaps to `steps` values a cycle, for animation drawn frame by frame. */
const stepped = (phase: number, steps: number): number =>
  (Math.floor((phase / (2 * Math.PI)) * steps) / steps) * 2 * Math.PI;

/** Each style's walk. */
export const GAITS: Readonly<Record<StyleId, Gait>> = {
  // Long legs take short swings and bend at the knee.
  lifelike: {
    cadence: 0.9,
    stride: (p, hurry) => ({
      ...STILL,
      legs: Math.sin(p) * (hurry ? 0.5 : 0.34),
      arms: Math.sin(p) * (hurry ? 0.45 : 0.26),
      knee: hurry ? 0.95 : 0.65,
      elbow: hurry ? 0.8 : 0.25,
      bob: Math.abs(Math.cos(p)) * 0.018,
      lean: hurry ? 0.07 : 0.02,
    }),
  },
  // Bouncy: big swings, squash on each footfall.
  comic: {
    cadence: 1,
    stride: (p, hurry) => ({
      ...STILL,
      legs: Math.sin(p) * (hurry ? 0.95 : 0.75),
      arms: Math.sin(p) * (hurry ? 1.1 : 0.85),
      bob: Math.abs(Math.cos(p)) * 0.11,
      lean: hurry ? 0.2 : 0.08,
      squash: Math.cos(2 * p) * -0.07,
    }),
  },
  // Four frames a cycle: two hops with a tilt.
  pixel: {
    cadence: 1,
    stride: (p) => {
      const frame = stepped(p, 4);
      return {
        ...STILL,
        legs: 0,
        arms: 0,
        bob: Math.abs(Math.sin(frame)) * 0.118,
        roll: Math.sin(frame) * 0.07,
      };
    },
  },
  // A glide under the robe, floating a little.
  storybook: {
    cadence: 0.7,
    stride: (p, hurry, time) => ({
      ...STILL,
      legs: Math.sin(p) * 0.22,
      arms: Math.sin(p) * 0.2,
      bob: 0.07 + Math.sin(time * 3) * 0.035,
      lean: hurry ? 0.14 : 0.07,
      roll: Math.sin(p) * 0.04,
    }),
  },
  // Redrawn eight times a second, never quite in the same place.
  sketch: {
    cadence: 1,
    stride: (p, _hurry, time) => {
      const jitter = Math.sin(Math.floor(time * 8) * 12.9898);
      const frame = stepped(p, 8);
      return {
        ...STILL,
        legs: Math.sin(frame) * 0.62,
        arms: Math.sin(frame) * 0.7,
        bob: Math.abs(Math.cos(frame)) * 0.04,
        roll: jitter * 0.045,
      };
    },
  },
  // Long, slow strides with the head down.
  noir: {
    cadence: 0.72,
    stride: (p, hurry) => ({
      ...STILL,
      legs: Math.sin(p) * (hurry ? 0.85 : 0.66),
      arms: Math.sin(p) * 0.22,
      bob: Math.abs(Math.cos(p)) * 0.012,
      lean: hurry ? 0.24 : 0.13,
    }),
  },
  // A card walked across a table: it rocks from corner to corner.
  papercraft: {
    cadence: 0.8,
    stride: (p, hurry) => ({
      ...STILL,
      legs: 0,
      arms: 0,
      bob: Math.abs(Math.sin(p)) * 0.09,
      roll: Math.sin(p) * (hurry ? 0.2 : 0.14),
    }),
  },
  // Skating: leaning into it, hardly lifting the feet.
  cyber: {
    cadence: 0.6,
    stride: (p, hurry, time) => ({
      ...STILL,
      legs: Math.sin(p) * 0.3,
      arms: -0.35 + Math.sin(p) * 0.15,
      bob: 0.04 + Math.sin(time * 9) * 0.008,
      lean: hurry ? 0.34 : 0.2,
    }),
  },
};

/** Puts a figure in the pose of a walk, or at rest when `stride` is missing. */
export function applyStride(
  figure: Figure,
  body: THREE.Object3D,
  stride: Stride | undefined,
  phase: number,
): void {
  const s = stride ?? { ...STILL, legs: 0, arms: 0 };
  for (const l of figure.limbs) {
    l.pivot.rotation.z = l.arm ? s.arms * l.sign : s.legs * l.sign;
    if (!l.joint) continue;
    // A leg bends while it comes forward; an arm stays a little crooked.
    l.joint.rotation.z = l.arm
      ? s.elbow * (stride ? 1 : 0)
      : -s.knee * Math.max(0, l.sign * Math.cos(phase));
  }
  body.position.y = s.bob;
  body.rotation.z = -s.lean;
  body.rotation.x = s.roll;
  const size = body.userData.size as THREE.Vector3 | undefined;
  body.scale.set(1 - s.squash / 2, 1 + s.squash, 1 - s.squash / 2);
  if (size) body.scale.multiply(size);
  // A card that faces the camera can only tilt on the screen.
  body.traverse((o) => {
    if (o instanceof THREE.Sprite && o.userData.figure) o.material.rotation = s.roll;
  });
}
