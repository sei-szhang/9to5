import * as THREE from "three";
import type { GeometryDescription } from "../world";
import { PALETTE } from "./palette";

/** Plaque size in meters. */
const PLAQUE = { width: 0.5, height: 0.28 } as const;

/** Draws a room plaque (label and optional subtext) to a canvas texture. */
function plaqueTexture(
  text: string,
  subtext: string | undefined,
  closed: boolean,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = closed ? PALETTE.restricted : "#2b2f36";
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 64px sans-serif";
    ctx.fillText(text.slice(0, 8), 128, subtext ? 56 : 72);
    if (subtext) {
      ctx.font = "28px sans-serif";
      ctx.fillText(subtext.slice(0, 18), 128, 112);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** One plane per plaque, facing out of the room (doc 07 §2). */
export function plaqueMeshes(
  plaques: GeometryDescription["plaques"],
  elevation: number,
): THREE.Mesh[] {
  const geometry = new THREE.PlaneGeometry(PLAQUE.width, PLAQUE.height);
  return plaques.map((p) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ map: plaqueTexture(p.text, p.subtext, p.closed) }),
    );
    mesh.position.set(p.position[0], p.position[1] + elevation, p.position[2]);
    mesh.rotation.y = p.rotationY;
    mesh.name = `plaque:${p.text}`;
    return mesh;
  });
}
