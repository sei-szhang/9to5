import * as THREE from "three";

/** Animation input of a character (mirrors sim snapshots without depending on `sim`). */
export interface CharacterPose {
  readonly state: "idle" | "walk" | "hurry";
  readonly phase: number;
}

/**
 * Procedural low-poly humanoid (doc 08 §7): 1.75 m tall, faces local +x, arms and legs pivot at
 * shoulders and hips, accent ring underneath.
 */
export class Character {
  readonly root = new THREE.Group();
  private readonly torso: THREE.Mesh;
  private readonly limbs: { pivot: THREE.Group; sign: number; arm: boolean }[] = [];
  private time = 0;

  constructor(bodyColor: string, accentColor: string) {
    const body = new THREE.MeshLambertMaterial({ color: bodyColor });
    const skin = new THREE.MeshLambertMaterial({ color: "#e0b896" });
    const dark = new THREE.MeshLambertMaterial({ color: "#2b2f36" });
    this.torso = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.6, 0.44), body);
    this.torso.position.y = 1.15;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), skin);
    head.position.y = 1.6;
    this.root.add(this.torso, head);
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
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.4, 24),
      new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    this.root.add(ring);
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
    this.root.add(pivot);
    this.limbs.push({ pivot, sign, arm });
  }
}

function disposeMesh(mesh: THREE.Mesh): void {
  mesh.geometry.dispose();
  const mats: THREE.Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats) m.dispose();
}
