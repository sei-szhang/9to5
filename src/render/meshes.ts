import * as THREE from "three";
import type { BoxInstance, PlanMesh, WallPiece, WindowPlacement } from "../world";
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
    // normal of a back face, which lit the floors from below (ground color, no sun: D-106).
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

/** A see-through opening: along and up in the wall box's own units (x −0.5..0.5, y 0..1). */
export type WallHole = readonly [x0: number, x1: number, y0: number, y1: number];

/** A stretch of one wall piece holding at most one window opening. */
export interface WallSegment {
  readonly piece: number;
  /** Extent in meters from `a` along the piece, corner extensions included. */
  readonly from: number;
  readonly to: number;
  readonly hole?: WallHole;
}

/** The opening is a little smaller than the window, so the frame leaves no crack. */
const HOLE_INSET_M = 0.004;

/**
 * How far a corner end stops short of the outer face of the wall it joins. Flush faces of two
 * walls share a plane and flicker against each other (z-fighting), so one is kept just behind.
 */
export const WALL_END_RECESS_M = 0.004;

/** Extent of a wall box along a → b: corner ends extend by half the thickness (SCR-031). */
function wallExtent(w: WallPiece): [number, number] {
  const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
  const out = w.thickness / 2 - WALL_END_RECESS_M;
  return [w.extendA ? -out : 0, len + (w.extendB ? out : 0)];
}

/**
 * Splits wall pieces so that each segment has at most one window opening: one long exterior wall
 * can run past several rooms. Windows that overlap along a wall share one opening.
 */
export function wallSegments(
  pieces: readonly WallPiece[],
  windows: readonly WindowPlacement[],
): WallSegment[] {
  return pieces.flatMap((w, piece) => {
    const [start, end] = wallExtent(w);
    const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1;
    const spans: { lo: number; hi: number; bottom: number; top: number }[] = [];
    const along = windows
      .filter((o) => o.pieceIndex === piece)
      .map((o) => {
        const s =
          ((o.center[0] - w.a[0]) * (w.b[0] - w.a[0]) +
            (o.center[1] - w.a[1]) * (w.b[1] - w.a[1])) /
          len;
        const half = o.width / 2 - HOLE_INSET_M;
        return {
          lo: s - half,
          hi: s + half,
          bottom: o.sill + HOLE_INSET_M,
          top: o.sill + o.height - HOLE_INSET_M,
        };
      })
      .sort((p, q) => p.lo - q.lo);
    for (const s of along) {
      const last = spans[spans.length - 1];
      if (last && s.lo <= last.hi) {
        last.hi = Math.max(last.hi, s.hi);
        last.bottom = Math.min(last.bottom, s.bottom);
        last.top = Math.max(last.top, s.top);
      } else spans.push({ ...s });
    }
    if (spans.length === 0) return [{ piece, from: start, to: end }];
    return spans.map((s, i) => {
      const prev = spans[i - 1];
      const next = spans[i + 1];
      const from = prev ? (prev.hi + s.lo) / 2 : start;
      const to = next ? (s.hi + next.lo) / 2 : end;
      const size = to - from;
      const hole: WallHole = [
        (s.lo - from) / size - 0.5,
        (s.hi - from) / size - 0.5,
        s.bottom / w.height,
        s.top / w.height,
      ];
      return { piece, from, to, hole };
    });
  });
}

/** The box matrix of the stretch `from`..`to` of wall `w`. */
function wallMatrix(
  w: WallPiece,
  piece: number,
  from: number,
  to: number,
  elevation: number,
  target: THREE.Matrix4,
): THREE.Matrix4 {
  const dx = w.b[0] - w.a[0];
  const dz = w.b[1] - w.a[1];
  const len = Math.hypot(dx, dz) || 1;
  const mid = (from + to) / 2;
  return boxMatrix(
    {
      position: [w.a[0] + (dx / len) * mid, 0, w.a[1] + (dz / len) * mid],
      // Walls that run along the same line overlap; a hair of difference settles which one shows.
      size: [to - from, w.height, w.thickness - (piece % 4) * 0.0015],
      rotationY: Math.atan2(-dz, dx),
    },
    elevation,
    target,
  );
}

/**
 * Walls: instanced meshes with a per-instance cut attribute (doc 07 §6, SCR-031). `aCut.x` (0..1)
 * says how far a wall is out of the way; `aCut.y` is the cut ratio (0.9 m / wall height). In
 * "cut" mode (Low walls) the vertex shader scales the height from 1 down to the ratio. In "fade"
 * mode the wall keeps its height and turns see-through instead: the opaque mesh drops faded
 * instances and a second, transparent mesh draws them. Top faces use the dark cap color.
 */
export class WallMesh {
  /** The opaque walls (the pick target): one instance per segment, window openings cut out. */
  readonly mesh: THREE.InstancedMesh;
  /** Faded walls (fade mode only): the same segments and openings, see-through. */
  readonly ghost: THREE.InstancedMesh;
  /** Cut amount and cut ratio per piece. */
  readonly cut: Float32Array;
  private readonly segments: readonly WallSegment[];
  private readonly segmentCut: Float32Array;
  private readonly cutAttr: THREE.InstancedBufferAttribute;
  private readonly fade = { value: 0 };

