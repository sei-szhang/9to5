/** The 3D renderer's scene, without a graphics card: what is built, shown, moved and picked. */
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Vec2 } from "../../src/core";
import { sessionScene } from "../../src/game/workweek-scene";
import { createRenderer, type RenderHandle } from "../../src/render";
import { buildFloorModel, type FloorModel } from "../../src/world";
import { makeBuilding } from "../helpers/building";
import { FakeWebGL } from "../helpers/fake-gl";
import { FakeCanvas, stubBrowser } from "../helpers/screen";
import { testWorld } from "../helpers/test-world";

vi.mock("three", async (original) => ({
  ...(await original<object>()),
  WebGLRenderer: (await import("../helpers/fake-gl")).FakeWebGL,
  PMREMGenerator: (await import("../helpers/fake-gl")).FakePMREM,
}));

const world = testWorld("full-world-test");
const scene = sessionScene(world, 7, new Map());
const model: FloorModel = world.office.models.get("f1-floor");
/** A building with desks and chairs drawn from its plan. */
const furnished = buildFloorModel(makeBuilding(), "f1");
const made: RenderHandle[] = [];

beforeEach(() => {
  stubBrowser();
});

afterEach(async () => {
  // Furnishings and people are placed a moment after the floor: let that happen first.
  await new Promise((done) => setTimeout(done, 0));
  for (const r of made.splice(0)) r.dispose();
  vi.unstubAllGlobals();
});

interface Shown {
  readonly r: RenderHandle;
  readonly gl: FakeWebGL;
  /** One frame with the player at `at`. */
  frame(at?: Vec2, dt?: number): void;
  /** The object of a name in the scene. */
  named(name: string): THREE.Object3D | undefined;
  all(match: (o: THREE.Object3D) => boolean): THREE.Object3D[];
}

function show(options: Partial<Parameters<typeof createRenderer>[1]> = {}): Shown {
  const canvas = new FakeCanvas() as unknown as HTMLCanvasElement;
  const r = createRenderer(canvas, { quality: "high", lowWalls: false, ...options });
  made.push(r);
  const gl = FakeWebGL.last;
  if (!gl || !scene) throw new Error("Nothing to draw with.");
  r.resize(800, 600, 2);
  r.setDecor(scene.decor);
  r.loadFloor(model);
  const frame = (at: Vec2 = scene.spawn.position, dt = 0.1): void => {
    const pose = { position: at, facing: 0 };
    r.update({
      entities: [{ id: 1, previous: pose, current: pose, pose: { state: "idle", phase: 0 } }],
      alpha: 1,
      dt,
      followId: 1,
      highlight: undefined,
      marker: undefined,
    });
  };
  frame();
  const all = (match: (o: THREE.Object3D) => boolean): THREE.Object3D[] => {
    const found: THREE.Object3D[] = [];
    gl.scene?.traverse((o) => {
      if (match(o)) found.push(o);
    });
    return found;
  };
  return { r, gl, frame, named: (name) => gl.scene?.getObjectByName(name), all };
}

const instances = (o: THREE.Object3D | undefined): number[] => [
  ...((o as THREE.InstancedMesh | undefined)?.instanceMatrix.array ?? []),
];

