import {
  placeWindows,
  type FloorModel,
  type PlanMesh,
  type WindowConfig,
  type WindowPlacement,
} from "../../world";
import { type Vec2 } from "../../core";
import * as THREE from "three";
import { PALETTE } from "../palette";
import { planGeometry } from "../meshes";

/** Box kinds that belong to a door: a click on them selects that door (issue #20). */
/** Far enough to reach the horizon from inside any building. */
const OUTDOOR_RADIUS_M = 500;

/** A hidden room's shade, with a hole for each view through a window door (SCR-1131). */
export function shade(slab: FloorModel["geometry"]["slabs"][number]): PlanMesh {
  if (slab.views.length === 0) return slab;
  const points = (p: readonly Vec2[]): THREE.Vector2[] =>
    p.map(([x, z]) => new THREE.Vector2(x, z));
  const outline: Vec2[] = [];
  for (let i = 0; i < slab.positions.length; i += 2)
    outline.push([slab.positions[i] ?? 0, slab.positions[i + 1] ?? 0]);
  const all = [...outline, ...slab.views.flat()];
  const faces = THREE.ShapeUtils.triangulateShape(points(outline), slab.views.map(points));
  return { positions: Float32Array.from(all.flat()), indices: Uint32Array.from(faces.flat()) };
}

/** The land around the building, shown in first person only: what the windows look out on. */
export function outdoorGround(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(OUTDOOR_RADIUS_M, 48),
    new THREE.MeshBasicMaterial({ color: PALETTE.outdoorGround }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  return mesh;
}

/** The windows of one floor, or none when its finishes ask for none. */
export function floorWindows(
  model: FloorModel,
  config: WindowConfig | undefined,
): WindowPlacement[] | undefined {
  if (!config) return undefined;
  const { walls } = model.geometry;
  return placeWindows(model.floorId, walls, model.rooms, config, model.wallHeightM).placements;
}

/** A flat ring mesh, for target markers. */
export function ring(inner: number, outer: number, color: string): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(inner, outer, 32),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  return mesh;
}

/** Moves a ring to a point on the floor. */
export function placeRing(mesh: THREE.Mesh, at: Vec2 | undefined, y: number): void {
  mesh.visible = at !== undefined;
  if (at) mesh.position.set(at[0], y, at[1]);
}

/** A dark slab under the whole building footprint, slightly below the room slabs. */
/** A ceiling over every room at wall height, shown in first person only. */
export function ceilingPlane(slabs: FloorModel["geometry"]["slabs"], y: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    planGeometry(slabs, y),
    // Unlit: a ceiling faces away from the sun and would otherwise come out near black.
    new THREE.MeshBasicMaterial({ color: PALETTE.ceiling, side: THREE.DoubleSide }),
  );
  mesh.name = "ceiling";
  return mesh;
}

/** The floor plane under a room or building. */
export function groundPlane(model: FloorModel, elevation: number): THREE.Mesh {
  const g = model.grid;
  const w = g.width * g.cellM;
  const h = g.height * g.cellM;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshLambertMaterial({ color: PALETTE.ground }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(g.origin[0] + w / 2, elevation - 0.01, g.origin[1] + h / 2);
  mesh.receiveShadow = true;
  return mesh;
}
