import { describe, expect, it } from "vitest";
import { Mesh, type Material } from "three";
import type { Vec2 } from "../core";
import { buildFloorModel, type ConnectorZone, type WallPiece } from "../world";
import { loadPreset } from "../../test/helpers/presets";
import {
  CAMERA_CONFIG,
  cameraOffset,
  lerpAngle,
  rayPlaneY,
  screenToPlanDirection,
  springStep,
  wrapAngle,
  lockedYaw,
  yawAfterDrag,
} from "./camera-math";
import { CONNECTOR_LABEL_RADIUS_M, labelSpot } from "../world";
import { animateCuts, cutTargets } from "./cutaway";
import { fromMinimap, minimapTransform, toMinimap } from "./minimap";
import { planGeometry, wallSegments } from "./meshes";
import { WindowMeshes } from "./windows";
import { cutWallHeight, resolvePick, WALL_STEP_BACK_M } from "./picking";

const DEG = Math.PI / 180;
const close = (a: Vec2, b: Vec2): void => {
  expect(a[0]).toBeCloseTo(b[0], 6);
  expect(a[1]).toBeCloseTo(b[1], 6);
};

describe("camera math (doc 07 §5)", () => {
  it("wraps angles into (−π, π]", () => {
    expect(wrapAngle(0)).toBeCloseTo(0, 9);
    expect(wrapAngle(Math.PI)).toBeCloseTo(Math.PI, 9);
    expect(wrapAngle(-Math.PI)).toBeCloseTo(Math.PI, 9);
    expect(wrapAngle(3 * Math.PI + 0.5)).toBeCloseTo(-Math.PI + 0.5, 9);
    expect(wrapAngle(-0.25)).toBeCloseTo(-0.25, 9);
  });

  it("locks the camera behind the player: it looks along the player's facing", () => {
    for (const facing of [0, 1, Math.PI / 2, -2.5, 3]) {
      const yaw = lockedYaw(facing);
      expect(-Math.sin(yaw)).toBeCloseTo(Math.cos(facing), 9);
      expect(-Math.cos(yaw)).toBeCloseTo(Math.sin(facing), 9);
    }
  });

  it("turns the yaw by the drag distance and keeps WASD camera-relative (SCR-019)", () => {
    const start = CAMERA_CONFIG.yawDeg * DEG;
    const yaw = yawAfterDrag(start, 100);
    expect(yaw).toBeCloseTo(start + 100 * CAMERA_CONFIG.rotateRadPerPx, 9);
    expect(yawAfterDrag(yaw, -100)).toBeCloseTo(start, 9);
    // A full turn of drag comes back to the start.
    const full = (2 * Math.PI) / CAMERA_CONFIG.rotateRadPerPx;
    expect(Math.abs(wrapAngle(yawAfterDrag(start, full) - start))).toBeLessThan(1e-9);
    // W always points away from the camera, whatever the yaw.
    for (const y of [0, 1, 2.5, -2]) {
      const [cx, , cz] = cameraOffset(y, CAMERA_CONFIG.pitchDeg * DEG, 10);
      const w = screenToPlanDirection(1, 0, y);
      expect(w[0] * cx + w[1] * cz).toBeLessThan(0);
    }
  });

  it("places the camera behind and above the target", () => {
    const [x, y, z] = cameraOffset(CAMERA_CONFIG.yawDeg * DEG, CAMERA_CONFIG.pitchDeg * DEG, 22);
    expect(Math.hypot(x, y, z)).toBeCloseTo(22, 6);
    expect(y).toBeGreaterThan(0);
    expect(x).toBeCloseTo(z, 6);
  });

  it("maps W to (−sin yaw, −cos yaw), i.e. away from the camera", () => {
    const yaw = 45 * DEG;
    close(screenToPlanDirection(1, 0, yaw), [-Math.sin(yaw), -Math.cos(yaw)]);
    const right = screenToPlanDirection(0, 1, yaw);
    const fwd = screenToPlanDirection(1, 0, yaw);
    expect(right[0] * fwd[0] + right[1] * fwd[1]).toBeCloseTo(0, 6);
    expect(Math.hypot(...screenToPlanDirection(1, 1, yaw))).toBeCloseTo(1, 6);
    expect(screenToPlanDirection(0, 0, yaw)).toEqual([0, 0]);
  });

  it("D is to the right on screen: W then D turns clockwise seen from above", () => {
    // With yaw 0 the camera looks north (−z); right on screen is east (+x).
    close(screenToPlanDirection(0, 1, 0), [1, 0]);
    close(screenToPlanDirection(1, 0, 0), [0, -1]);
  });

  it("springs settle on the target without overshoot", () => {
    let v = 0;
    let x = 0;
    for (let i = 0; i < 120; i += 1) {
      [x, v] = springStep(x, v, 10, 0.15, 1 / 60);
      expect(x).toBeLessThanOrEqual(10 + 1e-6);
    }
    expect(x).toBeCloseTo(10, 3);
  });

  it("intersects rays with the floor plane", () => {
    expect(rayPlaneY([0, 10, 0], [0, -1, 1], 0)).toEqual([0, 10]);
    expect(rayPlaneY([0, 10, 0], [1, 0, 0], 0)).toBeUndefined();
    expect(rayPlaneY([0, 10, 0], [0, 1, 0], 0)).toBeUndefined();
  });

  it("interpolates angles along the shorter arc", () => {
    expect(lerpAngle(170 * DEG, -170 * DEG, 0.5)).toBeCloseTo(180 * DEG, 6);
    expect(lerpAngle(-170 * DEG, 170 * DEG, 0.5)).toBeCloseTo(-180 * DEG, 6);
  });
});

