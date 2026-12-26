/**
 * The drawing pass of Comic, Pixel, Sketch, Noir and Papercraft: the scene goes into a buffer, is
 * redrawn from its depth and color, and labels are drawn on top at full size. Pixel draws into a
 * small buffer and enlarges it without smoothing.
 */
import * as THREE from "three";

/** Lines of Pixel's small picture. */
const PIXEL_LINES = 300;
/** The camera layer labels are moved to while the picture under them is drawn. */
const LABEL_LAYER = 1;

const VERTEX =
  "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";

/** Which way the picture is redrawn. */
export type InkMode = "comic" | "pixel" | "sketch" | "noir" | "papercraft";

const FRAGMENT = `
uniform sampler2D tColor, tDepth; uniform vec2 res; uniform float near, far; varying vec2 vUv;
float lin(vec2 uv){ float d = texture2D(tDepth, uv).x; return (near*far)/(far - d*(far - near)); }
float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
// A crease or silhouette: the depth bends here.
float bend(vec2 uv, vec2 t){
  float c = lin(uv);
  float l = lin(uv - vec2(t.x,0.)), r = lin(uv + vec2(t.x,0.));
  float u = lin(uv + vec2(0.,t.y)), d = lin(uv - vec2(0.,t.y));
  return step(0.0035*c, abs(l + r - 2.*c) + abs(u + d - 2.*c));
}
void main(){
  #ifdef PIXEL
    vec2 t = 1.0/res; vec2 uv = (floor(vUv*res) + .5)/res;
  #else
    vec2 t = 1.4/res; vec2 uv = vUv;
  #endif
  float edge = bend(uv, t);
  vec3 col = texture2D(tColor, uv).rgb;
  vec3 a = texture2D(tColor, uv + vec2(t.x,0.)).rgb, b = texture2D(tColor, uv + vec2(0.,t.y)).rgb;
  float ce = step(0.11, length(sqrt(col) - sqrt(a)) + length(sqrt(col) - sqrt(b)));
  vec2 px = vUv*res;
  #if defined(PIXEL)
    col *= 1.0 - 0.55*edge;
    vec2 p = mod(floor(vUv*res), 2.0);
    float dither = (p.x*2.0 + p.y*3.0 - 4.0*p.x*p.y)/4.0 - 0.375;
    col = floor(sqrt(col)*14.0 + dither*0.45 + 0.5)/14.0;
    col *= col;
  #elif defined(SKETCH)
    // A second, shaky pencil line, hatched shade and paper grain.
    vec2 j = vec2(sin(px.y*0.09), cos(px.x*0.11))*1.6/res;
    float lum = dot(sqrt(col), vec3(.3,.6,.1));
    vec3 tint = mix(vec3(.97,.95,.89), mix(vec3(lum), sqrt(col), 0.75), 0.8);
    float hatch = step(0.55, fract((px.x + px.y)/7.0 + 0.15*hh(floor(px/9.0))));
    float cross = step(0.55, fract((px.x - px.y)/7.0));
    if (lum < 0.45) tint *= 1.0 - 0.12*hatch;
    if (lum < 0.28) tint *= 1.0 - 0.14*cross;
    tint *= 0.93 + 0.1*hh(floor(px/2.0));
    float line = max(max(edge, bend(uv + j, t)*0.6), ce*0.7);
    tint = mix(tint, vec3(.16,.15,.2), line*(0.75 + 0.25*hh(floor(px/3.0))));
    col = tint*tint;
  #elif defined(NOIR)
    // Hard contrast on the grays; what still has a color means something, and keeps it.
    vec3 g = sqrt(col);
    float chroma = max(g.r, max(g.g, g.b)) - min(g.r, min(g.g, g.b));
    float v = clamp((dot(g, vec3(.3,.6,.1)) - 0.45)*1.4 + 0.43, 0.0, 1.0);
    g = chroma < 0.14 ? vec3(v)*vec3(1.0,.98,.93) : g;
    g *= 1.0 - 0.7*smoothstep(0.35, 0.8, length(vUv - 0.5));
    g += (hh(floor(px)) - 0.5)*0.08;
    g = mix(g, vec3(0.0), edge*0.8);
    col = g*g;
  #elif defined(PAPERCRAFT)
    // Each piece throws a soft shadow on what is behind it, and shows its cut edge.
    float lift = 0.0;
    float c = lin(uv);
    for (int i = 1; i <= 4; i++) {
      float k = float(i)*2.0;
      lift = max(lift, step(0.25, c - lin(uv + vec2(-k,k)/res))*(1.0 - float(i)*0.18));
    }
    vec3 g = sqrt(col)*(1.0 - 0.3*lift);
    g *= 0.93 + 0.09*hh(floor(px/2.0)) + 0.04*hh(floor(px/11.0));
    g = mix(g, vec3(1.,.98,.92), edge*0.55);
    col = g*g;
  #else
    col = mix(col, vec3(0.012, 0.008, 0.02), max(edge, ce*0.85));
  #endif
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

/** A style's own way of drawing a frame. */
export interface FramePass {
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void;
  dispose(): void;
}

/**
 * Draws the picture with `picture`, then the labels on top of it, so that a pass over the picture
 * leaves words sharp. People drawn as sprites belong to the picture.
 */
export function withLabelsOnTop(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  picture: () => void,
): void {
  const labels: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (o instanceof THREE.Sprite && !o.userData.figure) labels.push(o);
  });
  for (const label of labels) label.layers.set(LABEL_LAYER);
  picture();
  renderer.autoClear = false;
  renderer.clearDepth();
  camera.layers.set(LABEL_LAYER);
  renderer.render(scene, camera);
  camera.layers.set(0);
  renderer.autoClear = true;
  // Back where ray tests look, so a label can be clicked.
  for (const label of labels) label.layers.set(0);
}

/** Draws frames through a buffer, inking outlines. */
export class InkPass implements FramePass {
  private readonly target: THREE.WebGLRenderTarget;
  private readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly screen = new THREE.Scene();
  private readonly flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly size = new THREE.Vector2();

  private readonly pixel: boolean;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    mode: InkMode,
  ) {
    this.pixel = mode === "pixel";
    const pixel = this.pixel;
    const filter = pixel ? THREE.NearestFilter : THREE.LinearFilter;
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      minFilter: filter,
      magFilter: filter,
      samples: pixel ? 0 : 4,
      depthTexture: new THREE.DepthTexture(1, 1),
    });
    this.quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        defines: { [mode.toUpperCase()]: "" },
        uniforms: {
          tColor: { value: this.target.texture },
          tDepth: { value: this.target.depthTexture },
          res: { value: new THREE.Vector2(1, 1) },
          near: { value: 0.5 },
          far: { value: 200 },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        depthTest: false,
      }),
    );
    this.screen.add(this.quad);
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    this.fit(camera);
    withLabelsOnTop(this.renderer, scene, camera, () => {
      this.renderer.setRenderTarget(this.target);
      this.renderer.render(scene, camera);
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.screen, this.flat);
    });
  }

  private fit(camera: THREE.PerspectiveCamera): void {
    this.renderer.getDrawingBufferSize(this.size);
    const height = this.pixel ? Math.min(PIXEL_LINES, this.size.y) : this.size.y;
    const width = Math.max(1, Math.round((this.size.x / Math.max(1, this.size.y)) * height));
    const uniforms = this.quad.material.uniforms;
    if (this.target.width !== width || this.target.height !== height) {
      this.target.setSize(width, height);
      (uniforms.res?.value as THREE.Vector2 | undefined)?.set(width, height);
    }
    if (uniforms.near) uniforms.near.value = camera.near;
    if (uniforms.far) uniforms.far.value = camera.far;
  }

  dispose(): void {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}
