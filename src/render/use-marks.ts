import * as THREE from "three";
import type { Vec2 } from "../core";

/** An item the player can walk up to and use: a shelf, a parcel, their computer. */
export interface Usable {
  readonly id: string;
  readonly floorId: string;
  readonly roomId: string;
  /** Plan center of the item. */
  readonly position: Vec2;
}

/** Height of the mark's sprite (m); it is half as wide. */
export const USE_MARK_HEIGHT_M = 0.6;
/** Space between the top of an item and the bottom of its mark (m). */
const GAP_M = 0.12;
/** Where the top of an item is taken to be when it has no furnishing to measure (m). */
const DEFAULT_TOP_M = 1.2;

function markTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // A yellow bar and dot with a dark rim, so one of them contrasts with any wall.
    ctx.fillStyle = "#FFC21C";
    ctx.strokeStyle = "#14213D";
    ctx.lineWidth = 8;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.lineTo(52, 8);
    ctx.lineTo(42, 80);
    ctx.lineTo(22, 80);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(32, 106, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Height of the mark's center above the floor, kept under the ceiling. */
export function useMarkHeight(topM: number | undefined, ceilingM: number): number {
  const half = USE_MARK_HEIGHT_M / 2;
  return Math.min((topM ?? DEFAULT_TOP_M) + GAP_M + half, ceilingM - half);
}

/**
 * An exclamation mark over every usable item of one floor. A click on one counts as a click on
 * its item; a mark hides with its room's contents.
 */
export class UseMarks {
  readonly group = new THREE.Group();
  private readonly material: THREE.SpriteMaterial | undefined;
  private readonly items: readonly Usable[];

  constructor(
    items: readonly Usable[],
    private readonly elevation: number,
    private readonly ceilingM: number,
  ) {
    this.group.name = "use-marks";
    this.items = items;
    if (items.length === 0) return;
    this.material = new THREE.SpriteMaterial({ map: markTexture(), transparent: true });
    for (const item of items) {
      const sprite = new THREE.Sprite(this.material);
      sprite.name = `use-mark:${item.id}`;
      sprite.scale.set(USE_MARK_HEIGHT_M / 2, USE_MARK_HEIGHT_M, 1);
      sprite.position.set(item.position[0], elevation, item.position[1]);
      sprite.userData.pick = "label";
      sprite.userData.anchor = item.position;
      this.group.add(sprite);
    }
  }

  /** Sets each mark over its item; `topOf` gives an item's height once its model is there. */
  place(topOf: (id: string) => number | undefined): void {
    this.group.children.forEach((mark, i) => {
      const item = this.items[i];
      if (item) mark.position.y = this.elevation + useMarkHeight(topOf(item.id), this.ceilingM);
    });
  }

  setHidden(hidden: ReadonlySet<string>): void {
    this.group.children.forEach((mark, i) => {
      mark.visible = !hidden.has(this.items[i]?.roomId ?? "");
    });
  }

  dispose(): void {
    this.material?.map?.dispose();
    this.material?.dispose();
  }
}
