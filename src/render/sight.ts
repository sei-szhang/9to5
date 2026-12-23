import * as THREE from "three";
import type { WindowPlacement } from "../world";

/**
 * What first person can see of a colleague (SCR-630): their labels are drawn over everything, so
 * they are shown only while a sight line from the eye reaches the colleague's head or body.
 */

/** Points on a standing figure that are looked for: height (m) and sideways offset (m). */
const BODY_POINTS: readonly (readonly [number, number])[] = [
  [1.6, 0],
  [1.15, 0],
  [1.35, -0.22],
  [1.35, 0.22],
];

/** The walls as drawn, with the windows cut into them. */
export interface SightWalls {
  readonly mesh: THREE.InstancedMesh;
  /** The wall piece that instance `i` belongs to. */
  pieceOf(i: number): number | undefined;
}

/** What can be in the way on one floor. */
export interface SightScene {
  readonly walls: SightWalls;
  readonly windows: readonly WindowPlacement[];
  /** Lintels, door leaves, columns and the other solid boxes. */
  readonly boxes: readonly THREE.Object3D[];
  readonly elevation: number;
}

/** True when `hit` on wall piece `piece` is inside one of its windows. */
function throughWindow(scene: SightScene, piece: number | undefined, hit: THREE.Vector3): boolean {
  const y = hit.y - scene.elevation;
  return scene.windows.some((w) => {
    if (w.pieceIndex !== piece || y < w.sill || y > w.sill + w.height) return false;
    // The wall piece's local x axis, along which the window has its width.
    const along =
      (hit.x - w.center[0]) * Math.cos(w.rotationY) - (hit.z - w.center[1]) * Math.sin(w.rotationY);
    return Math.abs(along) <= w.width / 2;
  });
}

/** True when any part of a figure standing at plan (x, z) shows from `eye`. */
export function seesFigure(scene: SightScene, eye: THREE.Vector3, x: number, z: number): boolean {
  const dx = x - eye.x;
  const dz = z - eye.z;
  const flat = Math.hypot(dx, dz) || 1;
  const ray = new THREE.Raycaster();
  const target = new THREE.Vector3();
  const dir = new THREE.Vector3();
  return BODY_POINTS.some(([height, side]) => {
    target.set(x - (dz / flat) * side, scene.elevation + height, z + (dx / flat) * side);
    dir.subVectors(target, eye);
    const far = dir.length();
    ray.set(eye, dir.normalize());
    ray.far = far;
    if (ray.intersectObjects(scene.boxes as THREE.Object3D[], false).length > 0) return false;
    return ray.intersectObject(scene.walls.mesh, false).every((h) => {
      const piece = h.instanceId === undefined ? undefined : scene.walls.pieceOf(h.instanceId);
      return throughWindow(scene, piece, h.point);
    });
  });
}
