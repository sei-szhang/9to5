/**
 * The Pixel figure: a 20 by 28 sprite, painted from the person's look, that always faces the
 * camera. It bobs as it walks; it has no limbs to swing.
 */
import * as THREE from "three";
import type { LookParams, Mood } from "../../core";
import type { Figure } from "../figure";

const WIDTH = 20;
const HEIGHT = 28;
/** Height of the sprite in the unscaled world, meters. */
const HEIGHT_M = 1.65;
const OUTLINE = [22, 20, 34, 255];

type Rect = readonly [x: number, y: number, w: number, h: number, color: string];

const shade = (color: string, k: number): string =>
  `#${new THREE.Color(color).multiplyScalar(k).getHexString()}`;

/** A small, steady number from a look, to vary hair. */
function hash(look: LookParams): number {
  let h = 0;
  for (const c of look.clothingColor + look.skinColor + look.hairColor + look.top)
    h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** The mouth, by expression. */
const MOUTHS: Readonly<Record<Mood, readonly Rect[]>> = {
  "very-sad": [
    [8, 11, 4, 1, "#7a2f2c"],
    [7, 12, 1, 1, "#7a2f2c"],
    [12, 12, 1, 1, "#7a2f2c"],
    [7, 10, 1, 1, "#35a2ff"],
  ],
  sad: [
    [8, 11, 4, 1, "#7a2f2c"],
    [7, 12, 1, 1, "#7a2f2c"],
    [12, 12, 1, 1, "#7a2f2c"],
  ],
  neutral: [[8, 12, 4, 1, "#7a2f2c"]],
  happy: [
    [7, 11, 1, 1, "#7a2f2c"],
    [12, 11, 1, 1, "#7a2f2c"],
    [8, 12, 4, 1, "#7a2f2c"],
  ],
  "very-happy": [
    [7, 11, 6, 1, "#7a2f2c"],
    [8, 12, 4, 1, "#ffffff"],
  ],
};

/** The rectangles of a person, back to front. */
export function pixelPerson(look: LookParams, mood: Mood = "neutral"): Rect[] {
  const skirt = look.top === "dress" || (look.bottom !== "pants" && look.bottom !== "shorts");
  const hair = look.hasHair ? look.hairColor : shade(look.skinColor, 0.85);
  const legs = skirt || look.bottom === "shorts" ? look.skinColor : look.bottomColor;
  const skin = look.skinColor;
  const top = look.clothingColor;
  const rects: Rect[] = [
    [6, 20, 3, 6, legs],
    [11, 20, 3, 6, legs],
    [5, 26, 4, 2, "#23262b"],
    [11, 26, 4, 2, "#23262b"],
    [5, 14, 10, 7, top],
    [5, 19, 10, 2, look.top === "dress" ? top : look.bottomColor],
    [3, 14, 2, 6, shade(top, 0.75)],
    [15, 14, 2, 6, shade(top, 0.75)],
    [3, 19, 2, 2, skin],
    [15, 19, 2, 2, skin],
  ];
  if (skirt) rects.push([4, 20, 12, 3, look.top === "dress" ? top : look.bottomColor]);
  if (look.top === "suit") rects.push([9, 14, 2, 1, "#ffffff"], [9, 15, 2, 4, "#8c2433"]);
  rects.push(
    [5, 3, 10, 11, skin],
    [4, 5, 1, 7, skin],
    [15, 5, 1, 7, skin],
    [5, 2, 10, 3, hair],
    [4, 3, 2, 6, hair],
    [14, 3, 2, 6, hair],
    [7, 1, 7, 2, hair],
    [7, 8, 2, 2, "#1d2026"],
    [11, 8, 2, 2, "#1d2026"],
    [7, 8, 1, 1, "#ffffff"],
    [11, 8, 1, 1, "#ffffff"],
    ...MOUTHS[mood],
  );
  if (hash(look) % 2) rects.push([4, 9, 2, 6, hair], [14, 9, 2, 6, hair]);
  return rects;
}

/** A one-pixel dark line around what is painted. */
function outline(g: CanvasRenderingContext2D): void {
  const from = g.getImageData(0, 0, WIDTH, HEIGHT);
  const to = g.getImageData(0, 0, WIDTH, HEIGHT);
  const solid = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT && (from.data[(y * WIDTH + x) * 4 + 3] ?? 0) > 0;
  for (let y = 0; y < HEIGHT; y += 1)
    for (let x = 0; x < WIDTH; x += 1)
      if (!solid(x, y) && [-1, 1].some((d) => solid(x + d, y) || solid(x, y + d)))
        to.data.set(OUTLINE, (y * WIDTH + x) * 4);
  g.putImageData(to, 0, 0);
}

function paint(look: LookParams, mood: Mood | undefined): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const g = canvas.getContext("2d");
  if (g) {
    for (const [x, y, w, h, color] of pixelPerson(look, mood)) {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    }
    outline(g);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = texture.minFilter = THREE.NearestFilter;
  return texture;
}

/** Builds the sprite of one look. */
export function buildPixelFigure(look: LookParams, mood?: Mood): Figure {
  const material = new THREE.SpriteMaterial({ map: paint(look, mood), alphaTest: 0.5 });
  const sprite = new THREE.Sprite(material);
  sprite.center.set(0.5, 0);
  sprite.scale.set((HEIGHT_M * WIDTH) / HEIGHT, HEIGHT_M, 1);
  sprite.userData.figure = true;
  const torso = new THREE.Group();
  torso.name = "torso";
  torso.userData.restY = 0;
  torso.add(sprite);
  let shown = mood;
  const setMood = (next: Mood): void => {
    if (next === shown) return;
    shown = next;
    material.map?.dispose();
    material.map = paint(look, next);
  };
  return { parts: [torso], torso, limbs: [], setMood };
}