describe("cutaway (doc 07 §6)", () => {
  const wall = (a: Vec2, b: Vec2): WallPiece => ({
    a,
    b,
    thickness: 0.15,
    height: 2.7,
    sides: [undefined, undefined],
    exterior: false,
    extendA: true,
    extendB: true,
  });
  it("cuts walls between camera and player and nearby walls on the camera side", () => {
    const walls = [
      wall([-5, 2], [5, 2]), // crosses the sight line
      wall([-5, -2], [5, -2]), // behind the player, stays up
      wall([-5, 1], [-3, 1]), // near, camera side
      wall([20, 1], [22, 1]), // far away
    ];
    expect([...cutTargets(walls, [0, 0], [0, 10])]).toEqual([1, 0, 1, 0]);
  });

  it("cuts the walls between camera and player at any yaw (SCR-019)", () => {
    // A square room of 4 walls around the player: at each yaw, the wall the camera looks
    // through is cut and the wall opposite stays up.
    const box = [
      wall([-3, -3], [3, -3]), // north
      wall([3, -3], [3, 3]), // east
      wall([3, 3], [-3, 3]), // south
      wall([-3, 3], [-3, -3]), // west
    ];
    for (const [yawDeg, cut, up] of [
      [0, 2, 0],
      [90, 1, 3],
      [180, 0, 2],
      [-90, 3, 1],
    ] as const) {
      const [cx, , cz] = cameraOffset(yawDeg * DEG, CAMERA_CONFIG.pitchDeg * DEG, 22);
      const t = cutTargets(box, [0, 0], [cx, cz]);
      expect(t[cut], `yaw ${yawDeg}`).toBe(1);
      expect(t[up], `yaw ${yawDeg}`).toBe(0);
    }
  });

  it("animates cut values toward their targets", () => {
    const cur = new Float32Array([0, 1, 0.5]);
    const changed = animateCuts(cur, new Uint8Array([1, 0, 0]), 0.1, 0.2);
    expect(changed).toBe(true);
    expect([...cur]).toEqual([0.5, 0.5, 0]);
    expect(animateCuts(new Float32Array([1]), new Uint8Array([1]), 0.1, 0.2)).toBe(false);
    const snap = new Float32Array([0]);
    animateCuts(snap, new Uint8Array([1]), 0.01, 0);
    expect(snap[0]).toBe(1);
  });
});

describe("minimap transform (doc 07 §7)", () => {
  it("fits the floor in the canvas and round-trips points", () => {
    const spec = loadPreset("preset-floor-2");
    const model = buildFloorModel(spec, "f1");
    const t = minimapTransform(model, 200);
    for (const room of model.rooms) {
      for (const p of room.polygon) {
        const q = toMinimap(t, p);
        expect(q[0]).toBeGreaterThanOrEqual(7.99);
        expect(q[0]).toBeLessThanOrEqual(192.01);
        expect(q[1]).toBeGreaterThanOrEqual(7.99);
        expect(q[1]).toBeLessThanOrEqual(192.01);
        close(fromMinimap(t, q), p);
      }
    }
  });
});

describe("picking (issue #20)", () => {
  const cam: Vec2 = [0, 0];
  const floor = { at: [10, 0] as Vec2, distance: 20 };

  it("uses the floor when nothing is in front of it", () => {
    expect(resolvePick([], floor, cam)).toEqual({
      floorPoint: [10, 0],
      objectPoint: [10, 0],
      surface: "floor",
    });
    expect(resolvePick([], undefined, cam).surface).toBe("none");
    const behind = [{ kind: "wall" as const, distance: 25, at: [12, 0] as Vec2 }];
    expect(resolvePick(behind, floor, cam).surface).toBe("floor");
  });

  it("a wall in front hides objects behind it and steps the walk target back", () => {
    const r = resolvePick([{ kind: "wall", distance: 12, at: [6, 0] }], floor, cam);
    expect(r.surface).toBe("wall");
    expect(r.objectPoint).toBeUndefined();
    close(r.floorPoint!, [6 - WALL_STEP_BACK_M, 0]);
  });

  it("a prop in front selects the prop by its anchor", () => {
    const r = resolvePick(
      [{ kind: "object", distance: 12, at: [6.2, 0.1], anchor: [6, 0] }],
      floor,
      cam,
    );
    expect(r).toEqual({ floorPoint: [6.2, 0.1], objectPoint: [6, 0], surface: "object" });
  });

  it("cut walls are lower", () => {
    expect(cutWallHeight(3, 0, 0.3)).toBeCloseTo(3);
    expect(cutWallHeight(3, 1, 0.3)).toBeCloseTo(0.9);
    expect(cutWallHeight(3, 0.5, 0.3)).toBeCloseTo(1.95);
  });
});

