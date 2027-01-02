/** Doors: their openings, moving leaves, knobs, glazing and frames. */
import type { Vec2, FloorSpec } from "../../core";
import type { PlanDoor, BoxInstance } from "./types";
import { directionToPlan, lengthToPlan, toPlan } from "../plan";
import type { WorldConfig } from "../config";
import { wallThickness } from "./walls";

/** Three.js Y rotation that maps the local x axis onto plan direction `d`. */
export function rotationForDirection(d: Vec2): number {
  return Math.atan2(-d[1], d[0]);
}

/** Three.js Y rotation that maps the local +z axis (a prop's front) onto plan direction `d`. */
export function rotationFacing(d: Vec2): number {
  return Math.atan2(d[0], d[1]);
}

/** Converts a door to plan meters. */
export function planDoor(floor: FloorSpec, d: FloorSpec["doors"][number]): PlanDoor {
  const dir = directionToPlan(floor, d.wallAngleRad);
  const width = lengthToPlan(floor, d.widthPx);
  return {
    id: d.id,
    kind: d.kind,
    center: toPlan(floor, d.center),
    dir,
    normal: [-dir[1], dir[0]],
    width,
    leafLength: d.leafLengthPx === undefined ? width : lengthToPlan(floor, d.leafLengthPx),
    swingSide: d.swingSide,
    hinge: d.hinge,
    hostWallIds: d.hostWallIds,
    elevatorId: d.elevatorId,
    glazed: d.glazed === true,
    exterior: d.leadsOutside,
  };
}

function hostThickness(floor: FloorSpec, d: PlanDoor, config: WorldConfig): number {
  const host = floor.walls.find((w) => d.hostWallIds.includes(w.id));
  return host
    ? wallThickness(floor, host.thicknessPx, host.kind === "exterior", config)
    : config.minWallM;
}

/** Lintel over a door gap, a hair narrower and thinner than the gap and wall so no faces z-fight. */
export function lintel(d: PlanDoor, floor: FloorSpec, config: WorldConfig): BoxInstance {
  const height = Math.max(floor.wallHeightM - config.lintelBottomM - 0.002, 0.05);
  return {
    position: [d.center[0], config.lintelBottomM, d.center[1]],
    size: [d.width - 0.004, height, hostThickness(floor, d, config) - 0.006],
    rotationY: rotationForDirection(d.dir),
  };
}

/** Elevator assembly frame: two jamb posts and a header band, standing proud of the wall. */
export function elevatorFrame(d: PlanDoor, floor: FloorSpec, config: WorldConfig): BoxInstance[] {
  const rotationY = rotationForDirection(d.dir);
  const depth = hostThickness(floor, d, config) + 0.06;
  const h = config.lintelBottomM;
  const post = (t: number): BoxInstance => ({
    position: [d.center[0] + d.dir[0] * t, 0, d.center[1] + d.dir[1] * t],
    size: [0.1, h + 0.12, depth],
    rotationY,
  });
  const half = d.width / 2 + 0.05;
  return [
    post(-half),
    post(half),
    {
      position: [d.center[0], h, d.center[1]],
      size: [d.width + 0.2, 0.12, depth],
      rotationY,
    },
  ];
}

/**
 * Elevator car door panels (SCR-031): two panels in the wall plane that slide apart into the
 * jambs as `open` goes 0 → 1.
 */
export function elevatorPanels(d: PlanDoor, config: WorldConfig, open: number): BoxInstance[] {
  const rotationY = rotationForDirection(d.dir);
  const w = d.width / 2;
  const shift = (w / 2) * (1 + Math.min(1, Math.max(0, open)) * 0.9);
  return [-1, 1].map((s) => ({
    position: [d.center[0] + d.dir[0] * shift * s, 0, d.center[1] + d.dir[1] * shift * s],
    size: [w, config.lintelBottomM - 0.01, 0.05],
    rotationY,
  }));
}

/** Hinged door leaves opened by `open` (0 closed … 1 fully open) toward the swing side. */
export function hingedLeaves(d: PlanDoor, config: WorldConfig, open: number): BoxInstance[] {
  return leaves(d, config, config.doorOpenRad * Math.min(1, Math.max(0, open)));
}

/** Height of a door knob's center, and its distance in from the leaf's free edge (m). */
const KNOB_HEIGHT_M = 1;

const KNOB_INSET_M = 0.09;

/**
 * Where each leaf's knobs sit (SCR-1690): near the free edge, away from the hinge, turning with
 * the leaf. One per leaf, standing for the knob on each of its two faces.
 */
