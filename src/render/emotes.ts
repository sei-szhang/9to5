/**
 * How each emote looks (SCR-2660), on any style's figure: arms, legs and head where the figure has
 * them, and the whole body for the ones drawn on a card.
 */
import * as THREE from "three";
import { EMOTES, type EmoteId } from "../core";
import type { Figure, Limb } from "./figure";

/**
 * An arm: swung forward and out to the side from hanging, turned across the body, and bent at the
 * elbow, forward or (`fold`) sideways. Radians.
 */
interface Arm {
  readonly forward: number;
  readonly out: number;
  readonly elbow: number;
  readonly cross: number;
  readonly fold: number;
}

/** One moment of an emote. Angles in radians, lengths in meters; left out means at rest. */
export interface EmotePose {
  readonly right?: Arm;
  readonly left?: Arm;
  /** The upper body tipped forward at the hips. */
  readonly bow?: number;
  /** The head tipped down, turned and tilted. */
  readonly nod?: number;
  readonly turnHead?: number;
  readonly tilt?: number;
  /** The whole body: raised, rocked sideways, leaned forward, turned around and squashed. */
  readonly bob?: number;
  readonly roll?: number;
  readonly lean?: number;
  readonly turn?: number;
  readonly squash?: number;
  /** Feet apart and together, for the jumping ones. */
  readonly legs?: number;
}

const arm = (forward: number, out = 0, elbow = 0, cross = 0, fold = 0): Arm => ({
  forward,
  out,
  elbow,
  cross,
  fold,
});
const wave = (t: number, times: number): number => Math.sin(t * times * 2 * Math.PI);

/** Each emote's pose at `t`, 0 to 1 through it. */
const POSES: Readonly<Record<EmoteId, (t: number) => EmotePose>> = {
  bow: () => ({
    bow: 0.85,
    nod: 0.25,
    right: arm(0.2),
    left: arm(0.2),
    squash: 0.04,
  }),
  wave: (t) => ({
    right: arm(0.15, 2.35 + wave(t, 3) * 0.35, 0.35),
    tilt: 0.12,
    roll: wave(t, 1.5) * 0.04,
  }),
  clap: (t) => {
    const apart = Math.abs(wave(t, 2.5));
    const side = arm(0.85, 0, 1.05, 0.46 - apart * 0.4);
    return { right: side, left: side, bob: apart * 0.025, nod: -0.08 };
  },
  facepalm: (t) => ({
    right: arm(1.35, 0.7, 2.3),
    nod: 0.42,
    turnHead: wave(t, 1.5) * 0.08,
    lean: 0.06,
    squash: 0.05,
  }),
  dance: (t) => {
    const beat = wave(t, 4);
    return {
      right: arm(0.35, beat > 0 ? 2.4 : 0.9, 0.5),
      left: arm(0.35, beat > 0 ? 0.9 : 2.4, 0.5),
      bob: Math.abs(wave(t, 4)) * 0.11,
      roll: beat * 0.12,
      turn: wave(t, 1) * 0.6,
      legs: beat * 0.18,
    };
  },
  cheer: (t) => {
    const up = arm(0.2, 2.6 + wave(t, 4) * 0.15, 0.2);
    return { right: up, left: up, bob: Math.abs(wave(t, 2)) * 0.2, nod: -0.2 };
  },
  shrug: () => {
    const open = arm(0.35, 0.45, 1.35, -0.55);
    return { right: open, left: open, tilt: 0.25, bob: 0.015, squash: -0.03 };
  },
  nod: (t) => ({ nod: 0.18 + wave(t, 2.5) * 0.22, bob: Math.abs(wave(t, 2.5)) * 0.015 }),
  point: () => ({ right: arm(1.55, 0.05), turnHead: -0.08, lean: 0.07 }),
  salute: () => ({ right: arm(0.25, 1.65, 0, 0, -2.6), squash: -0.03 }),
  think: (t) => ({
    right: arm(0.9, 0.9, 2.05),
    left: arm(0.35, -0.45, 1.35),
    tilt: 0.16,
    nod: -0.1 + wave(t, 1) * 0.06,
    roll: wave(t, 1) * 0.03,
  }),
  spin: (t) => ({
    turn: t * 2 * Math.PI,
    right: arm(0.1, 1.2),
    left: arm(0.1, 1.2),
    bob: Math.sin(t * Math.PI) * 0.08,
  }),
  stretch: (t) => {
    const up = arm(2.9, 0.35 + wave(t, 1) * 0.1);
    return {
      right: up,
      left: up,
      bow: -0.14,
      nod: -0.3,
      roll: wave(t, 1) * 0.09,
      squash: -0.05,
    };
  },
};

/** Seconds to get into a pose and out of it again. */
const BLEND_S = 0.2;

/** A part as it was built, to put back before each frame. */
interface Rest {
  readonly object: THREE.Object3D;
  readonly position: THREE.Vector3;
  readonly quaternion: THREE.Quaternion;
}

const restOf = (object: THREE.Object3D): Rest => ({
  object,
  position: object.position.clone(),
  quaternion: object.quaternion.clone(),
});

const ACROSS = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);
const AHEAD = new THREE.Vector3(1, 0, 0);

/** Turns a part of the figure about a point of the body. */
function swing(part: THREE.Object3D, about: number, axis: THREE.Vector3, angle: number): void {
  if (angle === 0) return;
  const q = new THREE.Quaternion().setFromAxisAngle(axis, angle);
  const pivot = new THREE.Vector3(0, about, 0);
  part.position.sub(pivot).applyQuaternion(q).add(pivot);
  part.quaternion.premultiply(q);
}

