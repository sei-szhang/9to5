/**
 * The drawing pass of Comic and Pixel: the scene goes into a buffer, edges found in its depth and
 * color are inked, and labels are drawn on top at full size. Pixel draws into a small buffer and
 * enlarges it without smoothing.
 */
import * as THREE from "three";

/** Lines of Pixel's small picture. */
const PIXEL_LINES = 300;
/** The camera layer labels are moved to while the picture under them is drawn. */
const LABEL_LAYER = 1;

const VERTEX =
  "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";

const FRAGMENT = `
uniform sampler2D tColor, tDepth; uniform vec2 res; uniform float near, far; varying vec2 vUv;
float lin(vec2 uv){ float d = texture2D(tDepth, uv).x; return (near*far)/(far - d*(far - near)); }
void main(){
  #ifdef PIXEL
    vec2 t = 1.0/res; vec2 uv = (floor(vUv*res) + .5)/res;
  #else
    vec2 t = 1.4/res; vec2 uv = vUv;
  #endif
  float c = lin(uv);
  float l = lin(uv - vec2(t.x,0.)), r = lin(uv + vec2(t.x,0.));
  float u = lin(uv + vec2(0.,t.y)), d = lin(uv - vec2(0.,t.y));
  float edge = step(0.0035*c, abs(l + r - 2.*c) + abs(u + d - 2.*c));
  vec3 col = texture2D(tColor, uv).rgb;
  #ifdef PIXEL
    col *= 1.0 - 0.55*edge;
    vec2 p = mod(floor(vUv*res), 2.0);
    float dither = (p.x*2.0 + p.y*3.0 - 4.0*p.x*p.y)/4.0 - 0.375;
    col = floor(sqrt(col)*14.0 + dither*0.45 + 0.5)/14.0;
    col *= col;
  #else
    vec3 a = texture2D(tColor, uv + vec2(t.x,0.)).rgb, b = texture2D(tColor, uv + vec2(0.,t.y)).rgb;
    float ce = step(0.11, length(sqrt(col) - sqrt(a)) + length(sqrt(col) - sqrt(b)));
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

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly pixel: boolean,
  ) {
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
        defines: pixel ? { PIXEL: "" } : {},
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
