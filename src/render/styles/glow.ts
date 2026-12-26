/** The glow pass of Storybook and Cyber: what is brighter than white blooms. */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { withLabelsOnTop, type FramePass } from "./ink";

/** Strength, radius and threshold of each bloom: only what is near white or past it glows. */
const BLOOMS: Readonly<Record<"storybook" | "cyber", [number, number, number]>> = {
  storybook: [0.55, 0.5, 0.95],
  cyber: [0.25, 0.3, 0.92],
};

/** Draws frames with a bloom over the picture. */
export class GlowPass implements FramePass {
  private composer: EffectComposer | undefined;
  private readonly size = new THREE.Vector2();

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly style: "storybook" | "cyber",
  ) {}

  private build(scene: THREE.Scene, camera: THREE.Camera): EffectComposer {
    const composer = new EffectComposer(this.renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), ...BLOOMS[this.style]));
    composer.addPass(new OutputPass());
    return composer;
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    this.composer ??= this.build(scene, camera);
    const composer = this.composer;
    this.renderer.getDrawingBufferSize(this.size);
    const target = composer.renderTarget1;
    if (target.width !== this.size.x || target.height !== this.size.y) {
      composer.setPixelRatio(1);
      composer.setSize(this.size.x, this.size.y);
    }
    withLabelsOnTop(this.renderer, scene, camera, () => {
      composer.render();
    });
  }

  dispose(): void {
    for (const pass of this.composer?.passes ?? []) pass.dispose();
    this.composer?.dispose();
  }
}
