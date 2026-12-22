import * as THREE from "three";
import { lookParams, resolveLook, type PersonFace, type PersonLookInput } from "../core";

/** Animation input of a character (mirrors sim snapshots without depending on `sim`). */
export interface CharacterPose {
  readonly state: "idle" | "walk" | "hurry";
  readonly phase: number;
}

/**
 * A flat navigation arrow on the floor under a person, pointing where they face (+x). It reaches
 * past the body on every side, so the tip and both tails stay visible from above.
 */
function facingArrow(color: string): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0.6, 0);
  shape.lineTo(-0.36, 0.4);
  shape.lineTo(-0.16, 0);
  shape.lineTo(-0.36, -0.4);
  shape.closePath();
  const arrow = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
  );
  arrow.name = "facing-arrow";
  arrow.rotation.x = -Math.PI / 2;
  arrow.position.y = 0.02;
  return arrow;
}

/**
 * Procedural low-poly humanoid (doc 08 §7): 1.75 m tall, faces local +x, arms and legs pivot at
 * shoulders and hips, an accent arrow underneath.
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
    const dark = new THREE.MeshLambertMaterial({ color: "#2b2f36" });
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
    for (const side of [-1, 1]) {
      this.addLimb(
        new THREE.BoxGeometry(0.12, 0.85, 0.14),
        dark,
        [0, 0.85, side * 0.11],
        side,
        false,
      );
      this.addLimb(
        new THREE.BoxGeometry(0.1, 0.62, 0.1),
        body,
        [0, 1.42, side * 0.28],
        -side,
        true,
      );
    }
    this.root.add(facingArrow(accentColor));
    this.root.traverse((o) => {
      o.castShadow = true;
    });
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

  private addLimb(
    geometry: THREE.BoxGeometry,
    material: THREE.Material,
    pivotAt: [number, number, number],
    sign: number,
    arm: boolean,
  ): void {
    const pivot = new THREE.Group();
    pivot.position.set(...pivotAt);
    const mesh = new THREE.Mesh(geometry, material);
    const p = geometry.parameters as { height: number };
    mesh.position.y = -p.height / 2;
    pivot.add(mesh);
    this.body.add(pivot);
    this.limbs.push({ pivot, sign, arm });
  }
}

function disposeMesh(mesh: THREE.Mesh): void {
  mesh.geometry.dispose();
  const mats: THREE.Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats) {
    // The face is a canvas texture, which the material does not free by itself.
    if ("map" in m && m.map instanceof THREE.Texture) m.map.dispose();
    m.dispose();
  }
}
