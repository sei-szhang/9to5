/**
 * The materials of the styles: planks, carpet, tiles, plaster, halftone and bricks are drawn in
 * the shader from the plan position, over the colors the world chose.
 */
import * as THREE from "three";
import { DOOR_HEADER, DOOR_TRIM } from "./doors";

/** Which surface pattern a material gets. */
export type SurfaceKind = "floor" | "wall" | "door" | "object";

/** How a material takes light and what is drawn on it. */
export type SurfaceLook =
  "matte" | "shine" | "comic" | "pixel" | "storybook" | "sketch" | "noir" | "papercraft" | "cyber";

const NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float seam(float x, float w){ float f=fract(x); return 1.0 - step(w, min(f,1.0-f)); }
`;

type Pattern = Readonly<Record<"floor" | "wall", string>> & {
  /** Applied to everything else, where a style changes it too. */
  readonly object?: string;
};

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

/** Pale pencil wash, with ruled floor squares. */
const SKETCH: Pattern = {
  floor: `
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42,.36,.27), .55);
    diffuseColor.rgb *= 1.0 - 0.05*max(seam(vW.x/0.6,0.01), seam(vW.z/0.6,0.01));`,
  wall: `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95,.93,.86), .66);`,
};

/** Drains a color to gray, keeping true reds. */
const DRAIN = `
  float v = dot(diffuseColor.rgb, vec3(.3,.6,.1));
  float red = step(5.0*max(diffuseColor.g, diffuseColor.b), diffuseColor.r)*step(0.1, diffuseColor.r);
  diffuseColor.rgb = mix(vec3(v), diffuseColor.rgb, red);`;

/** A checkered floor and striped walls with a dark base, all in gray. */
const NOIR: Pattern = {
  floor: `${DRAIN}
    vec2 g = floor(vW.xz/0.6);
    diffuseColor.rgb *= mod(g.x+g.y,2.0) < 1.0 ? 0.36 : 0.3;`,
  wall: `${DRAIN}
    if (abs(vN.y) < 0.5) {
      float u = abs(vN.x) > 0.5 ? vW.z : vW.x;
      diffuseColor.rgb *= 0.75 + 0.3*step(0.5, fract(u*3.0));
      if (mod(vW.y, 4.0) < 1.0) diffuseColor.rgb *= 0.4;
    }`,
  object: DRAIN,
};

/** Card stock with grain, and a torn paper strip along the foot of the walls. */
const PAPERCRAFT: Pattern = {
  floor: `
    diffuseColor.rgb *= 0.9 + 0.12*vn(vW.xz*55.0) + 0.1*vn(vW.xz*7.0);
    diffuseColor.rgb *= 0.94 + 0.12*h21(floor(vW.xz/1.3 + 0.04*vn(vW.xz*4.0)));`,
  wall: `
    if (abs(vN.y) < 0.5) {
      float u = abs(vN.x) > 0.5 ? vW.z : vW.x;
      float h = mod(vW.y, 4.0);
      float torn = 0.35 + 0.05*vn(vec2(u*9.0,3.0));
      if (h < torn) diffuseColor.rgb *= 0.72;
      else if (h < torn + 0.07) diffuseColor.rgb = vec3(1.,.97,.9);
      diffuseColor.rgb *= 0.92 + 0.14*vn(vec2(u,h)*45.0);
    }`,
};

/** Dark panels with faint seams; a pink strip and glow at the foot of the walls, cyan on top. */
const CYBER: Pattern = {
  floor: `
    vec2 q = vW.xz/2.0;
    vec3 c = diffuseColor.rgb*1.6 + vec3(.03,.025,.065);
    c *= 0.85 + 0.3*h21(floor(q));
    c *= 1.0 - 0.35*max(seam(q.x,0.006), seam(q.y,0.006));
    diffuseColor.rgb = c + vec3(.008,.004,.02)*vn(vW.xz*0.7);`,
  wall: `
    float u = abs(vN.x) > 0.5 ? vW.z : vW.x;
    float h = mod(vW.y, 4.0);
    vec3 c = diffuseColor.rgb*(abs(vN.x) > 0.5 ? 1.2 : 1.7) + vec3(.03,.02,.07);
    if (abs(vN.y) < 0.5) {
      c *= 0.6 + 0.4*smoothstep(0.0, 2.6, h);
      c *= 1.0 - 0.5*seam(u/1.5, 0.008);
      if (h > 0.04 && h < 0.085) c = vec3(0.8,0.05,0.5);
      c += vec3(.04,.002,.025)*smoothstep(0.55, 0.0, h);
    } else c = h > 2.5 ? vec3(0.02,0.3,0.45) : (h > 0.9 ? vec3(0.01,0.16,0.26) : c);
    diffuseColor.rgb = c;`,
};

const PATTERNS: Readonly<Record<SurfaceLook, Pattern>> = {
  matte: LIFELIKE,
  shine: LIFELIKE,
  comic: COMIC,
  pixel: PIXEL,
  storybook: STORYBOOK,
  sketch: SKETCH,
  noir: NOIR,
  papercraft: PAPERCRAFT,
  cyber: CYBER,
};

/** The hour's light on surfaces that no lamp reaches, shared by every one of them (SCR-2290). */
export const unlitHaze = { value: new THREE.Color(0, 0, 0) };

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

/**
 * The world's color as a style draws it: richer when cel shaded, lighter on card stock, darkened
 * to night in Cyber. The hue stays, so a world's colors still tell its rooms apart.
 */
function toned(color: THREE.Color, look: SurfaceLook, kind: SurfaceKind): THREE.Color {
  const out = color.clone();
  const hsl = { h: 0, s: 0, l: 0 };
  out.getHSL(hsl);
  const { h, s, l } = hsl;
  if (look === "comic") return out.setHSL(h, Math.min(1, s * 1.35), l);
  if (look === "pixel") return out.setHSL(h, Math.min(1, s * 1.2), l);
  if (look === "papercraft") return out.setHSL(h, s * 0.8, Math.min(0.88, l * 1.2 + 0.06));
  if (look !== "cyber") return out;
  const flat = kind === "floor" || kind === "wall";
  // Grays turn violet; white instance-colored things keep a mid tone for their own color.
  const hue = s < 0.15 ? 0.68 : h;
  return flat ? out.setHSL(hue, 0.55, 0.006 + l * 0.025) : out.setHSL(hue, 0.85, 0.08 + l * 0.28);
}

/** Vertex-colored surfaces keep their colors; Cyber lays its violet night over them. */
function tint(color: THREE.Color, look: SurfaceLook, kind: SurfaceKind): THREE.Color {
  if (look !== "cyber") return color;
  return kind === "floor" || kind === "wall"
    ? new THREE.Color(0.045, 0.035, 0.11)
    : new THREE.Color(0.3, 0.27, 0.55);
}

const ROUGHNESS: Readonly<Record<SurfaceKind, number>> = {
  floor: 0.55,
  wall: 0.85,
  door: 0.6,
  object: 0.7,
};

type Styled = THREE.MeshLambertMaterial | THREE.MeshStandardMaterial | THREE.MeshToonMaterial;

function materialFor(
  look: SurfaceLook,
  kind: SurfaceKind,
  base: THREE.MeshLambertMaterialParameters,
): Styled | THREE.MeshBasicMaterial {
  if (look === "shine")
    return new THREE.MeshStandardMaterial({
      ...base,
      roughness: ROUGHNESS[kind],
      metalness: 0.02,
    });
  if (look === "comic" || look === "pixel")
    return new THREE.MeshToonMaterial({ ...base, gradientMap: ramp(look) });
  // Cyber's floors and walls make their own light.
  if (look === "cyber" && (kind === "floor" || kind === "wall")) {
    const { emissive: _glow, emissiveIntensity: _strength, ...plain } = base;
    return new THREE.MeshBasicMaterial(plain);
  }
  return new THREE.MeshLambertMaterial({ ...base, flatShading: look === "papercraft" });
}

/** Gives a door leaf's shader its trim, and in Noir drains its color like everything else. */
function trimDoor(shader: THREE.WebGLProgramParametersWithUniforms, look: SurfaceLook): void {
  shader.vertexShader = shader.vertexShader
    .replace(
      "#include <common>",
      "#include <common>\nvarying vec3 vP; varying vec3 vFace; varying vec2 vS;",
    )
    .replace(
      "#include <fog_vertex>",
      `#include <fog_vertex>
      vP = position; vFace = normal; vS = vec2(1.0);
      #ifdef USE_INSTANCING
        vS = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
      #endif`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${DOOR_HEADER}`)
    .replace(
      "#include <alphamap_fragment>",
      `#include <alphamap_fragment>\n{ ${PATTERNS[look].object ?? ""} }\n{ ${DOOR_TRIM[look]} }`,
    );
}