const mix = (a: number, b: number, w: number): number => a + (b - a) * w;

/** Where the head joins the body: the bottom of its mesh. */
function neckOf(head: THREE.Object3D | undefined): number {
  if (!(head instanceof THREE.Mesh)) return 0;
  const geometry = (head as THREE.Mesh).geometry;
  geometry.computeBoundingBox();
  return head.position.y + (geometry.boundingBox?.min.y ?? 0) * head.scale.y;
}

/**
 * Plays emotes on one figure. Each frame: {@link Emoter.reset}, then the walk, then
 * {@link Emoter.apply}.
 */
export class Emoter {
  private current: { readonly id: EmoteId; time: number } | undefined;
  private readonly rest: readonly Rest[];
  private readonly head: THREE.Object3D | undefined;
  private readonly hip: number;
  private readonly neck: number;

  constructor(
    private readonly figure: Figure,
    private readonly body: THREE.Object3D,
  ) {
    const pivots = figure.limbs.flatMap((l) => (l.joint ? [l.pivot, l.joint] : [l.pivot]));
    this.rest = [...new Set([...figure.parts, ...pivots])].map(restOf);
    this.head = figure.parts.find((p) => p.name === "head");
    this.hip = figure.limbs.find((l) => !l.arm)?.pivot.position.y ?? 0;
    this.neck = neckOf(this.head);
  }

  /** What is being played, if anything. */
  get playing(): EmoteId | undefined {
    return this.current?.id;
  }

  /** Starts an emote in place of any under way. */
  start(id: EmoteId): void {
    this.current = { id, time: 0 };
  }

  stop(): void {
    this.current = undefined;
  }

  /** Puts the parts back where they were built. */
  reset(): void {
    for (const r of this.rest) {
      r.object.position.copy(r.position);
      r.object.quaternion.copy(r.quaternion);
    }
    this.body.rotation.y = 0;
  }

  /** Moves the clock on and poses the figure over whatever it was doing. */
  apply(dt: number): void {
    const now = this.current;
    if (!now) return;
    now.time += dt;
    const { seconds } = EMOTES[now.id];
    if (now.time >= seconds) {
      this.current = undefined;
      return;
    }
    const weight = Math.min(1, now.time / BLEND_S, (seconds - now.time) / BLEND_S);
    const pose = POSES[now.id](now.time / seconds);
    this.poseLimbs(pose, weight);
    this.poseUpper(pose, weight);
    this.poseBody(pose, weight);
  }

  private poseLimbs(pose: EmotePose, w: number): void {
    for (const l of this.figure.limbs) {
      if (!l.arm) {
        l.pivot.rotation.z += (pose.legs ?? 0) * l.sign * w;
        continue;
      }
      // An arm's sign is against its side: +z is the figure's right.
      const side = -l.sign;
      const to = side > 0 ? pose.right : pose.left;
      if (to) this.poseArm(l, side, to, w);
    }
  }

  private poseArm(l: Limb, side: number, to: Arm, w: number): void {
    // An arm without an elbow reaches halfway there from the shoulder.
    const forward = to.forward + (l.joint ? 0 : to.elbow * 0.5);
    const out = to.out + (l.joint ? 0 : -to.fold * 0.2);
    l.pivot.rotation.z = mix(l.pivot.rotation.z, forward, w);
    l.pivot.rotation.x = mix(l.pivot.rotation.x, -side * out, w);
    l.pivot.rotation.y = side * to.cross * w;
    if (!l.joint) return;
    l.joint.rotation.z = mix(l.joint.rotation.z, to.elbow, w);
    l.joint.rotation.x = side * to.fold * w;
  }

  /** The head, then everything above the hips. */
  private poseUpper(pose: EmotePose, w: number): void {
    const head = this.head;
    if (head) {
      swing(head, this.neck, ACROSS, -(pose.nod ?? 0) * w);
      swing(head, this.neck, AHEAD, (pose.tilt ?? 0) * w);
      swing(head, this.neck, UP, (pose.turnHead ?? 0) * w);
    }
    const bow = (pose.bow ?? 0) * w;
    if (bow === 0 || this.hip === 0) return;
    const legs = new Set<THREE.Object3D>(
      this.figure.limbs.filter((l) => !l.arm).map((l) => l.pivot),
    );
    // Joints hang from their limbs, which carry them.
    const carried = new Set<THREE.Object3D | undefined>(this.figure.limbs.map((l) => l.joint));
    for (const r of this.rest)
      if (!legs.has(r.object) && !carried.has(r.object)) swing(r.object, this.hip, ACROSS, -bow);
  }

  private poseBody(pose: EmotePose, w: number): void {
    const body = this.body;
    body.position.y += (pose.bob ?? 0) * w;
    body.rotation.x += (pose.roll ?? 0) * w;
    body.rotation.z -= (pose.lean ?? 0) * w;
    body.rotation.y = (pose.turn ?? 0) * w;
    // A card has no hips to bend: it ducks instead, and turns by narrowing.
    const card = this.figure.limbs.length === 0;
    const squash = ((pose.squash ?? 0) + (card ? (pose.bow ?? 0) * 0.25 : 0)) * w;
    body.scale.y *= 1 - squash;
    if (!card) return;
    body.scale.x *= Math.max(0.1, Math.abs(Math.cos(body.rotation.y)));
    body.traverse((o) => {
      if (o instanceof THREE.Sprite && o.userData.figure)
        o.material.rotation = body.rotation.x + (pose.tilt ?? 0) * w * 0.5;
    });
  }
}
