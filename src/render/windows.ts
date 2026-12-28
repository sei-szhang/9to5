import * as THREE from "three";
import type { WindowPlacement } from "../world";

/** Colors of the window glass and frame (SCR-180). */
export const WINDOW_COLORS = { glass: "#9CCBE8", frame: "#F7F7F4" } as const;

/** Frame bar thickness and how far glass and frame stand proud of each wall face. */
const BAR_M = 0.06;
const PROUD_M = 0.012;
/** Opacities on a see-through wall: enough to read as a window, not to hide what is behind. */
const FADED_GLASS_OPACITY = 0.18;
const FADED_FRAME_OPACITY = 0.85;

/**
 * Windows of one floor: a clear glass pane and a four-bar frame per window, around the opening
 * `WallMesh` cuts in the host wall. They are drawn only: no collision, no picking, no effect on
 * navigation. Seen from either side of the wall. When the wall in front of the camera turns
 * see-through its windows fade with it; a lowered wall (Low walls) has none.
 */
export class WindowMeshes {
  readonly group = new THREE.Group();
  private readonly items: {
    group: THREE.Group;
    parts: THREE.Mesh[];
    piece: number;
    faded: boolean;
  }[] = [];
  private readonly shared: THREE.BufferGeometry;
  private readonly glass: THREE.Material;
  private readonly frame: THREE.Material;
  /** Glass and frame of a see-through wall, keyed by the solid material they stand in for. */
  private readonly fadedOf: Map<THREE.Material, THREE.Material>;
  private readonly solidOf: Map<THREE.Material, THREE.Material>;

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
    const faded = (solid: THREE.Material, opacity: number): THREE.Material => {
      const m = solid.clone();
      m.transparent = true;
      m.depthWrite = false;
      m.opacity = opacity;
      return m;
    };
    this.fadedOf = new Map([
      [this.glass, faded(this.glass, FADED_GLASS_OPACITY)],
      [this.frame, faded(this.frame, FADED_FRAME_OPACITY)],
    ]);
    this.solidOf = new Map([...this.fadedOf].map(([solid, clear]) => [clear, solid]));
    for (const w of placements) {
      const depth = w.thickness + 2 * PROUD_M;
      const g = new THREE.Group();
      g.name = `window:${w.id}`;
      g.position.set(w.center[0], elevation + w.sill + w.height / 2, w.center[1]);
      g.rotation.y = w.rotationY;
      const parts: THREE.Mesh[] = [];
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
        parts.push(m);
      };
      part(this.glass, 0, 0, w.width, w.height, depth);
      const halfW = w.width / 2 - BAR_M / 2;
      const halfH = w.height / 2 - BAR_M / 2;
      part(this.frame, 0, halfH, w.width, BAR_M, depth + PROUD_M);
      part(this.frame, 0, -halfH, w.width, BAR_M, depth + PROUD_M);
      part(this.frame, -halfW, 0, BAR_M, w.height, depth + PROUD_M);
      part(this.frame, halfW, 0, BAR_M, w.height, depth + PROUD_M);
      this.items.push({ group: g, parts, piece: w.pieceIndex, faded: false });
      this.group.add(g);
    }
  }

  /**
   * Follows each host wall (`cuts` is per wall piece). `seeThrough` is true when a wall out of
   * the way fades, false when it is lowered.
   */
  setCuts(cuts: ArrayLike<number>, seeThrough: boolean): void {
    for (const it of this.items) {
      const out = (cuts[it.piece] ?? 0) >= 0.02;
      it.group.visible = !out || seeThrough;
      const faded = out && seeThrough;
      if (faded === it.faded) continue;
      it.faded = faded;
      const swap = faded ? this.fadedOf : this.solidOf;
      for (const mesh of it.parts) {
        mesh.material = swap.get(mesh.material as THREE.Material) ?? mesh.material;
      }
    }
  }

  /** Colors the glass by the sky it looks out on (SCR-2290). */
  setSky(sky: THREE.Color): void {
    for (const material of [this.glass, this.fadedOf.get(this.glass)]) {
      if (!(material instanceof THREE.MeshLambertMaterial)) continue;
      material.color.copy(sky);
      material.emissive.copy(sky);
    }
  }

  get count(): number {
    return this.items.length;
  }

  dispose(): void {
    this.shared.dispose();
    this.glass.dispose();
    this.frame.dispose();
    for (const m of this.fadedOf.values()) m.dispose();
  }
}
