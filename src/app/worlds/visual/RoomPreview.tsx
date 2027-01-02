import type { JSX } from "preact";
import { sampleRoom, type RoomColors } from "../../../render";
import * as THREE from "three";
import { Stage, type StageScene } from "./stage";

/** How far the room can be turned to either side, radians. */
const TURN = 0.55;

interface RoomStage extends StageScene {
  readonly show: (colors: RoomColors) => void;
}

/** The sample room seen from above, turned a little by dragging. */
function makeStage(): RoomStage {
  // Lit more evenly than a figure, so that a pale color still looks like its swatch.
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd0d0d0, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.position.set(3, 5, 4);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const room = sampleRoom();
  scene.add(room.root);
  camera.position.set(6, 6.4, 7);
  camera.lookAt(0, 0.45, 0);
  return {
    scene,
    camera,
    drag: (dx) => {
      room.root.rotation.y = Math.max(-TURN, Math.min(TURN, room.root.rotation.y + dx * 0.006));
    },
    show: room.paint,
    dispose: room.dispose,
  };
}

/** A sample room in the given colors. */
export function RoomPreview(props: RoomColors & { readonly label: string }): JSX.Element {
  return (
    <Stage
      make={makeStage}
      show={(s) => {
        s.show(props);
      }}
      shown={`${props.floor} ${props.wall}`}
      class="vis-stage vis-stage--room"
      label={props.label}
      testId="room-preview"
    />
  );
}
