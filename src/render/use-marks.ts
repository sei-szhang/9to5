import { skin } from "./styles/current";
import * as THREE from "three";
import { FLAG_PATH, type Vec2 } from "../core";

/** A place that can carry an overhead mark: a shelf, a parcel, their computer, a goal room. */
export interface Usable {
  readonly id: string;
  readonly floorId: string;
  readonly roomId: string;
  /** Plan center of the item. */
  readonly position: Vec2;
  /** A mark it always carries (the player's computer). */
  readonly mark?: OverheadMark;
  /** A world's own character for the computer's mark (SCR-2000). */
  readonly glyph?: string;
}

/** Overhead: a new task "!", an objective's flag, something to read "i", or the player's computer. */
export type OverheadMark = "!" | "flag" | "i" | "computer";

/** A key in the marks that makes the computer's mark pulse: something there is waiting (SCR-1010). */
export const COMPUTER_CALL = "computer:call";

/** Height and width of a mark's sprite (m). */
export const USE_MARK_HEIGHT_M = 0.6;
/** Space between the top of an item and the bottom of its mark (m). */
const GAP_M = 0.12;
/** Where the top of an item is taken to be when it has no furnishing to measure (m). */
const DEFAULT_TOP_M = 1.2;
/** The computer's own character, so it reads apart from the quest marks. */
const COMPUTER_GLYPH = "@";

/** The blue of the "i", a disc so it reads apart from the cyan "@" and the yellow marks. */
const INFO_FILL = "#2563EB";

