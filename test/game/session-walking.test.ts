/** Walking, using and clicking in a live play session: the real rules, a fake screen. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { SPOT_USE_M } from "../../src/game/workweek-scene";
import { FakeRenderer } from "../helpers/fake-renderer";
import { play, type Played } from "../helpers/session";
import { event } from "../helpers/screen";
import { testWorld } from "../helpers/test-world";

const renderers: FakeRenderer[] = [];

vi.mock("../../src/render", async (original) => ({
  ...(await original<object>()),
  createRenderer: () => {
    const fake = new FakeRenderer();
    renderers.push(fake);
    return fake.handle();
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const fake = (): FakeRenderer => {
  const last = renderers.at(-1);
  if (!last) throw new Error("No renderer was made.");
  return last;
};

const apart = (a: readonly [number, number], b: readonly [number, number]): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

function fetch(options: Parameters<typeof play>[2] = {}): Played {
  return play(testWorld("tutorial-fetch-tasks"), fake, options);
}

const spot = (p: Played, id: string) => {
  const found = [...p.scene.spots, ...p.scene.pickups].find((s) => s.id === id);
  if (!found) throw new Error(`No ${id} in the world.`);
  return found;
};

/** A click of the mouse on what the renderer says is there. */
function click(p: Played, at: readonly [number, number], onObject = true): void {
  p.renderer.hit = { floorPoint: at, ...(onObject ? { objectPoint: at } : {}) };
  p.canvas.dispatchEvent(event("pointerdown", { button: 0, clientX: 5, clientY: 5 }));
  p.window.dispatchEvent(event("pointerup"));
}

describe("walking with the keys", () => {
  it("moves while a movement key is held and stops when it is let go", () => {
    const manual = vi.fn();
    const p = fetch({ onManual: manual });
    const start = p.at();

    p.key("KeyA", true);
    p.run(0.5);
    p.key("KeyA", false);
    p.run(1);
    const stopped = p.at();
    p.run(0.5);

    expect(apart(start, stopped)).toBeGreaterThan(0.5);
    expect(apart(stopped, p.at())).toBeLessThan(0.01);
    expect(manual).toHaveBeenCalled();
  });

  it("leaves keys typed into a field alone", () => {
    const p = fetch();
    const start = p.at();

    p.window.dispatchEvent(
      Object.defineProperty(event("keydown", { code: "KeyA" }), "target", {
        value: { tagName: "INPUT" },
      }),
    );
    p.run(0.5);

    expect(apart(start, p.at())).toBeLessThan(0.01);
  });

  it("lets go of the keys when the window loses the focus", () => {
    const p = fetch();
    p.key("KeyA", true);
    p.run(0.3);

    p.window.dispatchEvent(event("blur"));
    p.run(1);
    const stopped = p.at();
    p.run(0.5);

    expect(apart(stopped, p.at())).toBeLessThan(0.01);
  });

  it("ignores held and new movement keys while a window is over the game", () => {
    const p = fetch();
    p.key("KeyA", true);
    p.run(0.3);

    p.session.setKeysLocked(true);
    p.run(1);
    const stopped = p.at();
    p.key("KeyD", true);
    p.run(0.5);
    expect(apart(stopped, p.at())).toBeLessThan(0.01);

    p.session.setKeysLocked(false);
    p.key("KeyD", true);
    p.run(0.5);
    expect(apart(stopped, p.at())).toBeGreaterThan(0.5);
  });

  it("holds the office still while paused or the page is hidden", () => {
    const p = fetch();
    const seconds = (): number => p.session.sim.gameSeconds;

    p.session.setPaused(true);
    p.key("KeyA", true);
    const before = seconds();
    p.run(1);
    expect(seconds()).toBe(before);

    p.session.setPaused(false);
    p.document.hidden = true;
    p.run(1);
    expect(seconds()).toBe(before);

    p.document.hidden = false;
    p.run(1);
    expect(seconds()).toBeGreaterThan(before);
  });

  it("runs the office faster at a higher game speed", () => {
    const p = fetch();
    const passed = (): number => {
      const before = p.session.sim.gameSeconds;
      p.run(2);
      return p.session.sim.gameSeconds - before;
    };
    const normal = passed();

    p.session.setSpeed(2);

    expect(passed()).toBeCloseTo(normal * 2, 0);
  });
});

