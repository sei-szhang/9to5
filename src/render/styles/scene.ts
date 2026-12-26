/** The lights, sky and materials of the style in force. */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PALETTE } from "../palette";
import type { QualityPreset } from "../renderer/types";
import { styleId } from "./current";
import { lifelikeMaterial, type SurfaceKind } from "./lifelike-surfaces";

/** What a style changes about the scene as a whole. */
export interface SceneLights {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly hemi: THREE.HemisphereLight;
  readonly sun: THREE.DirectionalLight;
}

/** What shows where nothing is drawn (third person). */
export function backgroundColor(): string {
  return styleId() === "lifelike" ? "#14181d" : PALETTE.background;
}

/** Low keeps the plain surfaces; Medium draws the patterns; High adds gloss and reflections. */
const patterned = (quality: QualityPreset): boolean =>
  styleId() === "lifelike" && quality !== "low";
const glossy = (quality: QualityPreset): boolean => patterned(quality) && quality === "high";

let environment: { renderer: THREE.WebGLRenderer; map: THREE.Texture } | undefined;

function environmentFor(renderer: THREE.WebGLRenderer): THREE.Texture {
  if (environment?.renderer !== renderer) {
    environment?.map.dispose();
    const generator = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    environment = { renderer, map: generator.fromScene(room, 0.04).texture };
    room.dispose();
    generator.dispose();
  }
  return environment.map;
}

/** Sets the lights, reflections and tone mapping of the style in force. */
export function lightScene(at: SceneLights, quality: QualityPreset): void {
  const full = patterned(quality);
  const lifelike = styleId() === "lifelike";
  at.renderer.toneMapping = full ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  at.renderer.shadowMap.type = THREE.PCFShadowMap;
  at.sun.shadow.radius = lifelike ? 5 : 1;
  at.scene.environment = glossy(quality) ? environmentFor(at.renderer) : null;
  at.scene.environmentIntensity = 0.3;
  at.hemi.color.set(full ? "#dfeaff" : "#ffffff");
  at.hemi.groundColor.set(full ? "#6b5a48" : "#8a8f98");
  // Reflections give some of the fill light on High.
  at.hemi.intensity = glossy(quality) ? 0.75 : full ? 1.15 : 1.6;
  at.sun.color.set(full ? "#ffe4bf" : "#ffffff");
  at.sun.intensity = full ? 2.6 : 1.4;
}

const made = new WeakMap<THREE.Material, THREE.Material>();

function surfaceOf(mesh: THREE.Mesh, material: THREE.Material): SurfaceKind {
  if (material.customProgramCacheKey().startsWith("wall")) return "wall";
  return mesh.userData.surface === "floor" ? "floor" : "object";
}

/**
 * Gives every solid Lambert surface under `root` the style's own material. See-through ones
 * (glass, faded walls) stay as they are: the code that fades them swaps materials itself.
 */
export function dressSurfaces(root: THREE.Object3D, quality: QualityPreset): void {
  if (!patterned(quality)) return;
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mesh = o as THREE.Mesh;
    const source = mesh.material;
    if (!(source instanceof THREE.MeshLambertMaterial) || source.transparent) return;
    let material = made.get(source);
    if (!material) {
      material = lifelikeMaterial(source, surfaceOf(mesh, source), glossy(quality));
      made.set(source, material);
    }
    mesh.material = material;
    mesh.receiveShadow = true;
  });
}
