import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { skin, styleId } from "./styles/current";
import { buildLifelikeFigure } from "./styles/lifelike-figure";
import * as THREE from "three";
import { lookParams, resolveLook, type Mood, type PersonLookInput, type StyleId } from "../core";
import { buildComicFigure } from "./styles/comic-figure";
import { buildPixelFigure } from "./styles/pixel-figure";
import { buildStorybookFigure } from "./styles/storybook-figure";
import { buildSketchFigure } from "./styles/sketch-figure";
import { buildNoirFigure } from "./styles/noir-figure";
import { buildPaperFigure } from "./styles/paper-figure";
import { buildCyberFigure } from "./styles/cyber-figure";
import { styledMarker } from "./styles/markers";
import { buildFigure, type Figure } from "./figure";

/** Animation input of a character (mirrors sim snapshots without depending on `sim`). */
export interface CharacterPose {
  readonly state: "idle" | "walk" | "hurry";
  readonly phase: number;
}

/** A white edge under the facing arrow, reaching a little past both sides of its outline. */
function arrowRim(): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0.67, 0);
  shape.lineTo(-0.405, 0.448);
  shape.lineTo(-0.19, 0);
  shape.lineTo(-0.405, -0.448);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(0.4, 0);
  hole.lineTo(-0.235, 0.263);
  hole.lineTo(-0.065, 0);
  hole.lineTo(-0.235, -0.263);
  hole.closePath();
  shape.holes.push(hole);
  const rim = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({
      color: "#FFFFFF",
      side: THREE.DoubleSide,
      transparent: true,
      opacity: ARROW_OPACITY,
      depthWrite: false,
    }),
  );
  rim.name = "arrow-rim";
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.017;
  rim.renderOrder = -1;
  return rim;
}

/** The arrow lets what is under it show through. */
export const ARROW_OPACITY = 0.75;

/**
 * The outline of a flat navigation arrow on the floor under a person, pointing where they face (+x). It reaches
 * past the body on every side, so the tip and both tails stay visible from above.
 */
function facingArrow(color: string): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0.6, 0);
  shape.lineTo(-0.36, 0.4);
  shape.lineTo(-0.16, 0);
  shape.lineTo(-0.36, -0.4);
  shape.closePath();
  // Only the border: the same arrow, smaller, is cut out of the middle.
  const hole = new THREE.Path();
  hole.moveTo(0.45, 0);
  hole.lineTo(-0.26, 0.296);
  hole.lineTo(-0.09, 0);
  hole.lineTo(-0.26, -0.296);
  hole.closePath();
  shape.holes.push(hole);
  const arrow = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: ARROW_OPACITY,
      depthWrite: false,
    }),
  );
  arrow.name = "facing-arrow";
  arrow.rotation.x = -Math.PI / 2;
  arrow.position.y = 0.02;
  return arrow;
}

/**
 * An unseen column around a person, so a tap between their legs or beside a slim figure is still
 * a tap on them, whatever the style draws.
 */
function tapTarget(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 1.7, 8).translate(0, 0.85, 0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  mesh.name = "tap-target";
  return mesh;
}

/** Each style's way of building a person. */
const FIGURES: Readonly<Record<StyleId, typeof buildFigure>> = {
  lifelike: buildLifelikeFigure,
  comic: buildComicFigure,
  pixel: buildPixelFigure,
  storybook: buildStorybookFigure,
  sketch: buildSketchFigure,
  noir: buildNoirFigure,
  papercraft: buildPaperFigure,
  cyber: buildCyberFigure,
  toybox: buildFigure,
};

/** A filled, black-edged wedge ahead of a person; the player also stands in a ring. */
function wedgeMarker(color: string, player: boolean): THREE.Mesh {
  const tip = (grow: number): THREE.ShapeGeometry =>
    new THREE.ShapeGeometry(
      new THREE.Shape([
        new THREE.Vector2(0.74 + grow, 0),
        new THREE.Vector2(0.3 - grow, 0.3 + grow),
        new THREE.Vector2(0.3 - grow, -0.3 - grow),
      ]),
    );
  const flat = (geometry: THREE.BufferGeometry, tint: string): THREE.Mesh =>
    new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color: tint, side: THREE.DoubleSide, depthWrite: false }),
    );
  const wedge = player
    ? mergeGeometries(
        [tip(0), new THREE.RingGeometry(0.38, 0.45, 40).toNonIndexed()].map((g) =>
          g.index ? g.toNonIndexed() : g,
        ),
      )
    : tip(0);
  const mesh = flat(wedge, color);
  const edge = flat(tip(0.05), "#111111");
  edge.position.z = -0.003;
  edge.renderOrder = -1;
  mesh.add(edge);
  mesh.name = "facing-arrow";
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.022;
  return mesh;
}

/** A stepped arrow of square blocks. */
function blockMarker(color: string, player: boolean): THREE.Mesh {
  const size = 0.11;
  const block = (col: number, row: number): THREE.BufferGeometry =>
    new THREE.PlaneGeometry(size, size).translate(col * size, row * size, 0);
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i <= 3; i += 1)
    for (let row = -i; row <= i; row += 1) parts.push(block(6 - i, row));
  if (player) for (let col = -4; col <= 2; col += 1) parts.push(block(col, -4), block(col, 4));
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, depthWrite: false }),
  );
  mesh.name = "facing-arrow";
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.022;
  return mesh;
}

