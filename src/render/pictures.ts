import * as THREE from "three";
import { onDay, type Vec2, type WeekdayKey } from "../core";
import type { PicturePlacement } from "../world";
import { HANDHELD } from "./device";

/** One picture to draw (SCR-550): where it goes and what it shows. */
export interface PictureVisual extends PicturePlacement {
  /** A data URL; drawn as an image, so an SVG runs no script and loads nothing. */
  readonly url: string;
  /** Has a popup: a click on it counts as a click on the picture, not on what is behind. */
  readonly readable: boolean;
  /** The days it is there; every day when unset (SCR-1062). */
  readonly days?: readonly WeekdayKey[] | undefined;
}

/** Longest side of a picture's texture, pixels. */
const TEXTURE_PX = HANDHELD ? 512 : 768;
/** Floor pictures lie just above the slabs and door decals. */
const FLOOR_LIFT_M = 0.012;
/** A picture on a see-through wall stays faintly visible. */
const FADED_OPACITY = 0.35;

/** Draws the image onto a canvas of the box's shape, keeping the image's own shape inside it. */
function pictureTexture(v: PictureVisual): THREE.CanvasTexture {
  const k = TEXTURE_PX / Math.max(v.width, v.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(v.width * k));
  canvas.height = Math.max(1, Math.round(v.height * k));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const img = new Image();
  img.onload = () => {
    const ctx = canvas.getContext("2d");
    if (!ctx || img.width === 0 || img.height === 0) return;
    const fit = Math.min(canvas.width / img.width, canvas.height / img.height);
    const w = img.width * fit;
    const h = img.height * fit;
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    tex.needsUpdate = true;
  };
  img.src = v.url;
  return tex;
}

/**
 * The wall and floor pictures of one floor. They are drawn only: no collision and no effect on
 * navigation. A wall picture fades or goes with its wall; all hide with their room's contents.
 */
export class PictureMeshes {
  readonly group = new THREE.Group();
  private readonly items: {
    mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    v: PictureVisual;
  }[] = [];
  private hidden: ReadonlySet<string> = new Set();
  private cuts: ArrayLike<number> = [];
  private seeThrough = true;

  constructor(
    pictures: readonly PictureVisual[],
    elevation: number,
    private day = 0,
  ) {
    this.group.name = "pictures";
    for (const v of pictures) {
      const material = new THREE.MeshBasicMaterial({
        map: pictureTexture(v),
        transparent: true,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(v.width, v.height), material);
      mesh.name = `picture:${v.id}`;
      if (v.on === "floor") {
        // Flat on the floor, its top toward plan north, then turned.
        mesh.rotation.set(-Math.PI / 2, 0, v.rotationY, "XYZ");
        mesh.position.set(v.center[0], elevation + FLOOR_LIFT_M, v.center[1]);
      } else {
        mesh.rotation.y = v.rotationY;
        mesh.position.set(v.center[0], elevation + v.bottom + v.height / 2, v.center[1]);
      }
      if (v.readable) mesh.userData.anchor = v.center satisfies Vec2;
      this.items.push({ mesh, v });
      this.group.add(mesh);
    }
    this.apply();
  }

  /** Follows each host wall, as windows do. */
  setCuts(cuts: ArrayLike<number>, seeThrough: boolean): void {
    this.cuts = cuts;
    this.seeThrough = seeThrough;
    this.apply();
  }

  /** Shows the pictures of `day` (0 = Monday). */
  setDay(day: number): void {
    this.day = day;
    this.apply();
  }

  setHidden(hidden: ReadonlySet<string>): void {
    this.hidden = hidden;
    this.apply();
  }

  private apply(): void {
    for (const { mesh, v } of this.items) {
      const out = v.pieceIndex >= 0 && (this.cuts[v.pieceIndex] ?? 0) >= 0.02;
      const today = onDay(v.days, this.day);
      mesh.visible = today && !this.hidden.has(v.roomId) && (!out || this.seeThrough);
      mesh.material.opacity = out ? FADED_OPACITY : 1;
      // Only a readable picture in full view takes clicks; others let them through.
      mesh.userData.pick = v.readable && today && !out ? "box" : undefined;
    }
  }

  /** Top of a picture above the floor (m), for the mark over it. */
  topOf(id: string): number | undefined {
    const v = this.items.find((it) => it.v.id === id)?.v;
    return v && v.bottom + (v.on === "wall" ? v.height : 0);
  }

  get count(): number {
    return this.items.length;
  }

  dispose(): void {
    for (const { mesh } of this.items) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
  }
}
