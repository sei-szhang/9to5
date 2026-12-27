/**
 * Storybook's lanterns: one on each side of every door, with a pool of light on the floor under
 * it. They are bright materials, not lights, so a floor with hundreds of doors costs three draws.
 */
import * as THREE from "three";
import { calmer } from "./effects";
import type { DynamicDoor } from "../../world";

/** Height of a flame above the floor, and how far it sits from the door and the wall (m). */
const HEIGHT_M = 2;
const BESIDE_M = 0.24;
const OUT_M = 0.16;

function glowTexture(): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  if (!g) return null;
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(255, 160, 60, 0.55)");
  fade.addColorStop(1, "rgba(255, 160, 60, 0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Where the lanterns of the doors hang, plan meters. */
export function lanternSpots(doors: readonly DynamicDoor[]): [number, number][] {
  return doors.flatMap(({ door }) =>
    [-1, 1].map((face): [number, number] => {
      const beside = door.width / 2 + BESIDE_M;
      return [
        door.center[0] + door.dir[0] * beside + door.normal[0] * OUT_M * face,
        door.center[1] + door.dir[1] * beside + door.normal[1] * OUT_M * face,
      ];
    }),
  );
}

/** The lanterns of one floor, or undefined where it has no doors. */
export function lanternGroup(
  doors: readonly DynamicDoor[],
  elevation: number,
): THREE.Group | undefined {
  const spots = lanternSpots(doors);
  if (spots.length === 0) return undefined;
  const group = new THREE.Group();
  group.name = "lanterns";
  const place = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    y: number,
  ): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
    const m = new THREE.Matrix4();
    spots.forEach(([x, z], i) => {
      mesh.setMatrixAt(i, m.makeTranslation(x, elevation + y, z));
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
    return mesh;
  };
  // Brighter than white, so the bloom picks the flames out.
  const flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3.2, 1) });
  const flames = place(new THREE.SphereGeometry(0.085, 8, 8), flame, HEIGHT_M);
  const iron = new THREE.MeshBasicMaterial({ color: "#1a120c" });
  place(new THREE.CylinderGeometry(0.11, 0.06, 0.12, 8), iron, HEIGHT_M - 0.13);
  const pool = new THREE.MeshBasicMaterial({
    map: glowTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  place(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), pool, 0.014);
  // The flames gutter and the pools of light with them, unless less motion was asked for.
  if (!calmer())
    flames.onBeforeRender = () => {
      const t = performance.now() / 1000;
      const k = 0.85 + 0.09 * Math.sin(t * 11) + 0.06 * Math.sin(t * 27);
      flame.color.setRGB(6, 3.2, 1).multiplyScalar(k);
      pool.opacity = k;
    };
  return group;
}
