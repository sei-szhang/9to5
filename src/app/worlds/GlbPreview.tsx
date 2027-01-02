import type { JSX } from "preact";
import { useState } from "preact/hooks";
import * as THREE from "three";
import { offlineGltfLoader } from "../../render";
import { litScene, Stage, type StageScene } from "./visual/stage";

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

interface ModelStage extends StageScene {
  readonly show: (bytes: Uint8Array, failed: () => void) => void;
}

/** A pivot that turns with the model of the last `show` on it. */
function makeStage(): ModelStage {
  const { scene, camera } = litScene(35, [3, 5, 4], { sky: 1.6, sun: 1.6 });
  const pivot = new THREE.Group();
  scene.add(pivot);
  // The model asked for last; one that arrives late is dropped.
  let wanted: Uint8Array | undefined;
  return {
    scene,
    camera,
    tick: () => {
      pivot.rotation.y += 0.012;
    },
    show: (bytes, failed) => {
      wanted = bytes;
      pivot.clear();
      const copy = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      ) as ArrayBuffer;
      offlineGltfLoader().parse(
        copy,
        "",
        (gltf) => {
          if (wanted === bytes) frameModel(gltf.scene, pivot, camera);
        },
        () => {
          if (wanted === bytes) failed();
        },
      );
    },
    dispose: () => {
      wanted = undefined;
    },
  };
}

/**
 * A GLB shown turning slowly on a pedestal (SCR-102). The model is centered and scaled to fit; the
 * canvas is drawn only while mounted.
 */
export function GlbPreview(props: {
  readonly bytes: Uint8Array;
  readonly label: string;
}): JSX.Element {
  const [failed, setFailed] = useState<Uint8Array>();
  return (
    <>
      <Stage
        make={makeStage}
        show={(s) => {
          s.show(props.bytes, () => {
            setFailed(props.bytes);
          });
        }}
        shown={props.bytes}
        class="scn-assets__preview"
        label={`Preview of ${props.label}`}
        testId="glb-preview"
      />
      {failed === props.bytes ? (
        <p class="scn-detail__missing">The model could not be drawn.</p>
      ) : null}
    </>
  );
}