/** A white "i" on a blue disc, rimmed white then dark so it shows on any wall. */
function drawInfo(ctx: CanvasRenderingContext2D): void {
  const disc = (radius: number, fill: string, y = 64): void => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(64, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  disc(52, "#14213D");
  disc(47, "#FFFFFF");
  disc(41, INFO_FILL);
  // Drawn as shapes, since a font's "i" can look like an "l" at this size.
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(57, 56, 14, 40);
  disc(9, "#FFFFFF", 41);
}

/**
 * The flag of a task objective, `size` pixels high in the middle of a mark, rimmed like the
 * characters so it reads in every style.
 */
function drawFlag(ctx: CanvasRenderingContext2D, size: number, rim: string, width: number): void {
  const flag = new Path2D(FLAG_PATH);
  const scale = size / 20;
  ctx.save();
  // The shape spans 4 to 21 across and 2 to 22 down.
  ctx.translate(64 - 12.5 * scale, 64 - 12 * scale);
  ctx.scale(scale, scale);
  ctx.strokeStyle = rim;
  ctx.lineWidth = width / scale;
  ctx.stroke(flag);
  ctx.fill(flag);
  ctx.restore();
}

/** An eleven-pointed star around the middle of a mark. */
function burst(ctx: CanvasRenderingContext2D): void {
  for (let i = 0; i < 22; i += 1) {
    const r = i % 2 ? 44 : 61;
    const a = (i * Math.PI) / 11;
    ctx[i ? "lineTo" : "moveTo"](64 + r * Math.cos(a), 64 + r * Math.sin(a));
  }
  ctx.closePath();
}

/** A mark's picture: a character with a dark rim, so it contrasts with any wall. */
function markTexture(mark: OverheadMark, own?: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx && mark === "i") drawInfo(ctx);
  else if (ctx) {
    const { font, mark: look } = skin();
    if (look.plate) {
      ctx.fillStyle = look.plate;
      ctx.strokeStyle = look.rim;
      ctx.lineWidth = 6;
      ctx.beginPath();
      if (look.burst) burst(ctx);
      else ctx.arc(64, 64, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = mark === "computer" ? look.computer : look.quest;
    ctx.strokeStyle = look.plate ?? look.rim;
    ctx.lineJoin = "round";
    ctx.font = `900 ${look.plate ? "78" : "112"}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = look.plate ? 0.1 : 14;
    if (mark === "flag") {
      drawFlag(ctx, look.plate ? 64 : 92, look.plate ?? look.rim, ctx.lineWidth);
    } else {
      const glyph = mark === "computer" ? (own ?? COMPUTER_GLYPH) : mark;
      // A wide character or emoji is squeezed to fit the plate.
      ctx.strokeText(glyph, 64, 68, 100);
      ctx.fillText(glyph, 64, 68, 100);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** The sprite materials of the marks, made on first use and shared by their sprites. */
export class MarkMaterials {
  private readonly made = new Map<string, THREE.SpriteMaterial>();

  constructor(private readonly depthTest = true) {}

  get(mark: OverheadMark, glyph?: string): THREE.SpriteMaterial {
    const key = `${mark}:${glyph ?? ""}`;
    let m = this.made.get(key);
    if (!m) {
      m = new THREE.SpriteMaterial({
        map: markTexture(mark, glyph),
        transparent: true,
        depthTest: this.depthTest,
      });
      this.made.set(key, m);
    }
    return m;
  }

  dispose(): void {
    for (const m of this.made.values()) {
      m.map?.dispose();
      m.dispose();
    }
    this.made.clear();
  }
}

/** Height of the mark's center above the floor, kept under the ceiling. */
export function useMarkHeight(topM: number | undefined, ceilingM: number): number {
  const half = USE_MARK_HEIGHT_M / 2;
  return Math.min((topM ?? DEFAULT_TOP_M) + GAP_M + half, ceilingM - half);
}

/**
 * The marks over the items and goal rooms of one floor. An item without a mark shows nothing. A
 * click on a mark counts as a click on its item; a mark hides with its room's contents.
 */
export class UseMarks {
  readonly group = new THREE.Group();
  private readonly materials = new MarkMaterials();
  private hidden: ReadonlySet<string> = new Set();
  private readonly shown: boolean[];
  private readonly sprites: THREE.Sprite[] = [];
  private calling = false;

  constructor(
    private readonly items: readonly Usable[],
    private readonly elevation: number,
    private readonly ceilingM: number,
    marks: ReadonlyMap<string, OverheadMark> = new Map(),
  ) {
    this.group.name = "use-marks";
    for (const item of items) {
      const sprite = new THREE.Sprite();
      sprite.scale.set(USE_MARK_HEIGHT_M, USE_MARK_HEIGHT_M, 1);
      sprite.position.set(item.position[0], elevation, item.position[1]);
      sprite.userData.pick = "label";
      sprite.userData.anchor = item.position;
      this.sprites.push(sprite);
      this.group.add(sprite);
    }
    this.shown = items.map(() => false);
    this.setMarks(marks);
  }

  /** Sets which items carry a mark; an item's own `mark` (the computer's) always stays. */
  setMarks(marks: ReadonlyMap<string, OverheadMark>): void {
    this.calling = marks.has(COMPUTER_CALL);
    this.sprites.forEach((sprite, i) => {
      const item = this.items[i];
      if (!item) return;
      const mark = item.mark ?? marks.get(item.id);
      this.shown[i] = mark !== undefined;
      sprite.name = `use-mark:${item.id}:${mark ?? "none"}`;
      if (mark)
        sprite.material = this.materials.get(mark, mark === "computer" ? item.glyph : undefined);
    });
    this.showAll();
  }

  /** Grows and shrinks the computer's mark while it calls, at time `ms`. */
  tick(ms: number): void {
    const size = USE_MARK_HEIGHT_M * (this.calling ? 1.3 + 0.3 * Math.sin(ms / 180) : 1);
    this.sprites.forEach((sprite, i) => {
      if (this.items[i]?.mark === "computer") sprite.scale.set(size, size, 1);
    });
  }

  /** Sets each mark over its item; `topOf` gives an item's height once its model is there. */
  place(topOf: (id: string) => number | undefined): void {
    this.group.children.forEach((mark, i) => {
      const item = this.items[i];
      if (item) mark.position.y = this.elevation + useMarkHeight(topOf(item.id), this.ceilingM);
    });
  }

  setHidden(hidden: ReadonlySet<string>): void {
    this.hidden = hidden;
    this.showAll();
  }

  private showAll(): void {
    this.group.children.forEach((mark, i) => {
      mark.visible = this.shown[i] === true && !this.hidden.has(this.items[i]?.roomId ?? "");
    });
  }

  dispose(): void {
    this.materials.dispose();
  }
}
