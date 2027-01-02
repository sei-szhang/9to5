import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { skin, styleId } from "./styles/current";
import { applyStride, GAITS } from "./styles/gait";
import { buildLifelikeFigure } from "./styles/lifelike-figure";
import * as THREE from "three";
import {
  lookParams,
  resolveLook,
  type EmoteId,
  type Mood,
  type PersonLookInput,
  type StyleId,
} from "../core";
import { Emoter } from "./emotes";
import { buildComicFigure } from "./styles/comic-figure";
import { buildPixelFigure } from "./styles/pixel-figure";
import { buildStorybookFigure } from "./styles/storybook-figure";
import { buildSketchFigure } from "./styles/sketch-figure";
import { buildNoirFigure } from "./styles/noir-figure";
import { buildPaperFigure } from "./styles/paper-figure";
import { buildCyberFigure } from "./styles/cyber-figure";
import { styledMarker } from "./styles/markers";
import type { Figure } from "./figure";

/**
 * How the player's own body stands under their eyes in first person: a little back, and lower, so
 * that shoulders and raised hands do not fill the view.
 */
const OWN_VIEW = { backM: 0.14, height: 0.8 };

/** Animation input of a character (mirrors sim snapshots without depending on `sim`). */
export interface CharacterPose {
  readonly state: "idle" | "walk" | "hurry";
  readonly phase: number;
}

/** The styles that draw a person on a card, which has no body to look down at. */
const CARD_STYLES: ReadonlySet<StyleId> = new Set<StyleId>(["pixel", "papercraft"]);

/** The style of the player's figure as its own eyes see it in first person (SCR-2661). */
export function ownViewStyle(style: StyleId): StyleId {
  return CARD_STYLES.has(style) ? "lifelike" : style;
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
const ARROW_OPACITY = 0.75;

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
const FIGURES: Readonly<Record<StyleId, typeof buildLifelikeFigure>> = {
  lifelike: buildLifelikeFigure,
  comic: buildComicFigure,
  pixel: buildPixelFigure,
  storybook: buildStorybookFigure,
  sketch: buildSketchFigure,
  noir: buildNoirFigure,
  papercraft: buildPaperFigure,
  cyber: buildCyberFigure,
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
  return styledMarker(marker, color, player) ?? ringMarker(color, player);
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
  private readonly style: StyleId;
  /** How tall the look is, against the plain figure. */
  private readonly height: number;
  private readonly figure: Figure;
  private time = 0;
  private readonly emoter: Emoter;
  /** The player's own figure: walking away ends an emote. */
  private readonly player: boolean;

  /** `mood` is the player's face; NPCs keep their own. `style` defaults to the one in use. */
  constructor(
    look: PersonLookInput | undefined,
    accentColor: string,
    mood?: Mood,
    style: StyleId = styleId(),
  ) {
    this.style = style;
    const params = lookParams(resolveLook(look));
    this.body.scale.set(params.scaleXZ, params.scaleY, params.scaleXZ);
    this.body.userData.size = this.body.scale.clone();
    this.height = params.scaleY;
    this.figure = FIGURES[this.style](params, mood);
    this.body.add(...this.figure.parts);
    this.body.add(tapTarget());
    this.root.add(this.body);
    this.root.traverse((o) => {
      o.castShadow = true;
    });
    this.player = mood !== undefined;
    this.emoter = new Emoter(this.figure, this.body);
    this.root.add(floorMarker(accentColor, this.player));
  }

  /** Makes an emote (SCR-2660). A dance under way is not cut off by a clap. */
  emote(id: EmoteId): void {
    if (id === "clap" && this.emoter.playing === "dance") return;
    this.emoter.start(id);
  }

  /** The emote being made, if any. */
  get emoting(): EmoteId | undefined {
    return this.emoter.playing;
  }

  /**
   * The player's figure as its own eyes see it in first person (SCR-2661): no head or marker, and
   * out of the way of the view ahead.
   */
  setOwnView(on: boolean): void {
    const head = this.figure.parts.find((p) => p.name === "head");
    if (head) head.visible = !on;
    const marker = this.root.getObjectByName("facing-arrow");
    if (marker) marker.visible = !on;
    this.body.position.x = on ? -OWN_VIEW.backM : 0;
    const size = this.body.userData.size as THREE.Vector3;
    size.y = this.height * (on ? OWN_VIEW.height : 1);
    this.body.scale.copy(size);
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
    if (moving && this.player) this.emoter.stop();
    this.emoter.reset();
    const gait = GAITS[this.style];
    const phase = pose.phase * gait.cadence;
    const stride = moving ? gait.stride(phase, pose.state === "hurry", this.time) : undefined;
    applyStride(this.figure, this.body, stride, phase);
    const breathe = 1 + Math.sin(this.time * 2 * Math.PI * 0.25) * 0.015;
    const torso = this.figure.torso;
    torso.scale.set(1, moving ? 1 : breathe, 1);
    torso.position.y = torso.userData.restY as number;
    this.emoter.apply(dt);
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
