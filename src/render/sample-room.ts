/**
 * A corner of a room to try wall and floor colors in: two walls, a door and a few things, in the
 * game's own materials and colors.
 */
import * as THREE from "three";
import { Character } from "./character";
import { PALETTE } from "./palette";
import { propGeometry } from "./props";
import type { PropKind } from "../world";

/** The floor of the sample room, in meters. */
const WIDTH = 4.6;
const DEPTH = 3.6;
const WALL_M = 1.9;
const THICK = 0.12;

/** What stands in the room: the prop, where, and its turn in quarter circles. */
const THINGS: readonly (readonly [PropKind, number, number, number])[] = [
  ["desk", -0.6, -1.25, 0],
  ["computer", -0.6, -1.3, 0],
  ["water", 1.7, -1.4, 0],
  ["sofa", -1.75, 0.5, 1],
];

/** The floor and wall colors to show. */
export interface RoomColors {
  readonly floor: string;
  readonly wall: string;
}

/** The sample room: its scene object, painted by `paint`. */
export interface SampleRoom {
  readonly root: THREE.Group;
  readonly paint: (colors: RoomColors) => void;
  readonly dispose: () => void;
}

/** Builds the sample room around the origin, open to +x and +z. */
export function sampleRoom(): SampleRoom {
  const root = new THREE.Group();
  const floor = new THREE.MeshLambertMaterial({ color: PALETTE.floor.office });
  const wall = new THREE.MeshLambertMaterial({ color: PALETTE.wall });
  const made: { dispose: () => void }[] = [floor, wall];
  const box = (
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    material: THREE.Material,
  ): void => {
    const geometry = new THREE.BoxGeometry(...size);
    made.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    root.add(mesh);
  };
  const plain = (color: string): THREE.Material => {
    const material = new THREE.MeshLambertMaterial({ color });
    made.push(material);
    return material;
  };
  const cap = plain(PALETTE.wallCap);
  const x = -WIDTH / 2 - THICK / 2;
  const z = -DEPTH / 2 - THICK / 2;
  box([WIDTH, THICK, DEPTH], [0, -THICK / 2, 0], floor);
  box([WIDTH + THICK, WALL_M, THICK], [-THICK / 2, WALL_M / 2, z], wall);
  box([THICK, WALL_M, DEPTH], [x, WALL_M / 2, 0], wall);
  box([WIDTH + THICK, 0.04, THICK], [-THICK / 2, WALL_M + 0.02, z], cap);
  box([THICK, 0.04, DEPTH], [x, WALL_M + 0.02, 0], cap);
  box([0.9, 1.6, 0.04], [0.8, 0.8, -DEPTH / 2 + 0.02], plain(PALETTE.door));

  const props = new THREE.MeshLambertMaterial({ vertexColors: true });
  made.push(props);
  for (const [kind, px, pz, turn] of THINGS) {
    const geometry = propGeometry(kind);
    made.push(geometry);
    const mesh = new THREE.Mesh(geometry, props);
    mesh.position.set(px, 0, pz);
    mesh.rotation.y = (turn * Math.PI) / 2;
    root.add(mesh);
  }
  // Someone to judge the size by, facing the open side.
  const person = new Character({}, PALETTE.accent);
  person.update(0.5, 0, 0.4, Math.PI / 3, { state: "idle", phase: 0 }, 0);
  root.add(person.root);
  made.push(person);

  return {
    root,
    paint: (colors) => {
      floor.color.set(colors.floor);
      wall.color.set(colors.wall);
    },
    dispose: () => {
      for (const m of made) m.dispose();
    },
  };
}
