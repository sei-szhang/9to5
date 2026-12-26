/**
 * The materials of the styles: planks, carpet, tiles, plaster, halftone and bricks are drawn in
 * the shader from the plan position, over the colors the world chose.
 */
import * as THREE from "three";

/** Which surface pattern a material gets. */
export type SurfaceKind = "floor" | "wall" | "object";

/** How a material takes light and what is drawn on it. */
export type SurfaceLook = "matte" | "shine" | "comic" | "pixel" | "storybook";

const NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float seam(float x, float w){ float f=fract(x); return 1.0 - step(w, min(f,1.0-f)); }
`;

type Pattern = Readonly<Record<Exclude<SurfaceKind, "object">, string>>;

/** Changes `diffuseColor` in place. Warm floors are planks, cool ones carpet, the rest tiles. */
const LIFELIKE: Pattern = {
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

/** Halftone dots on the floor, a heavy dark base on the walls. */
const COMIC: Pattern = {
  floor: `
    vec2 d = vec2(vW.x+vW.z, vW.x-vW.z)/0.22;
    diffuseColor.rgb *= 1.0 - 0.09*(1.0-step(0.17, length(fract(d)-0.5)));`,
  wall: `if (abs(vN.y) < 0.5 && mod(vW.y, 4.0) < 0.22) diffuseColor.rgb *= 0.55;`,
};

/** Wide planks or a checkered floor, brick walls. */
const PIXEL: Pattern = {
  floor: `
    vec2 p = vW.xz;
    if (diffuseColor.r - diffuseColor.b > 0.07) {
      float row = floor(p.y/0.35); float x = (p.x+h21(vec2(row,3.0))*3.0)/1.2;
      diffuseColor.rgb *= 0.85+0.3*h21(vec2(row,floor(x)));
      diffuseColor.rgb *= 1.0-0.4*max(seam(p.y/0.35,0.08), seam(x,0.03));
    } else {
      vec2 g = floor(p/0.5);
      diffuseColor.rgb *= mod(g.x+g.y,2.0) < 1.0 ? 1.08 : 0.82;
    }`,
  wall: `
    if (abs(vN.y) < 0.5) {
      float u = abs(vN.x) > 0.5 ? vW.z : vW.x;
      float h = mod(vW.y, 4.0);
      vec2 q = vec2(u/0.7, h/0.35); q.x += 0.5*mod(floor(q.y),2.0);
      diffuseColor.rgb *= 1.0 - 0.28*max(seam(q.x,0.045), seam(q.y,0.09));
      if (h < 0.3) diffuseColor.rgb *= 0.6;
    }`,
};

/** Broad planks or irregular flagstones; stone below, timbered plaster above. */
const STORYBOOK: Pattern = {
  floor: `
    vec2 p = vW.xz;
    if (diffuseColor.r - diffuseColor.b > 0.07) {
      float row = floor(p.y/0.3); float plank = floor((p.x+h21(vec2(row,2.0))*4.0)/1.6);
      diffuseColor.rgb *= (0.6+0.45*h21(vec2(row,plank))) * (0.85+0.3*vn(vec2(p.x*3.0,p.y*40.0)));
      diffuseColor.rgb *= 1.0 - 0.7*seam(p.y/0.3,0.035);
    } else {
      vec2 q = p/0.55; q.x += 0.5*mod(floor(q.y),2.0);
      q += (vec2(vn(p*3.0), vn(p*3.0+9.0))-0.5)*0.22;
      float t = h21(floor(q));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.05,0.95,0.8), t)
        * (0.62+0.45*t) * (0.85+0.3*vn(p*11.0));
      diffuseColor.rgb *= 1.0 - 0.65*max(seam(q.x,0.05), seam(q.y,0.05));
    }`,
  wall: `
    if (abs(vN.y) < 0.5) {
      float u = abs(vN.x) > 0.5 ? vW.z : vW.x;
      float h = mod(vW.y, 4.0);
      vec2 q = vec2(u/0.5, h/0.28); q.x += 0.5*mod(floor(q.y),2.0);
      if (h < 1.15) {
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25,.22,.2), 0.65)*(0.65+0.6*h21(floor(q)))
          * (0.85+0.3*vn(vec2(u,h)*14.0));
        diffuseColor.rgb *= 1.0 - 0.6*max(seam(q.x,0.04), seam(q.y,0.07));
      } else diffuseColor.rgb *= vec3(1.0,0.93,0.78)*(0.88+0.2*vn(vec2(u,h)*5.0));
      if (seam(u/1.6,0.035) > 0.5 || abs(h-1.2) < 0.07 || abs(h-2.93) < 0.07)
        diffuseColor.rgb = vec3(.09,.045,.02)*(0.7+0.6*vn(vec2(u*30.0,h*4.0)));
    }`,
};

const PATTERNS: Readonly<Record<SurfaceLook, Pattern>> = {
  matte: LIFELIKE,
  shine: LIFELIKE,
  comic: COMIC,
  pixel: PIXEL,
  storybook: STORYBOOK,
};

/** The light steps of cel shading, dark to lit. */
const STEPS: Readonly<Record<"comic" | "pixel", readonly number[]>> = {
  comic: [105, 180, 255],
  pixel: [120, 185, 255],
};

const ramps = new Map<string, THREE.DataTexture>();

function ramp(look: "comic" | "pixel"): THREE.DataTexture {
  let texture = ramps.get(look);
  if (!texture) {
    texture = new THREE.DataTexture(new Uint8Array(STEPS[look]), 3, 1, THREE.RedFormat);
    texture.minFilter = texture.magFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
    ramps.set(look, texture);
  }
  return texture;
}

/** Cel-shaded styles push colors a little further, never to another hue. */
function boosted(color: THREE.Color, look: SurfaceLook): THREE.Color {
  const out = color.clone();
  if (look !== "comic" && look !== "pixel") return out;
  const hsl = { h: 0, s: 0, l: 0 };
  out.getHSL(hsl);
  return out.setHSL(hsl.h, Math.min(1, hsl.s * (look === "comic" ? 1.35 : 1.2)), hsl.l);
}

const ROUGHNESS: Readonly<Record<SurfaceKind, number>> = { floor: 0.55, wall: 0.85, object: 0.7 };

/** The style's material standing in for `source`, a Lambert material of the floor. */
export function styledMaterial(
  source: THREE.MeshLambertMaterial,
  kind: SurfaceKind,
  look: SurfaceLook,
): THREE.MeshLambertMaterial | THREE.MeshStandardMaterial | THREE.MeshToonMaterial {
  const base = {
    color: source.vertexColors ? source.color : boosted(source.color, look),
    vertexColors: source.vertexColors,
    side: source.side,
    map: source.map,
    emissive: source.emissive,
    emissiveIntensity: source.emissiveIntensity,
  };
  const material =
    look === "shine"
      ? new THREE.MeshStandardMaterial({ ...base, roughness: ROUGHNESS[kind], metalness: 0.02 })
      : look === "matte" || look === "storybook"
        ? new THREE.MeshLambertMaterial(base)
        : new THREE.MeshToonMaterial({ ...base, gradientMap: ramp(look) });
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
        `#include <alphamap_fragment>\n{ ${PATTERNS[look][kind]} }`,
      );
  };
  material.customProgramCacheKey = () => `${look}:${kind}:${key}`;
  return material;
}
