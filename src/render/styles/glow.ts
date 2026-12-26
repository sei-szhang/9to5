/** Storybook's drawing pass: lantern flames and other bright things bloom. */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { withLabelsOnTop, type FramePass } from "./ink";

/** Strength, radius and threshold of the bloom: only what is brighter than white glows. */
const BLOOM = [0.55, 0.5, 0.95] as const;

/** Draws frames with a bloom over the picture. */
export class GlowPass implements FramePass {
  private composer: EffectComposer | undefined;
  private readonly size = new THREE.Vector2();

  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  private build(scene: THREE.Scene, camera: THREE.Camera): EffectComposer {
    const composer = new EffectComposer(this.renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), ...BLOOM));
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
