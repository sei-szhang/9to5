import { DoorFrames, type DoorFrameState } from "../door-frames";
import { EXIT_DOOR_COLORS, exitHardware, exitMat, exitWindows } from "../exit-doors";
import { type ConnectorState } from "../connector-labels";
import * as THREE from "three";
import {
  doorKnobs,
  glazedParts,
  hingedLeaves,
  type DynamicDoor,
  type WorldConfig,
} from "../../world";
import { CUTAWAY_CONFIG } from "../cutaway";
import { type SurfaceFinishes } from "../furnishings";
import { PALETTE } from "../palette";
import { boxMatrix, unitBox } from "../meshes";
import { knobGeometry } from "../door-knobs";
import { skin, styleId } from "../styles/current";
import { lanternGroup } from "../styles/lanterns";
import { WINDOW_COLORS } from "../windows";
import { RendererState, type DoorBatch } from "./state";
import { stepDoors } from "./door-steps";

/** Seconds a door takes to swing or slide fully open or shut. */
const DOOR_ANIMATE_S = 0.35;

/** Adds one instanced batch of door parts, one shape for each door of `list`. */
type MakeDoorBatch = (
  kind: "door-leaf" | "door-glass" | "door-knob" | `exit-${"hardware" | "window" | "mat"}`,
  list: readonly DynamicDoor[],
  material: THREE.Material,
  shape: DoorBatch["shape"],
  geometry?: THREE.BufferGeometry,
) => void;

/** Doors: frames, locks and animation. */
export abstract class RendererDoors extends RendererState {
  /** Implemented in the main layer. */
  protected abstract fullWalls(): boolean;

  /** Kept to apply again when the floor is redrawn. */
  protected frameStates: ReadonlyMap<string, DoorFrameState> | undefined;
  protected connectorStates: ReadonlyMap<string, ConnectorState> | undefined;

  setDoorFrames(frames: ReadonlyMap<string, DoorFrameState>): void {
    this.frameStates = frames;
    this.doorFrames?.set(frames);
  }

  setConnectorStates(states: ReadonlyMap<string, ConnectorState>): void {
    this.connectorStates = states;
    this.connectorLabels?.setStates(states);
  }

  setOpenDoors(open: ReadonlySet<string>): void {
    for (const [id, s] of this.doorOpen) s.target = open.has(id) ? 1 : 0;
  }

  /** The empty holder of the colored borders; the session says which doors get one. */
  protected addDoorFrames(
    group: THREE.Group,
    doors: readonly DynamicDoor[],
    config: WorldConfig,
  ): void {
    const lowered = this.fullWalls() ? undefined : CUTAWAY_CONFIG.cutHeightM;
    this.doorFrames = new DoorFrames(doors, this.elevation, config.lintelBottomM, lowered);
    group.add(this.doorFrames.group);
    const lanterns = styleId() === "storybook" ? lanternGroup(doors, this.elevation) : undefined;
    if (lanterns) group.add(lanterns);
  }

  /** Hinged leaves of the automatic doors, all shut at first (SCR-031). */
  protected addDoors(
    group: THREE.Group,
    doors: readonly DynamicDoor[],
    config: WorldConfig,
    finishes: SurfaceFinishes | undefined,
  ): void {
    this.doorOpen = new Map(doors.map((d) => [d.door.id, { now: 0, target: 0 }]));
    const colorOf = (d: DynamicDoor): string =>
      d.door.exterior
        ? EXIT_DOOR_COLORS.leaf
        : (finishes?.doors?.get(d.door.id) ?? finishes?.defaultDoor ?? PALETTE.door);
    const make: MakeDoorBatch = (kind, list, material, shape, geometry = unitBox()) => {
      if (list.length === 0) return;
      const offsets: number[] = [];
      let count = 0;
      for (const d of list) {
        offsets.push(count);
        count += shape(d, 0).length;
      }
      const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, count));
      mesh.name = `boxes:${kind}`;
      if (kind === "exit-hardware" || kind === "exit-window") {
        mesh.userData.pick = "box";
        mesh.userData.doorPart = true;
      }
      // Glass is not picked or sight-blocking: a click or a look goes through it into the room.
      if (kind === "door-knob") {
        mesh.userData.pick = "box";
        mesh.userData.doorPart = true;
      }
      if (kind === "door-leaf") {
        mesh.userData.pick = "box";
        mesh.userData.doorPart = true;
        mesh.castShadow = true;
        const color = new THREE.Color();
        list.forEach((d, i) => {
          color.set(colorOf(d));
          for (let k = offsets[i] ?? 0; k < (offsets[i + 1] ?? count); k += 1)
            mesh.setColorAt(k, color);
        });
      }
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const batch: DoorBatch = { mesh, doors: list, offsets, shape };
      list.forEach((_, i) => {
        this.placeDoor(batch, i, 0);
      });
      this.doorBatches.push(batch);
      group.add(mesh);
    };
    make("door-leaf", doors, new THREE.MeshLambertMaterial(), (d, o) =>
      d.door.glazed ? glazedParts(d.door, config, o).frame : hingedLeaves(d.door, config, o),
    );
    this.addExitDoors(make, doors, config);
    // A way out has a push bar instead of a knob.
    make(
      "door-knob",
      doors.filter((d) => !d.door.exterior),
      new THREE.MeshLambertMaterial({ color: skin().knob.color }),
      (d, o) => doorKnobs(d.door, config, o),
      knobGeometry(config.doorLeafThicknessM),
    );
    make(
      "door-glass",
      doors.filter((d) => d.door.glazed),
      new THREE.MeshLambertMaterial({
        color: WINDOW_COLORS.glass,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
      (d, o) => glazedParts(d.door, config, o).glass,
    );
  }

  /** What tells the doors out of the building apart (SCR-2592). */
  private addExitDoors(
    make: MakeDoorBatch,
    doors: readonly DynamicDoor[],
    config: WorldConfig,
  ): void {
    const exits = doors.filter((d) => d.door.exterior);
    const lambert = (color: string): THREE.Material => new THREE.MeshLambertMaterial({ color });
    make("exit-hardware", exits, lambert(EXIT_DOOR_COLORS.metal), (d, o) =>
      exitHardware(d.door, config, o),
    );
    make(
      "exit-window",
      exits,
      new THREE.MeshBasicMaterial({ color: EXIT_DOOR_COLORS.daylight }),
      (d, o) => exitWindows(d.door, config, o),
    );
    make("exit-mat", exits, lambert(EXIT_DOOR_COLORS.mat), (d) => [exitMat(d.door)]);
  }

  private placeDoor(batch: DoorBatch, i: number, open: number): void {
    const d = batch.doors[i];
    if (!d) return;
    const m = new THREE.Matrix4();
    batch.shape(d, open).forEach((box, k) => {
      batch.mesh.setMatrixAt((batch.offsets[i] ?? 0) + k, boxMatrix(box, this.elevation, m));
    });
    // Ray tests (picking, sight) use these bounds: a moved leaf needs them measured again.
    batch.mesh.boundingSphere = null;
    batch.mesh.instanceMatrix.needsUpdate = true;
  }

  protected animateDoors(dt: number): void {
    // Each door moves once a frame, then every part of it (leaf, knobs, glass) follows.
    const moved = stepDoors(this.doorOpen, dt > 0 ? dt / DOOR_ANIMATE_S : 1);
    if (moved.size === 0) return;
    for (const batch of this.doorBatches)
      batch.doors.forEach((d, i) => {
        const open = moved.get(d.door.id);
        if (open !== undefined) this.placeDoor(batch, i, open);
      });
  }
}
