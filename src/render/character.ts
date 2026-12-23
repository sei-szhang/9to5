import * as THREE from "three";
import {
  lookParams,
  resolveLook,
  type LookParams,
  type PersonFace,
  type PersonLookInput,
} from "../core";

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
 * Procedural low-poly humanoid (doc 08 §7): 1.75 m tall, faces local +x, arms and legs pivot at
 * shoulders and hips, an accent arrow outline underneath.
 */
export class Character {
  readonly root = new THREE.Group();
  /** Everything but the accent ring; scaled by the look's height and size. */
  private readonly body = new THREE.Group();
  private readonly torso: THREE.Mesh;
  private readonly limbs: { pivot: THREE.Group; sign: number; arm: boolean }[] = [];
  private time = 0;

  constructor(look: PersonLookInput | undefined, accentColor: string) {
    const params = lookParams(resolveLook(look));
    this.body.scale.set(params.scaleXZ, params.scaleY, params.scaleXZ);
    this.root.add(this.body);
    const body = new THREE.MeshLambertMaterial({ color: params.clothingColor });
    const skin = new THREE.MeshLambertMaterial({ color: params.skinColor });
    const lower = new THREE.MeshLambertMaterial({ color: params.bottomColor });
    this.torso = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.6, 0.44), body);
    this.torso.position.y = 1.15;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), skin);
    head.position.y = 1.6;
    this.body.add(this.torso, head);
    this.addFace(head, params.face);
    if (params.hasHair) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshLambertMaterial({ color: params.hairColor }),
      );
      cap.position.set(-0.02, 1.61, 0);
      cap.rotation.z = 0.12;
      cap.name = "hair";
      this.body.add(cap);
    }
    this.addClothes(params, body, skin, lower);
    this.root.traverse((o) => {
      o.castShadow = true;
    });
    this.root.add(facingArrow(accentColor));
  }

  /**
   * Repaints the arrow under them, with a white rim around it so that even the neutral grey shows
   * on a grey floor (SCR-977).
   */
  setAccent(color: string): void {
    if (!this.root.getObjectByName("arrow-rim")) this.root.add(arrowRim());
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
    for (const l of this.limbs) l.pivot.rotation.z = swing * l.sign * (l.arm ? 0.8 : 1);
    const breathe = 1 + Math.sin(this.time * 2 * Math.PI * 0.25) * 0.015;
    this.torso.scale.set(1, moving ? 1 : breathe, 1);
    this.torso.position.y = 1.15 + (moving ? Math.abs(Math.cos(pose.phase)) * 0.03 : 0);
  }

  /** Frees GPU resources. */
  dispose(): void {
    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh) disposeMesh(o as THREE.Mesh);
    });
  }

  /** A small eyes-and-mouth decal on the front (+x) of the head. */
  private addFace(head: THREE.Mesh, face: PersonFace): void {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const g = canvas.getContext("2d");
    if (!g) return;
    g.strokeStyle = g.fillStyle = "#2b2f36";
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath();
    g.arc(21, 25, 4, 0, Math.PI * 2);
    g.arc(43, 25, 4, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    if (face === "happy") g.arc(32, 38, 12, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (face === "sad") g.arc(32, 54, 12, 1.15 * Math.PI, 1.85 * Math.PI);
    else {
      g.moveTo(22, 47);
      g.lineTo(42, 47);
    }
    g.stroke();
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.2),
      new THREE.MeshBasicMaterial({ map, transparent: true }),
    );
    decal.name = `face-${face}`;
    decal.rotation.y = Math.PI / 2;
    decal.position.set(0.128, 0, 0);
    head.add(decal);
  }

  /** Arms and legs, dressed for the look's top and bottom, and what each top adds (SCR-850). */
  private addClothes(
    look: LookParams,
    cloth: THREE.Material,
    skin: THREE.Material,
    lower: THREE.Material,
  ): void {
    const dress = look.top === "dress";
    const sleeve = SLEEVE_M[look.top];
    // What covers each leg: trousers or shorts; a skirt or dress leaves the legs bare.
    const trouser = dress
      ? 0
      : look.bottom === "pants"
        ? 0.85
        : look.bottom === "shorts"
          ? 0.38
          : 0;
    for (const side of [-1, 1]) {
      this.addLimb([0, 0.85, side * 0.11], side, false, [0.12, 0.14], 0.85, trouser, lower, skin);
      this.addLimb([0, 1.42, side * 0.28], -side, true, [0.1, 0.1], 0.62, sleeve, cloth, skin);
    }
    if (dress) this.addSkirt(0.36, cloth, "dress");
    else if (look.bottom === "skirt") this.addSkirt(0.36, lower, "skirt");
    else if (look.bottom === "long-skirt") this.addSkirt(0.68, lower, "long-skirt");
    if (look.top === "suit") this.addSuitFront();
    if (look.top === "hoodie") this.addHood(cloth);
  }

  /**
   * A limb that swings from `pivotAt`: `covered` metres of clothing from the top, bare skin for
   * the rest.
   */
  private addLimb(
    pivotAt: [number, number, number],
    sign: number,
    arm: boolean,
    [w, d]: [number, number],
    length: number,
    covered: number,
    cloth: THREE.Material,
    skin: THREE.Material,
  ): void {
    const pivot = new THREE.Group();
    pivot.position.set(...pivotAt);
    const piece = (from: number, to: number, material: THREE.Material, grow: number): void => {
      if (to - from <= 0) return;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w + grow, to - from, d + grow), material);
      mesh.position.y = -(from + to) / 2;
      pivot.add(mesh);
    };
    piece(0, covered, cloth, 0);
    // Skin is a touch thinner than the cloth, so a sleeve or trouser leg has an edge.
    piece(covered, length, skin, covered > 0 ? -0.015 : -0.01);
    this.body.add(pivot);
    this.limbs.push({ pivot, sign, arm });
  }

  /** A flared skirt from the hips down, `length` metres long. */
  private addSkirt(length: number, material: THREE.Material, name: string): void {
    const geometry = new THREE.CylinderGeometry(0.19, 0.22 + length * 0.12, length, 12);
    const skirt = new THREE.Mesh(geometry, material);
    skirt.position.y = 0.9 - length / 2;
    skirt.scale.set(0.85, 1, 1.15);
    skirt.name = name;
    this.body.add(skirt);
  }

  /** A white shirt front and a dark tie on the torso. */
  private addSuitFront(): void {
    const panel = (width: number, height: number, color: string, x: number, y: number): void => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshLambertMaterial({ color }),
      );
      mesh.rotation.y = Math.PI / 2;
      mesh.position.set(x, y, 0);
      mesh.name = "suit";
      this.torso.add(mesh);
    };
    panel(0.14, 0.36, "#ffffff", 0.132, 0.12);
    panel(0.045, 0.3, "#7a1f2b", 0.134, 0.11);
  }

  /** A hood folded down behind the neck. */
  private addHood(material: THREE.Material): void {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.3), material);
    hood.position.set(-0.15, 0.22, 0);
    hood.name = "hood";
    this.torso.add(hood);
  }
}

/** How much of each arm a top covers (the arm is 0.62 m). */
const SLEEVE_M: Readonly<Record<LookParams["top"], number>> = {
  "t-shirt": 0.22,
  "long-shirt": 0.62,
  suit: 0.62,
  hoodie: 0.62,
  sleeveless: 0,
  dress: 0.16,
};

function disposeMesh(mesh: THREE.Mesh): void {
  mesh.geometry.dispose();
  const mats: THREE.Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats) {
    // The face is a canvas texture, which the material does not free by itself.
    if ("map" in m && m.map instanceof THREE.Texture) m.map.dispose();
    m.dispose();
  }
}
