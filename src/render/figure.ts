/**
 * What the styles' figures are made of (doc 07 §3). Everything that moves together is merged into
 * one mesh with vertex colors, so a figure costs few draw calls whatever it wears.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Mood } from "../core";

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
  /** The knee or elbow, where the figure has one. */
  readonly joint?: THREE.Object3D;
}

/** A built figure: `torso` breathes and bobs, the limbs swing. */
export interface Figure {
  readonly parts: readonly THREE.Object3D[];
  readonly torso: THREE.Object3D;
  /** Redraws the player's face; an NPC's stays as built. */
  setMood(mood: Mood): void;
  readonly limbs: readonly Limb[];
}