/** A circle of runes: two thin rings with marks between them. */
function runeMarker(color: string, player: boolean): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [
    new THREE.RingGeometry(0.58, 0.61, 48),
    new THREE.RingGeometry(0.43, 0.45, 48),
  ];
  for (let i = 0; i < 12; i += 1) {
    const rune = new THREE.RingGeometry(0.012, 0.045, 4).translate(0.52, 0, 0);
    parts.push(rune.rotateZ((i * Math.PI) / 6));
  }
  if (player) parts.push(new THREE.RingGeometry(0, 0.11, 3).translate(0.73, 0, 0));
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: player ? 0.95 : 0.55,
      depthWrite: false,
    }),
  );
  mesh.name = "facing-arrow";
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.022;
  return mesh;
}

/** The style's marker on the floor under a person. */
function floorMarker(color: string, player: boolean): THREE.Mesh {
  const marker = skin().marker;
  if (marker === "ring") return ringMarker(color, player);
  if (marker === "wedge") return wedgeMarker(color, player);
  if (marker === "blocks") return blockMarker(color, player);
  if (marker === "rune") return runeMarker(color, player);
  return styledMarker(marker, color, player) ?? facingArrow(color);
}

/**
 * A thin ring with a brighter arc ahead. A coworker's is faint; the player's is solid, with a
 * point ahead, so their facing reads from the default camera.
 */
function ringMarker(color: string, player: boolean): THREE.Mesh {
  const ring = new THREE.RingGeometry(0.4, player ? 0.44 : 0.425, 48);
  const arc = new THREE.RingGeometry(0.47, 0.53, 16, 1, -0.45, 0.9);
  const parts: THREE.BufferGeometry[] = [ring, arc];
  if (player) {
    const tip = new THREE.Shape([
      new THREE.Vector2(0.72, 0),
      new THREE.Vector2(0.57, 0.11),
      new THREE.Vector2(0.57, -0.11),
    ]);
    parts.push(new THREE.ShapeGeometry(tip));
  }
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: player ? 0.95 : 0.6,
      depthWrite: false,
    }),
  );
  mesh.name = "facing-arrow";
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  return mesh;
}

/**
 * A person on the floor (doc 07 §3): about 1.75 m tall, faces local +x, arms and legs pivot at
 * shoulders and hips, an accent arrow outline underneath.
 */
export class Character {
  readonly root = new THREE.Group();
  /** Everything but the accent ring; scaled by the look's height and size. */
  private readonly body = new THREE.Group();
  private readonly figure: Figure;
  private time = 0;

  /** `mood` is the player's face; NPCs keep their own. */
  constructor(look: PersonLookInput | undefined, accentColor: string, mood?: Mood) {
    const params = lookParams(resolveLook(look));
    this.body.scale.set(params.scaleXZ, params.scaleY, params.scaleXZ);
    this.figure = FIGURES[styleId()](params, mood);
    this.body.add(...this.figure.parts);
    this.body.add(tapTarget());
    this.root.add(this.body);
    this.root.traverse((o) => {
      o.castShadow = true;
    });
    this.root.add(floorMarker(accentColor, mood !== undefined));
  }

  setMood(mood: Mood): void {
    this.figure.setMood(mood);
  }

  /**
   * Repaints the arrow under them, with a white rim around it so that even the neutral grey shows
   * on a grey floor (SCR-977).
   */
  setAccent(color: string): void {
    if (skin().marker === "arrow" && !this.root.getObjectByName("arrow-rim"))
      this.root.add(arrowRim());
    const arrow = this.root.getObjectByName("facing-arrow") as THREE.Mesh | undefined;
    (arrow?.material as THREE.MeshBasicMaterial | undefined)?.color.set(color);
  }

  /** Places the character and plays its animation (walk phase comes from distance walked). */
  update(x: number, y: number, z: number, facing: number, pose: CharacterPose, dt: number): void {
    this.time += dt;
    this.root.position.set(x, y, z);
    this.root.rotation.y = -facing;
    const moving = pose.state !== "idle";
    const swing = moving ? Math.sin(pose.phase) * (pose.state === "hurry" ? 0.75 : 0.55) : 0;
    for (const l of this.figure.limbs) l.pivot.rotation.z = swing * l.sign * (l.arm ? 0.8 : 1);
    const breathe = 1 + Math.sin(this.time * 2 * Math.PI * 0.25) * 0.015;
    const torso = this.figure.torso;
    torso.scale.set(1, moving ? 1 : breathe, 1);
    // The torso's origin is at the hips, where its rest height is.
    torso.position.y =
      (torso.userData.restY as number) + (moving ? Math.abs(Math.cos(pose.phase)) * 0.03 : 0);
  }

  /** Frees GPU resources. */
  dispose(): void {
    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh) disposeMesh(o as THREE.Mesh);
      else if (o instanceof THREE.Sprite) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
  }
}

function disposeMesh(mesh: THREE.Mesh): void {
  mesh.geometry.dispose();
  const mats: THREE.Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats) m.dispose();
}
