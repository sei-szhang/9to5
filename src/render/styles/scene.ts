/** The lights, sky and materials of the style in force. */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PALETTE } from "../palette";
import type { QualityPreset } from "../renderer/types";
import { styleId } from "./current";
import { styledMaterial, type SurfaceKind, type SurfaceLook } from "./surfaces";

/** What a style changes about the scene as a whole. */
export interface SceneLights {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly hemi: THREE.HemisphereLight;
  readonly sun: THREE.DirectionalLight;
}

/** What shows where nothing is drawn (third person). */
export function backgroundColor(): string {
  if (styleId() === "toybox") return PALETTE.background;
  return styleId() === "storybook" ? "#05030c" : "#14181d";
}

/** The style's own surfaces, or undefined for the plain ones. */
function surfaceLook(quality: QualityPreset): SurfaceLook | undefined {
  const id = styleId();
  if (id === "comic" || id === "pixel") return id;
  if (id === "storybook") return quality === "low" ? undefined : id;
  // Lifelike: Low keeps the plain surfaces; Medium draws the patterns; High adds gloss.
  if (id !== "lifelike" || quality === "low") return undefined;
  return quality === "high" ? "shine" : "matte";
}

/** Whether the style casts shadows at all; the preset decides the rest. */
export function styleShadows(): boolean {
  return styleId() !== "pixel";
}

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

/** Sky and ground fill, then sun, for the styles that do not use the plain lights. */
const LIGHTS: Partial<Record<SurfaceLook, readonly [number, number]>> = {
  // Reflections give some of the fill light on High.
  shine: [0.75, 2.6],
  matte: [1.15, 2.6],
  comic: [1.5, 1.9],
  pixel: [1.5, 1.7],
  storybook: [1.05, 1.3],
};

/** Sets the lights, reflections and tone mapping of the style in force. */
export function lightScene(at: SceneLights, quality: QualityPreset): void {
  const look = surfaceLook(quality);
  const warm = look === "matte" || look === "shine";
  const [fill, sun] = (look && LIGHTS[look]) ?? [1.6, 1.4];
  const dusk = look === "storybook";
  at.renderer.toneMapping = warm || dusk ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  at.renderer.toneMappingExposure = dusk ? 1.15 : 1;
  at.renderer.shadowMap.type = THREE.PCFShadowMap;
  at.sun.shadow.radius = styleId() === "lifelike" ? 5 : 1;
  at.scene.environment = look === "shine" ? environmentFor(at.renderer) : null;
  at.scene.environmentIntensity = 0.3;
  at.hemi.color.set(dusk ? "#b9a8ff" : warm ? "#dfeaff" : "#ffffff");
  at.hemi.groundColor.set(dusk ? "#4a2c22" : warm ? "#6b5a48" : "#8a8f98");
  at.hemi.intensity = fill;
  at.sun.color.set(dusk ? "#ffc07a" : warm ? "#ffe4bf" : "#ffffff");
  at.sun.intensity = sun;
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
  const look = surfaceLook(quality);
  if (!look) return;
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mesh = o as THREE.Mesh;
    const source = mesh.material;
    if (!(source instanceof THREE.MeshLambertMaterial) || source.transparent) return;
    let material = made.get(source);
    if (!material) {
      material = styledMaterial(source, surfaceOf(mesh, source), look);
      made.set(source, material);
    }
    mesh.material = material;
    mesh.receiveShadow = true;
  });
}
