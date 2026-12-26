/**
 * The Lifelike surfaces: physically based materials, with planks, carpet, tiles and plaster drawn
 * in the shader from the plan position, over the colors the world chose.
 */
import * as THREE from "three";

/** Which surface pattern a material gets. */
export type SurfaceKind = "floor" | "wall" | "object";

const NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float seam(float x, float w){ float f=fract(x); return 1.0 - step(w, min(f,1.0-f)); }
`;

/** Changes `diffuseColor` in place. Warm floors are planks, cool ones carpet, the rest tiles. */
const PATTERN: Readonly<Record<Exclude<SurfaceKind, "object">, string>> = {
  floor: `
    float warm = diffuseColor.r - diffuseColor.b;
    vec2 p = vW.xz;
    if (warm > 0.07) {
      float row = floor(p.y/0.18); float off = h21(vec2(row,1.0))*3.0;
      float tone = 0.82 + 0.3*h21(vec2(row, floor((p.x+off)/1.2)));
      float grain = vn(vec2((p.x+off)*3.0, p.y*60.0))*0.18 + vn(vec2(p.x*14.0,p.y*140.0))*0.1;
      diffuseColor.rgb *= tone*(0.88+grain);
      diffuseColor.rgb *= 1.0 - 0.45*max(seam(p.y/0.18,0.025), seam((p.x+off)/1.2,0.004));
    } else if (warm < -0.03) {
      diffuseColor.rgb *= 0.8 + 0.28*vn(p*38.0) + 0.12*vn(p*4.0);
    } else {
      diffuseColor.rgb *= 0.85 + 0.2*h21(floor(p/0.6)) + 0.14*vn(p*9.0);
      diffuseColor.rgb *= 1.0 - 0.3*max(seam(p.x/0.6,0.008), seam(p.y/0.6,0.008));
    }`,
  // Plaster, a skirting board, and shade gathering toward the floor.
  wall: `
    if (abs(vN.y) < 0.5) {
      float u = abs(vN.x) > 0.5 ? vW.z : vW.x;
      diffuseColor.rgb *= 0.95 + 0.07*vn(vec2(u,vW.y)*22.0);
      float h = mod(vW.y, 4.0);
      diffuseColor.rgb *= 0.82 + 0.18*smoothstep(0.0, 0.9, h);
      if (h < 0.12) diffuseColor.rgb *= 0.5;
    }`,
};

const ROUGHNESS: Readonly<Record<SurfaceKind, number>> = { floor: 0.55, wall: 0.85, object: 0.7 };

/**
 * The Lifelike material standing in for `source`, a Lambert material of the floor. `shine` adds
 * gloss and reflections; without it the same patterns are drawn matte, at about half the cost.
 */
export function lifelikeMaterial(
  source: THREE.MeshLambertMaterial,
  kind: SurfaceKind,
  shine: boolean,
): THREE.MeshLambertMaterial | THREE.MeshStandardMaterial {
  const base = {
    color: source.color,
    vertexColors: source.vertexColors,
    side: source.side,
    map: source.map,
    emissive: source.emissive,
    emissiveIntensity: source.emissiveIntensity,
  };
  const material = shine
    ? new THREE.MeshStandardMaterial({ ...base, roughness: ROUGHNESS[kind], metalness: 0.02 })
    : new THREE.MeshLambertMaterial(base);
  // The source's own shader changes (the walls' cuts and openings) still apply.
  const before = source.onBeforeCompile.bind(source);
  const key = source.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    if (kind === "object") return;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vN;")
      .replace(
        "#include <fog_vertex>",
        `#include <fog_vertex>
        vec4 wp = vec4(transformed, 1.0); vec3 wn = normal;
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
        #endif
        vW = (modelMatrix * wp).xyz; vN = normalize(mat3(modelMatrix) * wn);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vW; varying vec3 vN;${NOISE}`)
      .replace(
        "#include <alphamap_fragment>",
        `#include <alphamap_fragment>\n{ ${PATTERN[kind]} }`,
      );
  };
  material.customProgramCacheKey = () => `lifelike:${shine ? "shine" : "matte"}:${kind}:${key}`;
  return material;
}
