import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import * as THREE from "three";
import { offlineGltfLoader } from "../../render";

/** Lights and a camera for a model pivot; returns what the preview needs to draw. */
function makeStage(): {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly pivot: THREE.Group;
} {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 5, 4);
  scene.add(sun);
  const pivot = new THREE.Group();
  scene.add(pivot);
  return { scene, camera: new THREE.PerspectiveCamera(35, 1, 0.01, 100), pivot };
}

/** Centers a model on the pivot and backs the camera off until it fits. */
function frameModel(
  model: THREE.Object3D,
  pivot: THREE.Group,
  camera: THREE.PerspectiveCamera,
): void {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  model.position.sub(box.getCenter(new THREE.Vector3()));
  pivot.add(model);
  const radius = Math.max(size.x, size.y, size.z, 0.01);
  camera.position.set(0, radius * 0.6, radius * 2.4);
  camera.lookAt(0, 0, 0);
}

/**
 * A GLB shown turning slowly on a pedestal (SCR-102). The model is centered and scaled to fit; the
 * canvas is drawn only while mounted.
 */
export function GlbPreview(props: {
  readonly bytes: Uint8Array;
  readonly label: string;
}): JSX.Element {
  const host = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    setProblem("");
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setProblem("This browser cannot draw 3D previews.");
      return;
    }
    renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio));
    el.appendChild(renderer.domElement);
    const { scene, camera, pivot } = makeStage();
    let frame = 0;
    let alive = true;
    const resize = (): void => {
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const tick = (): void => {
      if (!alive) return;
      pivot.rotation.y += 0.012;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };
    const copy = props.bytes.buffer.slice(
      props.bytes.byteOffset,
      props.bytes.byteOffset + props.bytes.byteLength,
    ) as ArrayBuffer;
    offlineGltfLoader().parse(
      copy,
      "",
      (gltf) => {
        if (!alive) return;
        frameModel(gltf.scene, pivot, camera);
        resize();
        tick();
      },
      () => {
        if (alive) setProblem("The model could not be drawn.");
      },
    );
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [props.bytes]);
  return (
    <div
      ref={host}
      class="scn-assets__preview"
      role="img"
      aria-label={`Preview of ${props.label}`}
      data-testid="glb-preview"
    >
      {problem ? <p class="scn-detail__missing">{problem}</p> : null}
    </div>
  );
}
