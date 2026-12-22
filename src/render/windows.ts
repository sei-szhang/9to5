import * as THREE from "three";
import type { WindowPlacement } from "../world";

/** Colors of the window glass and frame (SCR-180). */
export const WINDOW_COLORS = { glass: "#9CCBE8", frame: "#F7F7F4" } as const;

/** Frame bar thickness and how far glass and frame stand proud of each wall face. */
const BAR_M = 0.06;
const PROUD_M = 0.012;

/**
 * Windows of one floor: a clear glass pane and a four-bar frame per window, around the opening
 * `WallMesh` cuts in the host wall. They are drawn only: no collision, no picking, no effect on
 * navigation. Each one hides
 * with its wall when the cutaway fades or lowers it, and shows in first person.
 */
export class WindowMeshes {
  readonly group = new THREE.Group();
  private readonly items: { group: THREE.Group; piece: number }[] = [];
  private readonly shared: THREE.BufferGeometry;
  private readonly glass: THREE.Material;
  private readonly frame: THREE.Material;

  constructor(placements: readonly WindowPlacement[], elevation: number) {
    this.group.name = "windows";
    this.shared = new THREE.BoxGeometry(1, 1, 1);
    this.glass = new THREE.MeshLambertMaterial({
      color: WINDOW_COLORS.glass,
      transparent: true,
      opacity: 0.18,
      emissive: WINDOW_COLORS.glass,
      emissiveIntensity: 0.5,
      // One faint sheet: what is behind stays visible.
      depthWrite: false,
    });
    this.frame = new THREE.MeshLambertMaterial({
      color: WINDOW_COLORS.frame,
      emissive: WINDOW_COLORS.frame,
      emissiveIntensity: 0.35,
    });
    for (const w of placements) {
      const depth = w.thickness + 2 * PROUD_M;
      const g = new THREE.Group();
      g.name = `window:${w.id}`;
      g.position.set(w.center[0], elevation + w.sill + w.height / 2, w.center[1]);
      g.rotation.y = w.rotationY;
      const part = (
        material: THREE.Material,
        x: number,
        y: number,
        sx: number,
        sy: number,
        sz: number,
      ): void => {
        const m = new THREE.Mesh(this.shared, material);
        m.position.set(x, y, 0);
        m.scale.set(sx, sy, sz);
        g.add(m);
      };
      part(this.glass, 0, 0, w.width, w.height, depth);
      const halfW = w.width / 2 - BAR_M / 2;
      const halfH = w.height / 2 - BAR_M / 2;
      part(this.frame, 0, halfH, w.width, BAR_M, depth + PROUD_M);
      part(this.frame, 0, -halfH, w.width, BAR_M, depth + PROUD_M);
      part(this.frame, -halfW, 0, BAR_M, w.height, depth + PROUD_M);
      part(this.frame, halfW, 0, BAR_M, w.height, depth + PROUD_M);
      this.items.push({ group: g, piece: w.pieceIndex });
      this.group.add(g);
    }
  }

  /** Shows each window only while its host wall is fully up (`cuts` is per wall piece). */
  setCuts(cuts: ArrayLike<number>): void {
    for (const it of this.items) it.group.visible = (cuts[it.piece] ?? 0) < 0.02;
  }

  get count(): number {
    return this.items.length;
  }

  dispose(): void {
    this.shared.dispose();
    this.glass.dispose();
    this.frame.dispose();
  }
}
