/** A `WebGLRenderer` with no graphics card: it keeps the settings and the scene last drawn. */
import type * as THREE from "three";

export class FakeWebGL {
  static last: FakeWebGL | undefined;
  scene: THREE.Scene | undefined;
  camera: THREE.PerspectiveCamera | undefined;
  outputColorSpace = "";
  toneMapping = 0;
  toneMappingExposure = 1;
  clearColor = "";
  pixelRatio = 1;
  size: readonly [number, number] = [0, 0];
  disposed = false;
  readonly shadowMap = { enabled: false, type: 0 };
  readonly info = {
    autoReset: true,
    reset: () => undefined,
    render: { calls: 5, triangles: 60 },
  };
  readonly capabilities = { getMaxAnisotropy: () => 1, isWebGL2: true };

  constructor() {
    FakeWebGL.last = this;
  }

  setClearColor(color: { getHexString?: () => string } | string): void {
    this.clearColor = typeof color === "string" ? color : `#${color.getHexString?.() ?? ""}`;
  }

  getClearColor<T>(out: T): T {
    return out;
  }

  getClearAlpha(): number {
    return 1;
  }

  setClearAlpha(): void {
    /* Nothing shows through. */
  }

  setPixelRatio(ratio: number): void {
    this.pixelRatio = ratio;
  }

  getPixelRatio(): number {
    return this.pixelRatio;
  }

  getDrawingBufferSize(out: THREE.Vector2): THREE.Vector2 {
    return out.set(this.size[0] * this.pixelRatio, this.size[1] * this.pixelRatio);
  }

  getSize(out: THREE.Vector2): THREE.Vector2 {
    return out.set(...this.size);
  }

  getRenderTarget(): null {
    return null;
  }

  setRenderTarget(): void {
    /* Only the screen. */
  }

  autoClear = true;

  clearDepth(): void {
    /* Nothing was drawn. */
  }

  clear(): void {
    /* Nothing was drawn. */
  }

  setSize(width: number, height: number): void {
    this.size = [width, height];
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    // A style's extra pass draws a flat picture of its own: keep the office.
    if (!("isPerspectiveCamera" in camera)) return;
    this.scene = scene;
    this.camera = camera as THREE.PerspectiveCamera;
    // As the real one does before drawing.
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
  }

  compileAsync(): Promise<void> {
    return Promise.resolve();
  }

  compile(): void {
    /* Nothing to compile. */
  }

  dispose(): void {
    this.disposed = true;
  }

  forceContextLoss(): void {
    /* There is no context. */
  }
}

/** Stands in for the generator of the environment light, which renders on the graphics card. */
export class FakePMREM {
  fromScene(): { texture: { dispose: () => void } } {
    return { texture: { dispose: () => undefined } };
  }

  dispose(): void {
    /* Nothing was made. */
  }
}