describe("floor slabs face up (D-106, issue #110)", () => {
  it("winds every triangle counter-clockwise seen from above, whatever the polygon winding", () => {
    for (const positions of [
      [0, 0, 4, 0, 4, 3, 0, 3], // y-down winding
      [0, 0, 0, 3, 4, 3, 4, 0], // the other way round
    ]) {
      const g = planGeometry([{ positions, indices: [0, 1, 2, 0, 2, 3] }] as never, 0);
      const pos = g.getAttribute("position");
      const idx = g.getIndex()!;
      for (let t = 0; t < idx.count; t += 3) {
        const [a, b, c] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
        const ny =
          (pos.getZ(b) - pos.getZ(a)) * (pos.getX(c) - pos.getX(a)) -
          (pos.getX(b) - pos.getX(a)) * (pos.getZ(c) - pos.getZ(a));
        expect(ny).toBeGreaterThan(0);
      }
    }
  });
});

describe("window openings in walls (SCR-270)", () => {
  const wall: WallPiece = {
    a: [0, 0],
    b: [10, 0],
    sides: [undefined, undefined],
    thickness: 0.2,
    height: 2.7,
    exterior: true,
    extendA: true,
    extendB: false,
  };
  const win = (x: number, pieceIndex = 0) => ({
    id: `w${String(x)}`,
    roomId: "r",
    source: "procedural" as const,
    center: [x, 0] as Vec2,
    width: 1.2,
    height: 0.9,
    sill: 1,
    thickness: 0.2,
    rotationY: 0,
    pieceIndex,
  });

  it("keeps a wall without windows as one segment, corner extension included", () => {
    expect(wallSegments([wall], [])).toEqual([{ piece: 0, from: -0.096, to: 10 }]);
  });

  it("splits a wall between its windows, one opening per segment", () => {
    const segments = wallSegments([wall], [win(7), win(2)]);
    expect(segments.map((s) => [s.from, s.to])).toEqual([
      [-0.096, 4.5],
      [4.5, 10],
    ]);
    const hole = segments[0]!.hole!;
    // Back from box units to meters: the opening is the window, a hair smaller.
    expect((hole[0] + 0.5) * 4.596 - 0.096).toBeCloseTo(1.4, 2);
    expect((hole[1] + 0.5) * 4.596 - 0.096).toBeCloseTo(2.6, 2);
    expect(hole[2] * 2.7).toBeCloseTo(1, 2);
    expect(hole[3] * 2.7).toBeCloseTo(1.9, 2);
  });

  it("merges overlapping windows into one opening", () => {
    expect(wallSegments([wall], [win(2), win(2.5)])).toHaveLength(1);
  });
});

describe("stair and elevator labels (SCR-271)", () => {
  const zone: ConnectorZone = {
    connectorId: "s",
    kind: "stairs",
    name: "Stairs",
    position: [0, 0],
    radius: 1.2,
    spot: [0, 0],
    arrival: [0, 1],
    arrivalFacing: Math.PI / 2,
  };

  it("sits on the badge when the floor there is clear", () => {
    expect(labelSpot(zone, [])).toEqual([0, 0]);
  });

  it("moves toward the arrival point, clear of the stair steps", () => {
    // A step reaching 0.4 m past the badge.
    const step = { position: [0, 0, -0.1], size: [2, 0.15, 1], rotationY: 0 } as const;
    const [x, z] = labelSpot(zone, [step]);
    expect(x).toBe(0);
    expect(z - CONNECTOR_LABEL_RADIUS_M).toBeGreaterThanOrEqual(0.38);
    expect(z - CONNECTOR_LABEL_RADIUS_M).toBeLessThan(0.46);
  });
});

describe("windows on a wall out of the way (SCR-272)", () => {
  const placement = {
    id: "w",
    roomId: "r",
    source: "procedural" as const,
    center: [2, 0] as Vec2,
    width: 1.2,
    height: 0.9,
    sill: 1,
    thickness: 0.2,
    rotationY: 0,
    pieceIndex: 0,
  };
  const opacities = (w: WindowMeshes): number[] =>
    w.group.children[0]!.children.flatMap((m) =>
      m instanceof Mesh ? [(m.material as Material).opacity] : [],
    );

  it("stay on a see-through wall, faded, and come back solid", () => {
    const windows = new WindowMeshes([placement], 0);
    const solid = opacities(windows);
    windows.setCuts([1], true);
    expect(windows.group.children[0]!.visible).toBe(true);
    opacities(windows).forEach((o, i) => {
      expect(o).toBeLessThanOrEqual(solid[i]!);
    });
    windows.setCuts([0], true);
    expect(opacities(windows)).toEqual(solid);
  });

  it("are gone with a lowered wall", () => {
    const windows = new WindowMeshes([placement], 0);
    windows.setCuts([1], false);
    expect(windows.group.children[0]!.visible).toBe(false);
  });
});
