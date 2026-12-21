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
    // Wind every triangle counter-clockwise seen from above. A DoubleSide material flips the
    // normal of a back face, which lit the floors from below (ground color, no sun: D-105).
    for (let t = 0; t + 2 < m.indices.length; t += 3) {
      const [a, b, c] = [m.indices[t] ?? 0, m.indices[t + 1] ?? 0, m.indices[t + 2] ?? 0];
      const at = (k: number, o: number): number => m.positions[k * 2 + o] ?? 0;
      const faceUp =
        (at(b, 1) - at(a, 1)) * (at(c, 0) - at(a, 0)) -
          (at(b, 0) - at(a, 0)) * (at(c, 1) - at(a, 1)) >=
        0;
      indices.push(base + a, base + (faceUp ? b : c), base + (faceUp ? c : b));
    }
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

/** Opacity of a wall faded out between the camera and the player (SCR-031). */
export const WALL_FADE_OPACITY = 0.22;

/**
 * Walls: instanced meshes with a per-instance cut attribute (doc 07 §6, SCR-031). `aCut.x` (0..1)
 * says how far a wall is out of the way; `aCut.y` is the cut ratio (0.9 m / wall height). In
 * "cut" mode (Low walls) the vertex shader scales the height from 1 down to the ratio. In "fade"
 * mode the wall keeps its height and turns see-through instead: the opaque mesh drops faded
 * instances and a second, transparent mesh draws them. Top faces use the dark cap color.
 */
export class WallMesh {
  /** The opaque walls (the pick target). */
  readonly mesh: THREE.InstancedMesh;
  /** Faded walls (fade mode only). */
  readonly ghost: THREE.InstancedMesh;
  readonly cut: Float32Array;
  private readonly cutAttr: THREE.InstancedBufferAttribute;
  private readonly fade = { value: 0 };

  constructor(
    readonly pieces: readonly WallPiece[],
    elevation: number,
    cutHeightM: number,
    /** Color of a face looking into a room (undefined: outside); default the palette wall. */
    faceColor: (roomId: string | undefined) => string = () => PALETTE.wall,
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
    // Each long face takes the finish of the room it looks into (Work Week finishes, SCR-033).
    const sideP = new Float32Array(count * 3);
    const sideN = new Float32Array(count * 3);
    const tmp = new THREE.Color();
    pieces.forEach((w, i) => {
      tmp.set(faceColor(w.sides[0])).toArray(sideP, i * 3);
      tmp.set(faceColor(w.sides[1])).toArray(sideN, i * 3);
    });
    geometry.setAttribute("aSideP", new THREE.InstancedBufferAttribute(sideP, 3));
    geometry.setAttribute("aSideN", new THREE.InstancedBufferAttribute(sideN, 3));
    this.mesh = new THREE.InstancedMesh(geometry, this.material(false), count);
    this.ghost = new THREE.InstancedMesh(geometry, this.material(true), count);
    this.ghost.renderOrder = 2;
    const m = new THREE.Matrix4();
    pieces.forEach((w, i) => {
      const dx = w.b[0] - w.a[0];
      const dz = w.b[1] - w.a[1];
      const len = Math.hypot(dx, dz);
      // Corner ends extend by half the thickness so pieces meet; door-gap ends do not (SCR-031).
      const ea = w.extendA ? w.thickness / 2 : 0;
      const eb = w.extendB ? w.thickness / 2 : 0;
      const ux = dx / (len || 1);
      const uz = dz / (len || 1);
      const mid = (eb - ea) / 2;
      boxMatrix(
        {
          position: [(w.a[0] + w.b[0]) / 2 + ux * mid, 0, (w.a[1] + w.b[1]) / 2 + uz * mid],
          size: [len + ea + eb, w.height, w.thickness],
          rotationY: Math.atan2(-dz, dx),
        },
        elevation,
        m,
      );
      this.mesh.setMatrixAt(i, m);
      this.ghost.setMatrixAt(i, m);
      this.cut[i * 2 + 1] = Math.min(1, cutHeightM / w.height);
    });
    if (pieces.length === 0) {
      this.mesh.count = 0;
      this.ghost.count = 0;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.ghost.instanceMatrix.needsUpdate = true;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }

  private material(ghost: boolean): THREE.MeshLambertMaterial {
    const material = new THREE.MeshLambertMaterial({
      vertexColors: true,
      transparent: ghost,
      depthWrite: !ghost,
    });
    material.customProgramCacheKey = () => (ghost ? "wall-ghost" : "wall-solid");
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uFade = this.fade;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute vec2 aCut;\nattribute vec3 aSideP;\nattribute vec3 aSideN;\nuniform float uFade;\nvarying float vCut;",
        )
        .replace(
          "#include <color_vertex>",
          "#include <color_vertex>\nif (normal.z > 0.5) vColor.rgb = aSideP; else if (normal.z < -0.5) vColor.rgb = aSideN;",
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvCut = aCut.x;\ntransformed.y *= mix(mix(1.0, aCut.y, aCut.x), 1.0, uFade);",
        );
      const drop = ghost
        ? "if (uFade < 0.5 || vCut < 0.001) discard;"
        : "if (uFade > 0.5 && vCut >= 0.001) discard;";
      const alpha = ghost
        ? `diffuseColor.a = mix(1.0, ${WALL_FADE_OPACITY.toFixed(2)}, vCut);`
        : "";
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float uFade;\nvarying float vCut;",
        )
        .replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>\n${drop}`,
        )
        .replace("#include <color_fragment>", `#include <color_fragment>\n${alpha}`);
    };
    return material;
  }

  /** "cut" lowers walls (Low walls); "fade" makes them see-through (default, SCR-031). */
  setMode(mode: "cut" | "fade"): void {
    this.fade.value = mode === "fade" ? 1 : 0;
    this.ghost.visible = mode === "fade";
  }

  /** True when piece `i` is faded out of the way (fade mode). */
  faded(i: number): boolean {
    return this.fade.value > 0.5 && (this.cut[i * 2] ?? 0) >= 0.001;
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
    (this.ghost.material as THREE.Material).dispose();
  }
}
