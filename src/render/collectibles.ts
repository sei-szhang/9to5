import * as THREE from "three";
import type { Vec2 } from "../core";

/** A collectible lying in the office (SCR-1070): its picture, with sparkles and no overhead mark. */
export interface CollectibleVisual {
  readonly id: string;
  readonly floorId: string;
  readonly roomId: string;
  readonly position: Vec2;
  /** A data URL; drawn as an image, so an SVG runs no script and loads nothing. */
  readonly url: string;
}

const SIZE_M = 0.45;
/** Just clear of the floor and what is painted on it: it lies flat, and is walked over. */
const HEIGHT_M = 0.03;
const SPARKLES = 4;
const SPARKLE_M = 0.26;
/** Seconds of one glint, and between one glint starting and the next. */
const GLINT_S = 0.8;
const STAGGER_S = 0.27;
/** Seconds from one twinkle of the four glints to the next: about 5 of them are quiet. */
const PERIOD_S = 6.6;

/** How bright glint `i` is (0 to 1) at `time`. */
export function glintAt(time: number, i: number): number {
  const t = (time % PERIOD_S) - i * STAGGER_S;
  return t > 0 && t < GLINT_S ? Math.sin((t / GLINT_S) * Math.PI) : 0;
}

function texture(draw: (ctx: CanvasRenderingContext2D, done: () => void) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const ctx = canvas.getContext("2d");
  if (ctx)
    draw(ctx, () => {
      tex.needsUpdate = true;
    });
  return tex;
}

/** A four-pointed glint. */
function sparkleTexture(): THREE.CanvasTexture {
  return texture((ctx) => {
    ctx.fillStyle = "#FFF6C2";
    ctx.strokeStyle = "#C99A00";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 4);
    ctx.quadraticCurveTo(72, 56, 124, 64);
    ctx.quadraticCurveTo(72, 72, 64, 124);
    ctx.quadraticCurveTo(56, 72, 4, 64);
    ctx.quadraticCurveTo(56, 56, 64, 4);
    ctx.fill();
    ctx.stroke();
  });
}

function itemTexture(url: string): THREE.CanvasTexture {
  return texture((ctx, done) => {
    const img = new Image();
    img.onload = () => {
      if (img.width === 0 || img.height === 0) return;
      const fit = Math.min(128 / img.width, 128 / img.height);
      const w = img.width * fit;
      const h = img.height * fit;
      ctx.drawImage(img, (128 - w) / 2, (128 - h) / 2, w, h);
      done();
    };
    img.src = url;
  });
}

/** The picture flat on the floor, its top away from the viewer at the start (north). */
function lying(map: THREE.Texture): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const material = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SIZE_M, SIZE_M), material);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

const sprite = (map: THREE.Texture, size: number): THREE.Sprite => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true }));
  s.scale.set(size, size, 1);
  return s;
};

/** The collectibles of one floor. One that is picked up, or whose room is hidden, does not show. */
export class CollectibleSprites {
  readonly group = new THREE.Group();
  private readonly glint = sparkleTexture();
  private readonly items: {
    v: CollectibleVisual;
    group: THREE.Group;
    picture: ReturnType<typeof lying>;
    glints: THREE.Sprite[];
  }[] = [];
  private hidden: ReadonlySet<string> = new Set();
  private collected: ReadonlySet<string> = new Set();
  private time = 0;

  constructor(visuals: readonly CollectibleVisual[], elevation: number) {
    this.group.name = "collectibles";
    for (const v of visuals) {
      const g = new THREE.Group();
      g.name = `collectible:${v.id}`;
      g.position.set(v.position[0], elevation + HEIGHT_M, v.position[1]);
      const picture = lying(itemTexture(v.url));
      picture.userData.pick = "label";
      picture.userData.anchor = v.position;
      const glints = Array.from({ length: SPARKLES }, (_, i) => {
        const s = sprite(this.glint, SPARKLE_M);
        const a = (i / SPARKLES) * Math.PI * 2 + 0.6;
        s.position.set(Math.cos(a) * 0.34, 0.3 + Math.sin(a) * 0.24, Math.sin(a * 2) * 0.1);
        return s;
      });
      g.add(picture, ...glints);
      this.items.push({ v, group: g, picture, glints });
      this.group.add(g);
    }
    this.update(0);
  }

  setHidden(hidden: ReadonlySet<string>): void {
    this.hidden = hidden;
    this.apply();
  }

  setCollected(collected: ReadonlySet<string>): void {
    this.collected = collected;
    this.apply();
  }

  private apply(): void {
    for (const { v, group } of this.items)
      group.visible = !this.hidden.has(v.roomId) && !this.collected.has(v.id);
  }

  /** Twinkles the sparkles, one after the other, then leaves them dark for a while. */
  update(dt: number): void {
    this.time += dt;
    for (const { glints } of this.items)
      glints.forEach((s, i) => {
        const k = glintAt(this.time, i);
        s.scale.setScalar(SPARKLE_M * (0.2 + 0.8 * k));
        s.material.opacity = k;
      });
  }

  dispose(): void {
    this.glint.dispose();
    for (const { picture, glints } of this.items) {
      picture.material.map?.dispose();
      picture.geometry.dispose();
      for (const s of [picture, ...glints]) s.material.dispose();
    }
  }
}