  constructor(
    readonly pieces: readonly WallPiece[],
    elevation: number,
    cutHeightM: number,
    /** Color of a face looking into a room (undefined: outside); default the palette wall. */
    faceColor: (roomId: string | undefined) => string = () => PALETTE.wall,
    windows: readonly WindowPlacement[] = [],
  ) {
    this.segments = wallSegments(pieces, windows);
    const count = Math.max(1, this.segments.length);
    this.cut = new Float32Array(Math.max(1, pieces.length) * 2);
    this.segmentCut = new Float32Array(count * 2);
    pieces.forEach((w, i) => {
      this.cut[i * 2 + 1] = Math.min(1, cutHeightM / w.height);
    });
    const holes = new Float32Array(count * 4);
    // 1 where an end of the box butts against the next segment of the same wall.
    const joints = new Float32Array(count * 2);
    this.segments.forEach((s, k) => {
      this.segmentCut[k * 2 + 1] = this.cut[s.piece * 2 + 1] ?? 1;
      if (s.hole) holes.set(s.hole, k * 4);
      joints[k * 2] = this.segments[k - 1]?.piece === s.piece ? 1 : 0;
      joints[k * 2 + 1] = this.segments[k + 1]?.piece === s.piece ? 1 : 0;
    });
    this.cutAttr = new THREE.InstancedBufferAttribute(this.segmentCut, 2);
    const geometry = this.geometry(faceColor);
    geometry.setAttribute("aHole", new THREE.InstancedBufferAttribute(holes, 4));
    geometry.setAttribute("aJoint", new THREE.InstancedBufferAttribute(joints, 2));
    this.mesh = new THREE.InstancedMesh(geometry, this.material(false), count);
    this.ghost = new THREE.InstancedMesh(geometry, this.material(true), count);
    this.ghost.renderOrder = 2;
    const m = new THREE.Matrix4();
    this.segments.forEach((s, k) => {
      const w = pieces[s.piece];
      if (!w) return;
      wallMatrix(w, s.piece, s.from, s.to, elevation, m);
      this.mesh.setMatrixAt(k, m);
      this.ghost.setMatrixAt(k, m);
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

  /** The unit wall box, one instance per segment. */
  private geometry(faceColor: (roomId: string | undefined) => string): THREE.BoxGeometry {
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
    this.cutAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("aCut", this.cutAttr);
    // Each long face takes the finish of the room it looks into (Work Week finishes, SCR-033).
    const count = Math.max(1, this.segments.length);
    const sideP = new Float32Array(count * 3);
    const sideN = new Float32Array(count * 3);
    const tmp = new THREE.Color();
    this.segments.forEach((s, i) => {
      const sides = this.pieces[s.piece]?.sides;
      tmp.set(faceColor(sides?.[0])).toArray(sideP, i * 3);
      tmp.set(faceColor(sides?.[1])).toArray(sideN, i * 3);
    });
    geometry.setAttribute("aSideP", new THREE.InstancedBufferAttribute(sideP, 3));
    geometry.setAttribute("aSideN", new THREE.InstancedBufferAttribute(sideN, 3));
    return geometry;
  }

  /** The wall piece that instance `i` of the opaque mesh belongs to. */
  pieceOf(i: number): number | undefined {
    return this.segments[i]?.piece;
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
          "#include <common>\nattribute vec2 aCut;\nattribute vec3 aSideP;\nattribute vec3 aSideN;\nuniform float uFade;\nvarying float vCut;\nattribute vec4 aHole;\nattribute vec2 aJoint;\nvarying vec4 vHole;\nvarying vec2 vAt;\nvarying float vJoint;",
        )
        .replace(
          "#include <color_vertex>",
          "#include <color_vertex>\nif (normal.z > 0.5) vColor.rgb = aSideP; else if (normal.z < -0.5) vColor.rgb = aSideN;",
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvCut = aCut.x;\ntransformed.y *= mix(mix(1.0, aCut.y, aCut.x), 1.0, uFade);\nvHole = aHole;\n" +
            // After the cut, so a lowered wall never reaches up into its opening.
            "vAt = vec2(position.x, transformed.y);\n" +
            "vJoint = abs(normal.x) > 0.5 ? (position.x < 0.0 ? aJoint.x : aJoint.y) : 0.0;",
        );
      // Openings show while the window's frame does (see WindowMeshes.setCuts). The ends where
      // two segments meet are not drawn, so a see-through wall shows no seam.
      const drop =
        (ghost
          ? "if (uFade < 0.5 || vCut < 0.001) discard;\n"
          : "if (uFade > 0.5 && vCut >= 0.001) discard;\n") +
        "if (vJoint > 0.5) discard;\n" +
        "if ((uFade > 0.5 || vCut < 0.02) && vAt.x > vHole.x && vAt.x < vHole.y && vAt.y > vHole.z && vAt.y < vHole.w) discard;";
      const alpha = ghost
        ? `diffuseColor.a = mix(1.0, ${WALL_FADE_OPACITY.toFixed(2)}, vCut);`
        : "";
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float uFade;\nvarying float vCut;\nvarying vec4 vHole;\nvarying vec2 vAt;\nvarying float vJoint;",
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
    this.segments.forEach((s, k) => {
      this.segmentCut[k * 2] = values[s.piece] ?? 0;
    });
    this.cutAttr.needsUpdate = true;
  }

  /** Frees GPU resources. */
  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    (this.ghost.material as THREE.Material).dispose();
  }
}
