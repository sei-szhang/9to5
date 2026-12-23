import * as THREE from "three";
import type { Vec2 } from "../core";

/** Distance between dots, their radius (m) and how faint they are. */
export const PATH_DOT_GAP_M = 0.4;
const DOT_RADIUS_M = 0.06;
/** The white edge around a dot, so a grey one shows on a grey floor. */
const RIM_RADIUS_M = 0.09;
const DOT_OPACITY = 0.6;
const MAX_DOTS = 500;
/** No dots this close to the destination (the target ring is there) or to the walker. */
const CLEAR_M = 0.45;

/**
 * Dots along a path, spaced back from its end: as the walker goes they stay where they are on the
 * floor and disappear behind.
 */
export function dotsAlong(route: readonly Vec2[]): Vec2[] {
  const out: Vec2[] = [];
  let total = 0;
  for (let i = 1; i < route.length; i += 1) {
    const a: Vec2 = route[i - 1] ?? [0, 0];
    const b: Vec2 = route[i] ?? [0, 0];
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  let next = CLEAR_M;
  let walked = 0;
  for (let i = route.length - 1; i > 0 && out.length < MAX_DOTS; i -= 1) {
    const a: Vec2 = route[i] ?? [0, 0];
    const b: Vec2 = route[i - 1] ?? [0, 0];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (next <= walked + len && next <= total - CLEAR_M && out.length < MAX_DOTS) {
      const t = len > 0 ? (next - walked) / len : 0;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      next += PATH_DOT_GAP_M;
    }
    walked += len;
  }
  return out;
}

/** The faint dotted line of the walk under way (SCR-973). */
export class PathDots {
  readonly mesh: THREE.InstancedMesh;
  private readonly rim: THREE.InstancedMesh;

  constructor(color: string) {
    this.mesh = new THREE.InstancedMesh(
      new THREE.CircleGeometry(DOT_RADIUS_M, 10).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: DOT_OPACITY,
        depthWrite: false,
      }),
      MAX_DOTS,
    );
    this.mesh.name = "path-dots";
    this.mesh.count = 0;
    // The dots move about; a bounding sphere measured once would cull them.
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1.6;
    this.rim = new THREE.InstancedMesh(
      new THREE.RingGeometry(DOT_RADIUS_M, RIM_RADIUS_M, 10).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: "#FFFFFF",
        transparent: true,
        opacity: DOT_OPACITY,
        depthWrite: false,
      }),
      MAX_DOTS,
    );
    this.rim.count = 0;
    this.rim.frustumCulled = false;
    this.rim.renderOrder = 1.6;
    this.mesh.add(this.rim);
  }

  setColor(color: string): void {
    (this.mesh.material as THREE.MeshBasicMaterial).color.set(color);
  }

  show(route: readonly Vec2[], y: number): void {
    const dots = dotsAlong(route);
    const m = new THREE.Matrix4();
    dots.forEach((p, i) => {
      this.mesh.setMatrixAt(i, m.makeTranslation(p[0], y, p[1]));
      this.rim.setMatrixAt(i, m);
    });
    this.mesh.count = dots.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.rim.count = dots.length;
    this.rim.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.rim.geometry.dispose();
    (this.rim.material as THREE.Material).dispose();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
