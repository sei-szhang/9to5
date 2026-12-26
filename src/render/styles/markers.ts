/** The floor markers of Sketch, Noir, Papercraft and Cyber, drawn flat with their front on +x. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Skin } from "./skin";

const flat = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => {
  const out = geometry.index ? geometry.toNonIndexed() : geometry;
  if (out !== geometry) geometry.dispose();
  out.deleteAttribute("uv");
  return out;
};

/** A triangle pointing along +x, its tip at `tip`. */
const point = (tip: number, size: number): THREE.BufferGeometry =>
  new THREE.RingGeometry(0, size, 3).translate(tip - size, 0, 0);

/** Two uneven pencil loops and an arrow. */
function scribble(player: boolean): THREE.BufferGeometry[] {
  const loops = [0, 1].map((k) => {
    const loop = new THREE.RingGeometry(0.47, 0.5, 40, 1, 0.5 + k * 0.2, 5.4);
    return loop.scale(1 + k * 0.07, 1 - k * 0.04, 1).rotateZ(k * 0.3);
  });
  return player ? [...loops, point(0.82, 0.14)] : loops;
}

/** A pool of spotlight. */
function spot(player: boolean): THREE.BufferGeometry[] {
  const pool = new THREE.CircleGeometry(0.55, 40);
  return player ? [pool, point(0.86, 0.12)] : [pool];
}

/** A folded paper arrowhead. */
function fold(): THREE.BufferGeometry[] {
  const shape = new THREE.Shape();
  shape.moveTo(0.78, 0);
  shape.lineTo(0.18, 0.36);
  shape.lineTo(0.36, 0);
  shape.lineTo(0.18, -0.36);
  return [new THREE.ShapeGeometry(shape)];
}

/** Three arcs of a hexagon ring. */
function hex(player: boolean): THREE.BufferGeometry[] {
  const arcs = [0, 1, 2].map(
    (i) => new THREE.RingGeometry(0.5, 0.57, 3, 1, (i * Math.PI * 2) / 3 + 0.25, 1.6),
  );
  return player ? [...arcs, new THREE.RingGeometry(0.38, 0.41, 6), point(0.84, 0.14)] : arcs;
}

const SHAPES = { scribble, spot, fold, hex } as const;

/** The marker of a style that has one here, else undefined. */
export function styledMarker(
  marker: Skin["marker"],
  color: string,
  player: boolean,
): THREE.Mesh | undefined {
  if (marker !== "scribble" && marker !== "spot" && marker !== "fold" && marker !== "hex")
    return undefined;
  const parts = SHAPES[marker](player).map(flat);
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const pool = marker === "spot";
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: pool ? (player ? 0.55 : 0.25) : player ? 1 : 0.75,
      depthWrite: false,
    }),
  );
  mesh.name = "facing-arrow";
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.022;
  return mesh;
}