describe("a floor", () => {
  it("is built with its doors, and drawn at the screen's size", () => {
    const s = show();

    expect(s.named("boxes:door-leaf")).toBeDefined();
    expect(s.named("boxes:door-knob")).toBeDefined();
    expect(s.gl.size).toEqual([800, 600]);
    expect(s.gl.pixelRatio).toBe(2);
    expect(s.r.stats()).toMatchObject({ drawCalls: 5, triangles: 60 });
    expect(s.r.windowCount()).toBeGreaterThanOrEqual(0);
    expect(s.r.pictureCount()).toBeGreaterThanOrEqual(0);
  });

  it("is replaced, not added to, when another is loaded", () => {
    const s = show();
    const count = s.all(() => true).length;

    s.r.loadFloor(world.office.models.get("f2-floor"));
    s.r.loadFloor(model);
    s.frame();

    expect(s.all(() => true).length).toBe(count);
    expect(s.all((o) => o.name === "boxes:door-leaf")).toHaveLength(1);
  });

  it("marks the ways out, and shows glass in glazed doors", () => {
    const s = show();

    expect(s.named("boxes:exit-hardware")).toBeDefined();
    expect(s.named("boxes:exit-mat")).toBeDefined();
    expect(s.named("boxes:door-glass")).toBeDefined();
  });

  it("swings an opened door over a few frames, and shuts it again", () => {
    const s = show();
    const shut = instances(s.named("boxes:door-leaf"));
    const doors = new Set(model.geometry.doors.map((d) => d.door.id));

    s.r.setOpenDoors(doors);
    s.frame(undefined, 0.05);
    const halfway = instances(s.named("boxes:door-leaf"));
    s.frame(undefined, 1);
    const open = instances(s.named("boxes:door-leaf"));
    s.r.setOpenDoors(new Set());
    s.frame(undefined, 1);

    expect(halfway).not.toEqual(shut);
    expect(open).not.toEqual(halfway);
    expect(instances(s.named("boxes:door-leaf"))).toEqual(shut);
  });

  it("frames the doors whose locks are known, also after a change of style", () => {
    const s = show();
    const id = model.geometry.doors[0]?.door.id ?? "";

    s.r.setDoorFrames(new Map([[id, "locked"]]));
    expect(s.named(`door-frame:${id}:locked`)).toBeDefined();
    s.r.setStyle("comic");
    s.frame();
    expect(s.named(`door-frame:${id}:locked`)).toBeDefined();
    s.r.setDoorFrames(new Map([[id, "unlocked"]]));
    expect(s.named(`door-frame:${id}:locked`)).toBeUndefined();
    expect(s.named(`door-frame:${id}:unlocked`)).toBeDefined();
  });

  it("empties the props of a hidden room and shows them again", () => {
    const s = show();
    s.r.loadFloor(furnished);
    const props = () => s.all((o) => o.name.startsWith("props:")).map((o) => instances(o).join());
    const before = props();
    const rooms = new Set(furnished.geometry.slabs.map((slab) => slab.roomId));
    expect(before.length).toBeGreaterThan(0);

    s.r.setHiddenRooms(rooms);
    const hidden = props();
    s.r.setHiddenRooms(new Set());

    expect(hidden).not.toEqual(before);
    expect(props()).toEqual(before);
  });
});

describe("the view", () => {
  it("picks the floor under the middle of the screen, near the player", () => {
    const s = show();

    const hit = s.r.pick(400, 300);

    const [x, z] = scene?.spawn.position ?? [0, 0];
    expect(
      Math.hypot((hit.floorPoint?.[0] ?? 99) - x, (hit.floorPoint?.[1] ?? 99) - z),
    ).toBeLessThan(2);
  });

  it("puts a point of the floor where a click on it picks it again", () => {
    const s = show();
    const [x, z] = scene?.spawn.position ?? [0, 0];

    const px = s.r.screenOf([x + 0.5, z + 0.5], 0);
    const back = px && s.r.pick(px[0], px[1]).floorPoint;

    expect(back?.[0]).toBeCloseTo(x + 0.5, 1);
    expect(back?.[1]).toBeCloseTo(z + 0.5, 1);
  });

  it("turns by a drag, unless locked behind the player, and resets", () => {
    const s = show();
    const start = s.r.yaw();

    s.r.rotateByDrag(100);
    expect(s.r.yaw()).not.toBeCloseTo(start);
    s.r.resetView();
    s.frame(undefined, 10);
    expect(s.r.yaw()).toBeCloseTo(start);

    s.r.setCameraLock(true);
    s.r.rotateByDrag(100);
    expect(s.r.yaw()).toBeCloseTo(start);
    s.frame(undefined, 10);
    // Behind a player who faces +x, the camera looks along +x.
    expect(s.r.viewDirection()[0]).toBeCloseTo(1, 2);
  });

  it("zooms within limits", () => {
    const s = show();
    const height = (): number => s.gl.camera?.position.y ?? 0;
    const zoomed = (steps: number): number => {
      s.r.zoomBy(steps);
      s.frame(undefined, 10);
      return height();
    };
    const usual = height();

    const out = zoomed(3);
    const most = zoomed(100);
    const further = zoomed(5);

    expect(out).toBeGreaterThan(usual);
    expect(further).toBeCloseTo(most);
    expect(zoomed(-200)).toBeLessThan(usual);
  });

  it("stands at eye height with ceilings in first person, and comes back", () => {
    const s = show({ lowWalls: true });
    const lintels = () => s.named("boxes:lintel")?.visible;
    const third = s.gl.camera?.position.y ?? 0;
    expect(lintels()).toBe(false);

    s.r.setFirstPerson({ yaw: Math.PI / 2, pitch: 0, eyeHeightM: 1.6, fovDeg: 70 });
    s.r.setSpeech("player", "Hello");
    s.frame();

    expect(s.gl.camera?.position.y).toBeCloseTo(model.elevationM + 1.6);
    expect(s.r.viewDirection()[1]).toBeCloseTo(1);
    expect(s.gl.camera?.fov).toBe(70);
    expect(lintels()).toBe(true);

    s.r.setFirstPerson(undefined);
    s.frame();
    expect(s.gl.camera?.position.y).toBeCloseTo(third);
    expect(lintels()).toBe(false);
  });

  it("raises the walls again when low walls are switched off", () => {
    const s = show({ lowWalls: true });

    s.r.setLowWalls(false);

    expect(s.named("boxes:lintel")?.visible).toBe(true);
  });
});