/** The style's material standing in for `source`, a Lambert material of the floor. */
export function styledMaterial(
  source: THREE.MeshLambertMaterial,
  kind: SurfaceKind,
  look: SurfaceLook,
): Styled | THREE.MeshBasicMaterial {
  const base = {
    color: source.vertexColors ? tint(source.color, look, kind) : toned(source.color, look, kind),
    vertexColors: source.vertexColors,
    side: source.side,
    map: source.map,
    emissive: source.emissive,
    emissiveIntensity: source.emissiveIntensity,
  };
  const material = materialFor(look, kind, base);
  // The source's own shader changes (the walls' cuts and openings) still apply.
  const before = source.onBeforeCompile.bind(source);
  const key = source.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    if (kind === "door") {
      trimDoor(shader, look);
      return;
    }
    const pattern = PATTERNS[look][kind];
    if (pattern === undefined) return;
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
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>\n{ ${pattern} }`);
    if (material instanceof THREE.MeshBasicMaterial) {
      shader.uniforms.uHaze = unlitHaze;
      shader.fragmentShader = `uniform vec3 uHaze;\n${shader.fragmentShader}`.replace(
        "#include <opaque_fragment>",
        "outgoingLight += uHaze;\n#include <opaque_fragment>",
      );
    }
  };
  material.customProgramCacheKey = () => `${look}:${kind}:${key}`;
  return material;
}
