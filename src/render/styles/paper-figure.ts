/**
 * The Papercraft figure: a flat cut-out of colored sheets with white edges and soft shadows, stood
 * up to face the camera.
 */
import * as THREE from "three";
import type { LookParams, Mood } from "../../core";
import { shade, type Figure } from "../figure";
import { lookHash, spriteFigure } from "./rig";

const WIDTH = 200;
const HEIGHT = 300;
/** Height of the card in the unscaled world, meters. */
const HEIGHT_M = 1.85;

/** One sheet of paper: a polygon, or a circle given as [x, y, radius]. */
export interface Sheet {
  readonly points: readonly number[];
  readonly color: string;
}

/** The sheets of a person, back to front. */
export function paperSheets(look: LookParams): Sheet[] {
  const skirt = look.top === "dress" || (look.bottom !== "pants" && look.bottom !== "shorts");
  const top = look.clothingColor;
  const lower = look.top === "dress" ? top : look.bottomColor;
  const legs = skirt || look.bottom === "shorts" ? look.skinColor : look.bottomColor;
  const sheets: Sheet[] = [];
  const add = (color: string, ...points: number[]): void => {
    sheets.push({ points, color });
  };
  if (look.hasHair && lookHash(look) % 2)
    add(look.hairColor, 46, 120, 44, 60, 70, 24, 130, 24, 156, 60, 154, 120);
  add(legs, 70, 200, 94, 200, 90, 280, 72, 280);
  add(legs, 106, 200, 130, 200, 128, 280, 110, 280);
  add("#3b3f46", 64, 276, 94, 276, 94, 292, 58, 292);
  add("#3b3f46", 106, 276, 136, 276, 142, 292, 106, 292);
  if (skirt) add(lower, 66, 186, 134, 186, 158, 240, 42, 240);
  add(shade(top, 0.8), 70, 130, 40, 194, 58, 202, 84, 154);
  add(shade(top, 0.8), 130, 130, 160, 194, 142, 202, 116, 154);
  add(top, 70, 126, 130, 126, 140, 204, 60, 204);
  if (look.top === "suit") {
    add("#fffaf0", 86, 128, 114, 128, 100, 166);
    add("#c0392b", 96, 132, 104, 132, 108, 170, 100, 180, 92, 170);
  }
  add(look.skinColor, 100, 76, 52);
  if (look.hasHair) add(look.hairColor, 46, 76, 54, 36, 84, 18, 120, 18, 150, 38, 154, 76, 104, 50);
  return sheets;
}

/** How high the middle of the mouth bends, by expression. */
const BEND: Readonly<Record<Mood, number>> = {
  "very-sad": -14,
  sad: -7,
  neutral: 0,
  happy: 9,
  "very-happy": 16,
};

function trace(g: CanvasRenderingContext2D, points: readonly number[]): void {
  g.beginPath();
  if (points.length === 3) g.arc(points[0] ?? 0, points[1] ?? 0, points[2] ?? 0, 0, Math.PI * 2);
  else
    for (let i = 0; i < points.length; i += 2) {
      if (i === 0) g.moveTo(points[0] ?? 0, points[1] ?? 0);
      else g.lineTo(points[i] ?? 0, points[i + 1] ?? 0);
    }
  g.closePath();
}

function cut(g: CanvasRenderingContext2D, sheet: Sheet): void {
  // The white edge of the cut, with the sheet's shadow on the ones behind.
  g.save();
  g.shadowColor = "rgba(0,0,0,.35)";
  g.shadowOffsetX = 4;
  g.shadowOffsetY = 5;
  g.shadowBlur = 2;
  g.lineJoin = "round";
  g.lineWidth = 9;
  g.strokeStyle = "#fffaf0";
  trace(g, sheet.points);
  g.stroke();
  g.restore();
  trace(g, sheet.points);
  g.fillStyle = sheet.color;
  g.fill();
}

function face(g: CanvasRenderingContext2D, mood: Mood): void {
  const dot = (x: number, y: number, r: number, color: string): void => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  for (const x of [82, 118]) dot(x, 82, 6, "#2b2b2b");
  for (const x of [68, 132]) dot(x, 98, 9, "rgba(232,100,100,.55)");
  g.strokeStyle = "#7a2f2c";
  g.lineWidth = 5;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(86, 108);
  g.quadraticCurveTo(100, 108 + BEND[mood], 114, 108);
  g.stroke();
}

function paint(look: LookParams, mood: Mood | undefined): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const g = canvas.getContext("2d");
  if (g) {
    for (const sheet of paperSheets(look)) cut(g, sheet);
    face(g, mood ?? "neutral");
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Builds the cut-out of one look. */
export function buildPaperFigure(look: LookParams, mood?: Mood): Figure {
  const size = { width: (HEIGHT_M * WIDTH) / HEIGHT, height: HEIGHT_M };
  return spriteFigure((next) => paint(look, next), size, mood);
}