describe("walking up to a person or a thing", () => {
  it("ends within reach and turned to them", () => {
    const p = fetch();
    const devon = spot(p, "devon-at-office");

    p.session.walkUpTo(devon);
    p.arrive();

    const [x, z] = p.at();
    expect(apart(p.at(), devon.position)).toBeLessThanOrEqual(SPOT_USE_M);
    expect(p.session.sim.currentRoom()?.id).toBe(devon.roomId);
    const toward = Math.atan2(devon.position[1] - z, devon.position[0] - x);
    expect(Math.cos(toward - p.session.playerFacing())).toBeGreaterThan(0.99);
  });

  it("walks first on a click from afar, and talks on a click within reach", () => {
    const talked: string[] = [];
    const p = fetch({ onSpot: (id) => talked.push(id) });
    const devon = spot(p, "devon-at-office");

    click(p, devon.position);
    expect(talked).toEqual([]);
    p.arrive();
    click(p, devon.position);

    expect(talked).toEqual(["devon-at-office"]);
  });

  it("uses a pickup within reach and no longer once it is collected", () => {
    const used: string[] = [];
    let gone = false;
    const p = fetch({ onPickup: (id) => used.push(id), collected: () => gone });
    const parcel = spot(p, "west-parcel");

    click(p, parcel.position);
    p.arrive();
    p.session.useNearby();
    expect(used).toEqual(["west-parcel"]);

    gone = true;
    p.session.useNearby();
    expect(used).toEqual(["west-parcel"]);
  });

  it("opens the computer from beside it and walks back to it from elsewhere", () => {
    const opened = vi.fn();
    const p = fetch({ onComputer: opened });
    const station = p.scene.station;
    if (!station) throw new Error("No computer.");

    p.session.useNearby();
    expect(opened).toHaveBeenCalledTimes(1);

    p.session.walkUpTo(spot(p, "devon-at-office"));
    p.arrive();
    click(p, station.position);
    expect(opened).toHaveBeenCalledTimes(1);

    p.arrive();
    expect(apart(p.at(), station.position)).toBeLessThanOrEqual(SPOT_USE_M);
    click(p, station.position);
    expect(opened).toHaveBeenCalledTimes(2);
  });

  it("jumps beside a person only with the perk that does that", () => {
    const p = fetch();
    const before = p.at();

    p.session.teleportToNpc("devon-at-office");

    expect(p.at()).toEqual(before);
  });
});

describe("clicks and drags", () => {
  it("walks to a clicked point of the floor", () => {
    const p = fetch();
    const target: [number, number] = [p.at()[0] - 2, p.at()[1]];

    click(p, target, false);
    p.arrive();

    expect(apart(p.at(), target)).toBeLessThan(0.3);
  });

  it("does nothing for a click beside the world", () => {
    const manual = vi.fn();
    const p = fetch({ onManual: manual });

    p.renderer.hit = {};
    p.canvas.dispatchEvent(event("pointerdown", { button: 0, clientX: 5, clientY: 5 }));
    p.run(0.5);

    expect(manual).not.toHaveBeenCalled();
    expect(p.session.walking).toBe(false);
  });

  it("turns the camera with the right button held, and not after it is let go", () => {
    const p = fetch({ cameraRotationSpeed: 2 });
    const drag = (clientX: number): void => {
      p.canvas.dispatchEvent(event("pointermove", { clientX, clientY: 0 }));
    };

    p.canvas.dispatchEvent(event("pointerdown", { button: 2, clientX: 100, clientY: 0 }));
    drag(110);
    p.canvas.dispatchEvent(event("pointerup", { button: 2 }));
    drag(150);

    expect(p.renderer.calls.get("rotateByDrag")).toEqual([[20]]);
  });

  it("zooms with the wheel in third person only", () => {
    const p = fetch();

    p.canvas.dispatchEvent(event("wheel", { deltaY: 40 }));
    p.session.setFirstPerson(true);
    p.canvas.dispatchEvent(event("wheel", { deltaY: 40 }));

    expect(p.renderer.calls.get("zoomBy")).toEqual([[1]]);
  });

  it("opens the full map from the minimap", () => {
    const open = vi.fn();
    const p = fetch({ onOpenMap: open });

    p.minimap.dispatchEvent(event("click"));

    expect(open).toHaveBeenCalledTimes(1);
  });

  it("stops listening once disposed", () => {
    const open = vi.fn();
    const p = fetch({ onOpenMap: open });

    p.session.dispose();
    p.minimap.dispatchEvent(event("click"));

    expect(open).not.toHaveBeenCalled();
    expect(p.renderer.last("dispose")).toEqual([]);
  });
});

describe("first person", () => {
  it("walks the way the view looks, and strafes without turning", () => {
    const p = fetch();
    p.session.setFirstPerson(true);
    p.run(0.1);
    const heading = p.session.playerFacing();
    const start = p.at();

    p.key("KeyQ", true);
    p.run(0.5);
    p.key("KeyQ", false);
    p.run(1);

    const moved: [number, number] = [p.at()[0] - start[0], p.at()[1] - start[1]];
    expect(Math.hypot(...moved)).toBeGreaterThan(0.5);
    expect(Math.abs(moved[0] * Math.cos(heading) + moved[1] * Math.sin(heading))).toBeLessThan(0.2);
    expect(p.session.playerFacing()).toBeCloseTo(heading);
    expect(p.renderer.last("setFirstPerson")?.[0]).toHaveProperty("yaw");

    p.session.setFirstPerson(false);
    expect(p.session.isFirstPerson()).toBe(false);
    expect(p.renderer.last("setFirstPerson")).toEqual([undefined]);
  });

  it("sees what lies ahead in its cone, and nothing behind", () => {
    const p = fetch();
    const [x, z] = p.at();
    p.session.facePoint([x + 1, z]);
    p.run(0.1);

    const cone = p.session.viewCone();

    expect(cone.contains([x + 1.5, z])).toBe(true);
    expect(cone.contains([x - 1.5, z])).toBe(false);
  });
});
