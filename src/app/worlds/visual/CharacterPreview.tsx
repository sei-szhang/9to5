import type { JSX } from "preact";
import type { PersonLookInput } from "../../../core";
import { Character } from "../../../render";
import { litScene, Stage, type StageScene } from "./stage";

/** The ring under the player's figure in the game. */
const RING = "#2f80ed";
/** Turning speed, radians per second. */
const SPIN = 0.7;

interface FigureStage extends StageScene {
  readonly show: (look: PersonLookInput | undefined) => void;
}

/** A figure that turns on the spot and by dragging; `show` swaps in the one of a look. */
function makeStage(): FigureStage {
  // Framed for the tallest figure, so that the heights can be told apart.
  const { scene, camera } = litScene(32, [2, 4, 4], { sky: 1.7, sun: 1.5 });
  camera.position.set(0, 1.45, 4.1);
  camera.lookAt(0, 0.98, 0);
  let figure: Character | undefined;
  // A character faces +x; this turns it to the camera.
  let facing = Math.PI / 2;
  const drop = (): void => {
    if (!figure) return;
    scene.remove(figure.root);
    figure.dispose();
  };
  return {
    scene,
    camera,
    tick: (dt, held) => {
      if (!held) facing -= SPIN * dt;
      figure?.update(0, 0, 0, facing, { state: "idle", phase: 0 }, dt);
    },
    drag: (dx) => {
      facing -= dx * 0.012;
    },
    show: (look) => {
      drop();
      figure = new Character(look, RING);
      figure.update(0, 0, 0, facing, { state: "idle", phase: 0 }, 0);
      scene.add(figure.root);
    },
    dispose: drop,
  };
}

/** The person as the game draws them, turning on the spot; drag to turn them by hand. */
export function CharacterPreview(props: {
  readonly look: PersonLookInput | undefined;
  readonly label: string;
}): JSX.Element {
  const look = JSON.stringify(props.look ?? {});
  return (
    <Stage
      make={makeStage}
      show={(s) => {
        s.show(JSON.parse(look) as PersonLookInput);
      }}
      shown={look}
      class="vis-stage"
      label={props.label}
      testId="character-preview"
    />
  );
}
