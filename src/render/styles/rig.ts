/** What the styles' own figures share: moods, the mouth, limbs and sprites. */
import * as THREE from "three";
import type { LookParams, Mood } from "../../core";
import { box, type Figure, type Limb, type Pieces } from "../figure";

/** A small, steady number from a look, to vary dress and hair. */
export function lookHash(look: LookParams): number {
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

/** A mouth of three short bars at the front of a head that faces local +x. */
export function addMouth(
  pieces: Pieces,
  mood: Mood | undefined,
  at: { readonly x: number; readonly y: number },
  color = "#7a1f24",
): void {
  const smile = SMILE[mood ?? "neutral"];
  for (const step of [-1, 0, 1])
    pieces.add(box(0.012, 0.014, 0.034), color, {
      at: [at.x - Math.abs(step) * 0.008, at.y - (step === 0 ? smile : 0), step * 0.03],
    });
}

/** The shape of a figure's body, for the limbs to hang from. */
export interface Rig {
  readonly material: THREE.Material;
  readonly torso: Pieces;
  readonly head: (mood: Mood | undefined) => Pieces;
  readonly arm: () => Pieces;
  readonly leg: () => Pieces;
  readonly hip: { readonly y: number; readonly z: number };
  readonly shoulder: { readonly y: number; readonly z: number };
  /** Radians the arms hang away from the body. */
  readonly spread: number;
  /** Things that do not move with the limbs. */
  readonly extras?: readonly THREE.Object3D[];
}

/** A figure with a breathing torso, two arms, two legs and a face that can change. */
export function rigged(rig: Rig, mood: Mood | undefined): Figure {
  const torso = rig.torso.mesh(rig.material, "torso", rig.hip.y);
  const headMesh = (next: Mood | undefined): THREE.Mesh =>
    rig.head(next).mesh(rig.material, "head");
  const head = headMesh(mood);
  const limbs: Limb[] = [];
  for (const side of [-1, 1]) {
    for (const arm of [false, true]) {
      const joint = arm ? rig.shoulder : rig.hip;
      const pivot = new THREE.Group();
      pivot.position.set(0, joint.y, side * joint.z);
      if (arm) pivot.rotation.x = -side * rig.spread;
      pivot.add((arm ? rig.arm() : rig.leg()).mesh(rig.material, arm ? "arm" : "leg"));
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
  const parts = [torso, head, ...(rig.extras ?? []), ...limbs.map((l) => l.pivot)];
  return { parts, torso, limbs, setMood };
}

/** A figure drawn on a card that always faces the camera. It bobs as it walks. */
export function spriteFigure(
  paint: (mood: Mood | undefined) => THREE.Texture,
  size: { readonly width: number; readonly height: number },
  mood: Mood | undefined,
): Figure {
  const material = new THREE.SpriteMaterial({ map: paint(mood), alphaTest: 0.5 });
  const sprite = new THREE.Sprite(material);
  sprite.center.set(0.5, 0);
  sprite.scale.set(size.width, size.height, 1);
  sprite.userData.figure = true;
  const torso = new THREE.Group();
  torso.name = "torso";
  torso.userData.restY = 0;
  torso.add(sprite);
  let shown = mood;
  const setMood = (next: Mood): void => {
    if (next === shown) return;
    shown = next;
    material.map?.dispose();
    material.map = paint(next);
  };
  return { parts: [torso], torso, limbs: [], setMood };
}
