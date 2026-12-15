import * as THREE from "three";
import type { BoxInstance, PlanMesh, WallPiece } from "../world";
import { PALETTE } from "./palette";

/** Unit box with its base at y = 0 (x, z in −0.5..0.5, y in 0..1). */
export function unitBox(): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0);
  return g;
}

/** Matrix for a box instance: translate to the base center, turn about Y, scale to size. */
export function boxMatrix(
  b: BoxInstance,
  elevation: number,
  target = new THREE.Matrix4(),
): THREE.Matrix4 {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rotationY);
  return target.compose(
    new THREE.Vector3(b.position[0], b.position[1] + elevation, b.position[2]),
    q,
    new THREE.Vector3(
      Math.max(b.size[0], 1e-3),
      Math.max(b.size[1], 1e-3),
      Math.max(b.size[2], 1e-3),
    ),
  );
}

/** Instanced boxes of one color. */
export function boxBatch(
  instances: readonly BoxInstance[],
  color: string,
  elevation: number,
): THREE.InstancedMesh | undefined {
  if (instances.length === 0) return undefined;
  const mesh = new THREE.InstancedMesh(
    unitBox(),
    new THREE.MeshLambertMaterial({ color }),
    instances.length,
  );
  const m = new THREE.Matrix4();
  instances.forEach((b, i) => {
    mesh.setMatrixAt(i, boxMatrix(b, elevation, m));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A flat mesh from a triangulated plan polygon at height `y`. */
export function planGeometry(meshes: readonly PlanMesh[], y: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const m of meshes) {
    const base = positions.length / 3;
    for (let i = 0; i < m.positions.length; i += 2)
      positions.push(m.positions[i] ?? 0, y, m.positions[i + 1] ?? 0);
    for (const k of m.indices) indices.push(base + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  // Polygons are wound for y-down image space; force normals up so lighting is consistent.
  const normals = g.getAttribute("normal");
  for (let i = 0; i < normals.count; i += 1) normals.setXYZ(i, 0, 1, 0);
  return g;
}

/**
 * Walls: one instanced mesh with a per-instance cut attribute (doc 07 §6). The vertex shader
 * scales height from `1` down to `cutRatio` (0.9 m / wall height) as `aCut` goes 0 → 1. Top
 * faces use the dark cap color through vertex colors.
 */
export class WallMesh {
  readonly mesh: THREE.InstancedMesh;
  readonly cut: Float32Array;
  private readonly cutAttr: THREE.InstancedBufferAttribute;

  constructor(
    readonly pieces: readonly WallPiece[],
    elevation: number,
    cutHeightM: number,
  ) {
    const geometry = unitBox();
    const colors: number[] = [];
    const wall = new THREE.Color(PALETTE.wall);
    const cap = new THREE.Color(PALETTE.wallCap);
    const pos = geometry.getAttribute("position");
    for (let i = 0; i < pos.count; i += 1) {
      const c = pos.getY(i) > 0.999 ? cap : wall;
      colors.push(c.r, c.g, c.b);
    }
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const count = Math.max(1, pieces.length);
    this.cut = new Float32Array(count * 2);
    this.cutAttr = new THREE.InstancedBufferAttribute(this.cut, 2);
    this.cutAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("aCut", this.cutAttr);
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: false });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec2 aCut;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ntransformed.y *= mix(1.0, aCut.y, aCut.x);",
        );
    };
    this.mesh = new THREE.InstancedMesh(geometry, material, count);
    const m = new THREE.Matrix4();
    pieces.forEach((w, i) => {
      const dx = w.b[0] - w.a[0];
      const dz = w.b[1] - w.a[1];
      const len = Math.hypot(dx, dz);
      boxMatrix(
        {
          position: [(w.a[0] + w.b[0]) / 2, 0, (w.a[1] + w.b[1]) / 2],
          // Extend by the thickness so pieces meet at corners without gaps.
          size: [len + w.thickness, w.height, w.thickness],
          rotationY: Math.atan2(-dz, dx),
        },
        elevation,
        m,
      );
      this.mesh.setMatrixAt(i, m);
      this.cut[i * 2 + 1] = Math.min(1, cutHeightM / w.height);
    });
    if (pieces.length === 0) this.mesh.count = 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }

  /** Copies cut amounts (0..1 per wall) to the GPU. */
  setCuts(values: Float32Array): void {
    for (let i = 0; i < this.pieces.length; i += 1) this.cut[i * 2] = values[i] ?? 0;
    this.cutAttr.needsUpdate = true;
  }

  /** Frees GPU resources. */
  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