describe("looks and light", () => {
  it.each(["comic", "pixel", "sketch", "noir", "papercraft", "storybook", "cyber"] as const)(
    "draws the floor, the player and an emote in the %s style",
    (style) => {
      const s = show();

      s.r.setStyle(style);
      s.r.loadFloor(furnished);
      s.r.setPlayerMood("happy");
      s.r.setPlayerColor("#123456");
      s.r.emote("player", "wave");
      s.r.setQuality("medium");
      s.frame();
      s.r.setFirstPerson({ yaw: 0, pitch: 0, eyeHeightM: 1.6, fovDeg: 70 });
      s.frame();

      expect(s.named("boxes:door-leaf")).toBeDefined();
      expect(s.all((o) => o.name.startsWith("props:")).length).toBeGreaterThan(0);
      expect(s.gl.camera?.position.y).toBeCloseTo(furnished.elevationM + 1.6);
    },
  );

  it("darkens the surroundings in the evening", () => {
    const s = show();

    s.r.setTimeOfDay(12 * 60);
    const noon = s.gl.clearColor;
    s.r.setTimeOfDay(17 * 60);

    expect(s.gl.clearColor).not.toBe(noon);
  });

  it("casts shadows at high quality only", () => {
    const s = show();
    expect(s.gl.shadowMap.enabled).toBe(true);

    s.r.setQuality("low");

    expect(s.gl.shadowMap.enabled).toBe(false);
    expect(s.gl.pixelRatio).toBe(0.75);
  });

  it("shows and clears the chat triangle and the player's speech", () => {
    const s = show();
    const yellow = (o: THREE.Object3D): boolean =>
      o instanceof THREE.Mesh &&
      o.material instanceof THREE.MeshBasicMaterial &&
      o.material.color.getHexString() === "ffd24a";
    /** "cone" and "bubble", while they are seen. */
    const shown = () =>
      s
        .all((o) => o.visible && (yellow(o) || o.renderOrder === 6))
        .map((o) => (o.renderOrder === 6 ? "bubble" : "cone"))
        .sort();
    expect(shown()).toEqual([]);

    s.r.setChatCone({ origin: [1, 1], facing: 0, halfAngle: 0.5, range: 2 });
    s.r.setSpeech("player", "Hello");
    s.frame();
    expect(shown()).toEqual(["bubble", "cone"]);
    // A new line takes the old one's place.
    s.r.setSpeech("player", "Bye");
    expect(shown()).toEqual(["bubble", "cone"]);

    s.r.setChatCone(undefined);
    s.r.setSpeech("player", undefined);
    s.frame();
    expect(shown()).toEqual([]);
  });

  it("waits for the shaders and gives the graphics back", async () => {
    const s = show();

    await s.r.ready();
    made.splice(0);
    s.r.dispose();

    expect(s.gl.disposed).toBe(true);
  });
});
