/** The lights, sky and materials of the style in force. */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { StyleId } from "../../core";
import type { QualityPreset } from "../renderer/types";
import { styleId } from "./current";
import { styledMaterial, unlitHaze, type SurfaceKind, type SurfaceLook } from "./surfaces";
import type { Daylight } from "./daylight";

/** What a style changes about the scene as a whole. */
export interface SceneLights {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly hemi: THREE.HemisphereLight;
  readonly sun: THREE.DirectionalLight;
}

/** The sky of each style whose sky is not a plain dark gray. */
const SKIES: Partial<Record<StyleId, string>> = {
  storybook: "#05030c",
  sketch: "#e9e3d2",
  noir: "#08080a",
  papercraft: "#c9b48f",
  cyber: "#07030f",
};

/** What shows where nothing is drawn (third person). */
export function backgroundColor(): string {
  return SKIES[styleId()] ?? "#14181d";
}

/** The style's own surfaces, or undefined for the plain ones. */
function surfaceLook(quality: QualityPreset): SurfaceLook | undefined {
  const id = styleId();
  // Low keeps the plain surfaces where the patterns are detail only; elsewhere they are the look.
  if (quality === "low" && (id === "lifelike" || id === "storybook")) return undefined;
  if (id !== "lifelike") return id;
  // Lifelike: Medium draws the patterns; High adds gloss.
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

/** The lights of a look: a sky and ground fill, then the sun. */
interface Lighting {
  readonly fill: number;
  readonly sun: number;
  readonly sky?: string;
  readonly ground?: string;
  readonly sunColor?: string;
  /** Film-like tone mapping, at this exposure. */
  readonly exposure?: number;
}

const WARM = { sky: "#dfeaff", ground: "#6b5a48", sunColor: "#ffe4bf", exposure: 1 };

const PLAIN: Lighting = { fill: 1.6, sun: 1.4 };

const LIGHTS: Readonly<Record<SurfaceLook, Lighting>> = {
  // Reflections give some of the fill light on High.
  shine: { fill: 0.75, sun: 2.6, ...WARM },
  matte: { fill: 1.15, sun: 2.6, ...WARM },
  comic: { fill: 1.5, sun: 1.9 },
  pixel: { fill: 1.5, sun: 1.7 },
  storybook: {
    fill: 1.05,
    sun: 1.3,
    sky: "#b9a8ff",
    ground: "#4a2c22",
    sunColor: "#ffc07a",
    exposure: 1.15,
  },
  sketch: { fill: 2, sun: 1.4 },
  noir: { fill: 1.2, sun: 2.8, sunColor: "#fff6e6" },
  papercraft: { fill: 1.6, sun: 1.6, ground: "#b59a7a", sunColor: "#fff0d6" },
  cyber: { fill: 2.2, sun: 1.5, sky: "#cfeaff", ground: "#8a5aaa", sunColor: "#ffd0f0" },
};

/** Sets the lights, reflections and tone mapping of the style in force. */
export function lightScene(at: SceneLights, quality: QualityPreset): BaseLight {
  const look = surfaceLook(quality);
  const light = look ? LIGHTS[look] : PLAIN;
  at.renderer.toneMapping = light.exposure ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  at.renderer.toneMappingExposure = light.exposure ?? 1;
  at.renderer.shadowMap.type = THREE.PCFShadowMap;
  at.sun.shadow.radius = styleId() === "lifelike" ? 5 : 1;
  at.scene.environment = look === "shine" ? environmentFor(at.renderer) : null;
  at.scene.environmentIntensity = ENVIRONMENT;
  at.hemi.color.set(light.sky ?? "#ffffff");
  at.hemi.groundColor.set(light.ground ?? "#8a8f98");
  at.hemi.intensity = light.fill;
  at.sun.color.set(light.sunColor ?? "#ffffff");
  at.sun.intensity = light.sun;
  return {
    sky: at.hemi.color.clone(),
    ground: at.hemi.groundColor.clone(),
    fill: light.fill,
    sunColor: at.sun.color.clone(),
    sun: light.sun,
  };
}

/** A style's lights before the hour changes them. */
export interface BaseLight {
  readonly sky: THREE.Color;
  readonly ground: THREE.Color;
  readonly fill: number;
  readonly sunColor: THREE.Color;
  readonly sun: number;
}

const ENVIRONMENT = 0.3;
const times = new THREE.Color();

/** Lays the hour over the lights of the style (SCR-2290). Returns the tint of unlit things. */
export function lightHour(at: SceneLights, base: BaseLight, hour: Daylight): THREE.Color {
  times.setRGB(...hour.fill);
  at.hemi.color.copy(base.sky).multiply(times);
  at.hemi.groundColor.copy(base.ground).multiply(times);
  at.hemi.intensity = base.fill * hour.fillPower;
  at.sun.color.copy(base.sunColor).multiply(times.setRGB(...hour.sun));
  at.sun.intensity = base.sun * hour.sunPower;
  at.scene.environmentIntensity = ENVIRONMENT * hour.fillPower;
  unlitHaze.value.setRGB(...hour.haze);
  return new THREE.Color(...hour.fill).multiplyScalar(Math.min(1, hour.fillPower));
}

/** The styled materials made from each plain one, by look. */
const made = new WeakMap<THREE.Material, Map<SurfaceLook, THREE.Material>>();
/** The plain material each styled one stands in for. */
const origins = new WeakMap<THREE.Material, THREE.Material>();

function surfaceOf(mesh: THREE.Mesh, material: THREE.Material): SurfaceKind {
  if (material.customProgramCacheKey().startsWith("wall")) return "wall";
  if (mesh.name === "boxes:door-leaf") return "door";
  return mesh.userData.surface === "floor" ? "floor" : "object";
}

function dressed(
  mesh: THREE.Mesh,
  source: THREE.MeshLambertMaterial,
  look: SurfaceLook,
): THREE.Material {
  let byLook = made.get(source);
  if (!byLook) made.set(source, (byLook = new Map<SurfaceLook, THREE.Material>()));
  let material = byLook.get(look);
  if (!material) {
    material = styledMaterial(source, surfaceOf(mesh, source), look);
    byLook.set(look, material);
    origins.set(material, source);
  }
  return material;
}

/**
 * Gives every solid Lambert surface under `root` the style's own material, always made from the
 * plain one, so what an earlier style dressed is redressed or restored. See-through ones (glass,
 * faded walls) stay as they are: the code that fades them swaps materials itself.
 */
export function dressSurfaces(root: THREE.Object3D, quality: QualityPreset): void {
  const look = surfaceLook(quality);
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mesh = o as THREE.Mesh;
    const current = mesh.material;
    if (Array.isArray(current)) return;
    const source = origins.get(current) ?? current;
    if (!look) {
      mesh.material = source;
      return;
    }
    if (!(source instanceof THREE.MeshLambertMaterial) || source.transparent) return;
    mesh.material = dressed(mesh, source, look);
    mesh.receiveShadow = true;
  });
}