export function doorKnobs(d: PlanDoor, config: WorldConfig, open: number): BoxInstance[] {
  return hingedLeaves(d, config, open).map((leaf) => {
    // A leaf's length runs from its hinge toward its free edge.
    const along = leaf.size[0] / 2 - KNOB_INSET_M;
    return {
      position: [
        leaf.position[0] + Math.cos(leaf.rotationY) * along,
        KNOB_HEIGHT_M,
        leaf.position[2] - Math.sin(leaf.rotationY) * along,
      ],
      size: [1, 1, 1],
      rotationY: leaf.rotationY,
    };
  });
}

/** The window of a glazed leaf: its bottom and top (m) and the width of the stiles beside it. */
const GLASS_BOTTOM_M = 0.95;

const GLASS_TOP_M = 1.85;

const STILE_M = 0.16;

/**
 * A glazed door leaf (SCR-974) cut into the solid frame (bottom panel, two stiles, top rail) and
 * the pane, swung like any hinged door.
 */
export function glazedParts(
  d: PlanDoor,
  config: WorldConfig,
  open: number,
): { frame: BoxInstance[]; glass: BoxInstance[] } {
  const frame: BoxInstance[] = [];
  const glass: BoxInstance[] = [];
  const top = config.doorLeafHeightM;
  for (const leaf of hingedLeaves(d, config, open)) {
    const [length, , thickness] = leaf.size;
    const dx = Math.cos(leaf.rotationY);
    const dz = -Math.sin(leaf.rotationY);
    const part = (along: number, y: number, w: number, h: number, t: number): BoxInstance => ({
      position: [leaf.position[0] + dx * along, y, leaf.position[2] + dz * along],
      size: [w, h, t],
      rotationY: leaf.rotationY,
    });
    const stile = Math.min(STILE_M, length / 4);
    const pane = length - 2 * stile;
    frame.push(
      part(0, 0, length, GLASS_BOTTOM_M, thickness),
      part(-(length - stile) / 2, GLASS_BOTTOM_M, stile, GLASS_TOP_M - GLASS_BOTTOM_M, thickness),
      part((length - stile) / 2, GLASS_BOTTOM_M, stile, GLASS_TOP_M - GLASS_BOTTOM_M, thickness),
      part(0, GLASS_TOP_M, length, top - GLASS_TOP_M, thickness),
    );
    glass.push(part(0, GLASS_BOTTOM_M, pane, GLASS_TOP_M - GLASS_BOTTOM_M, thickness / 3));
  }
  return { frame, glass };
}

/** Door leaves: hinged at the jamb, opened by `angle` toward the swing side (doc 07 §2). */
function leaves(d: PlanDoor, config: WorldConfig, angle: number): BoxInstance[] {
  if (d.kind === "opening") return [];
  const jambs: { hinge: Vec2; closedDir: Vec2; length: number }[] = [];
  const start: Vec2 = [
    d.center[0] - (d.dir[0] * d.width) / 2,
    d.center[1] - (d.dir[1] * d.width) / 2,
  ];
  const end: Vec2 = [
    d.center[0] + (d.dir[0] * d.width) / 2,
    d.center[1] + (d.dir[1] * d.width) / 2,
  ];
  const back: Vec2 = [-d.dir[0], -d.dir[1]];
  if (d.kind === "double") {
    jambs.push({ hinge: start, closedDir: d.dir, length: d.width / 2 });
    jambs.push({ hinge: end, closedDir: back, length: d.width / 2 });
  } else if (d.hinge === "end") {
    jambs.push({ hinge: end, closedDir: back, length: Math.min(d.leafLength, d.width) });
  } else {
    jambs.push({ hinge: start, closedDir: d.dir, length: Math.min(d.leafLength, d.width) });
  }
  const side = d.swingSide === 0 ? 1 : d.swingSide;
  return jambs.map((j) => {
    const leafDir: Vec2 = [
      Math.cos(angle) * j.closedDir[0] + Math.sin(angle) * d.normal[0] * side,
      Math.cos(angle) * j.closedDir[1] + Math.sin(angle) * d.normal[1] * side,
    ];
    return {
      position: [
        j.hinge[0] + (leafDir[0] * j.length) / 2,
        0,
        j.hinge[1] + (leafDir[1] * j.length) / 2,
      ],
      size: [j.length, config.doorLeafHeightM, config.doorLeafThicknessM],
      rotationY: rotationForDirection(leafDir),
    };
  });
}
