/** A still picture of a model, for dialogs about an object (SCR-1052). */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const SIZE = 192;

/**
 * The GLB seen from the front, a little to the side and above, as a PNG data URL; undefined when
 * it cannot be drawn (no WebGL). The renderer used is thrown away at once.
 */
export async function modelPortrait(glb: ArrayBuffer): Promise<string | undefined> {
  let renderer: THREE.WebGLRenderer | undefined;
  try {
    const gltf = await new GLTFLoader().parseAsync(glb.slice(0), "");
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(SIZE, SIZE, false);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, 1.8));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(2, 4, 5);
    scene.add(sun, gltf.scene);
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 0.01);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
    const away = radius / Math.sin((15 * Math.PI) / 180);
    camera.position.set(0.45, 0.4, 0.8).normalize().multiplyScalar(away).add(center);
    camera.lookAt(center);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL("image/png");
  } catch {
    return undefined;
  } finally {
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
}
