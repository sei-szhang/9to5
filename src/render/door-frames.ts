import * as THREE from "three";
import type { DynamicDoor } from "../world";
import { rotationForDirection } from "../world";

/** What the player knows of a door's lock. */
export type DoorFrameState = "locked" | "unlocked";

/** The same red and green as the padlocks on the maps. */
export const DOOR_FRAME_COLORS: Readonly<Record<DoorFrameState, string>> = {
  locked: "#D32F2F",
  unlocked: "#2E7D32",
};

/** Width of the frame's bars and how far they stand proud of the wall (m). */
const BAR_M = 0.09;
const DEPTH_M = 0.34;

/**
 * A colored border around doors whose lock the player has come across (SCR-971): two posts, a
 * header and a strip on the threshold, so it reads from above too. Unlit, so the color is the
 * same from every side. In the lowered-wall view the posts are lowered with the walls.
 */
export class DoorFrames {
  readonly group = new THREE.Group();
  private readonly box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  private readonly materials = {
    locked: new THREE.MeshBasicMaterial({ color: DOOR_FRAME_COLORS.locked }),
    unlocked: new THREE.MeshBasicMaterial({ color: DOOR_FRAME_COLORS.unlocked }),
  };
  private states: ReadonlyMap<string, DoorFrameState> = new Map();

  constructor(
    private readonly doors: readonly DynamicDoor[],
    private readonly elevation: number,
    private readonly doorTopM: number,
    /** Height of lowered walls, or undefined when walls stand at full height. */
    private lowered: number | undefined,
  ) {
    this.group.name = "door-frames";
  }

  set(states: ReadonlyMap<string, DoorFrameState>): void {
    this.states = states;
    this.build();
  }

  setHeight(lowered: number | undefined): void {
    this.lowered = lowered;
    this.build();
  }

  private build(): void {
    this.group.clear();
    for (const { door } of this.doors) {
      const state = this.states.get(door.id);
      if (!state) continue;
      const frame = new THREE.Group();
      frame.name = `door-frame:${door.id}:${state}`;
      frame.position.set(door.center[0], this.elevation, door.center[1]);
      frame.rotation.y = rotationForDirection(door.dir);
      const bar = (x: number, y: number, w: number, h: number): void => {
        const mesh = new THREE.Mesh(this.box, this.materials[state]);
        mesh.position.set(x, y, 0);
        mesh.scale.set(w, h, DEPTH_M);
        frame.add(mesh);
      };
      const top = this.lowered ?? this.doorTopM;
      const half = door.width / 2;
      bar(-half, 0, BAR_M, top);
      bar(half, 0, BAR_M, top);
      if (this.lowered === undefined) bar(0, top - BAR_M / 2, door.width + BAR_M, BAR_M);
      bar(0, 0, door.width, 0.025);
      this.group.add(frame);
    }
  }

  dispose(): void {
    this.box.dispose();
    this.materials.locked.dispose();
    this.materials.unlocked.dispose();
  }
}
