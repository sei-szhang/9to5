/** The workday clock, night, coworkers and doors in a live play session. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { RunStats } from "../../src/game/run-stats";
import { accessNames, WorkWeekRun, type World } from "../../src/workweek";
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

function start(id: string, options: Parameters<typeof play>[2] = {}): Played {
  return play(testWorld(id), fake, options);
}

/** The run of a world, for its locks. */
function runOf(world: World): WorkWeekRun {
  const labels = new Map(
    world.plan.floors.flatMap((f) => f.spaces.map((s) => [`${f.id}/${s.id}`, s.label])),
  );
  const names = accessNames(world.plan);
  return new WorkWeekRun(world.files, 7, labels, names, world.scenario, world.rooms);
}

describe("the workday", () => {
  /** A session whose HUD reports are kept. */
  function reporting(options: Parameters<typeof play>[2] = {}) {
    const huds: Parameters<NonNullable<Parameters<typeof play>[2]>["onHud"] & object>[0][] = [];
    const p = start("tutorial-npc-walking", { onHud: (h) => huds.push(h), ...options });
    const hud = () => {
      const last = huds.at(-1);
      if (!last) throw new Error("No HUD yet.");
      return last;
    };
    return { p, hud, huds };
  }

  it("shows the floor, the room and a clock that starts at 9:00", () => {
    const { p, hud } = reporting();

    p.run(0.2);

    expect(hud().floorName).toBe(p.session.sim.model.name);
    expect(hud().roomLabel).toBeDefined();
    expect(hud().clock).toMatchObject({ day: 0, minute: 540 });
    expect(hud().debug).toBeUndefined();
  });

  it("has no clock and never ends without a day length", () => {
    const { p, hud } = reporting({ dayLengthMinutes: undefined });

    p.run(1);

    expect(hud().clock).toBeUndefined();
  });

  it("holds at 17:00, tells the day once, and starts the next one at the start point", () => {
    const ended = vi.fn();
    const { p, hud } = reporting({ onDayEnd: ended });
    const home = p.at();
    p.key("KeyA", true);
    p.run(0.5);

    p.session.advanceClockTo(1019);
    p.until(() => ended.mock.calls.length > 0);
    const held = p.session.sim.gameSeconds;
    p.run(2);
    expect(ended).toHaveBeenCalledTimes(1);
    expect(ended).toHaveBeenCalledWith(0);
    expect(p.session.sim.gameSeconds).toBe(held);

    p.session.nextDay();
    p.run(4);

    expect(hud().clock?.day).toBe(1);
    expect(hud().clock?.minute).toBeLessThan(560);
    expect(hud().fade).toBe(0);
    expect(p.session.currentDay).toBe(1);
    // The key held over the night no longer steers.
    expect(p.at()).toEqual(home);
  });

  it("fades to the next day by itself when nobody waits for the day's end", () => {
    const { p, hud, huds } = reporting();

    p.session.advanceClockTo(1019);
    p.until(() => (hud().clock?.day ?? 0) === 1 && hud().fade === 0);

    expect(huds.some((h) => h.fade === 1)).toBe(true);
  });

  it("ends a day at once, only once, and only when someone is told", () => {
    const ended = vi.fn();
    const { p } = reporting({ onDayEnd: ended, stats: new RunStats() });

    p.session.endDayNow(4);
    p.session.endDayNow();
    expect(ended.mock.calls).toEqual([[4]]);

    const alone = reporting().p;
    alone.session.endDayNow(3);
    expect(alone.session.currentDay).toBe(0);
  });

  it("restarts a saved day from dark at 9:00", () => {
    const { p, hud } = reporting();
    const home = p.at();
    p.key("KeyA", true);
    p.run(0.5);
    p.key("KeyA", false);

    p.session.restartAt(2);
    expect(hud()).toMatchObject({ fade: 1, clock: { day: 2, minute: 540 } });
    p.run(3);

    expect(hud().fade).toBe(0);
    expect(p.at()).toEqual(home);
  });

  it("jumps the clock forward, never back, with the coworkers walking through", () => {
    const { p, hud } = reporting();
    const poses = () => [...p.scene.walkers.poses().values()].map((w) => [...w.position]);
    p.run(0.2);
    const before = poses();

    p.session.advanceClockTo(780);
    expect(hud().clock?.minute).toBe(780);
    expect(poses()).not.toEqual(before);

    p.session.advanceClockTo(600);
    expect(hud().clock?.minute).toBe(780);
  });

  it("counts the way walked and the rooms entered, not the jumps", () => {
    const stats = new RunStats();
    const { p } = reporting({ stats });
    p.run(0.2);
    const walked = () => stats.snapshot().days[0]?.distanceM ?? 0;

    p.session.teleportTo({ ...p.scene.spawn, position: [p.at()[0] - 2, p.at()[1]] });
    p.run(0.2);
    const afterJump = walked();
    p.key("KeyA", true);
    p.run(0.5);

    expect(afterJump).toBe(0);
    expect(walked()).toBeGreaterThan(0.5);
  });

  it("adds the performance figures to the HUD when asked to", () => {
    const { p, hud } = reporting({ perfStats: true });
    p.canvas.dispatchEvent(event("pointermove", { clientX: 1, clientY: 1 }));

    p.run(2);

    expect(hud().debug).toMatchObject({ drawCalls: 1, triangles: 2, frameMs: 3, cellFlags: "–" });
    expect(hud().debug?.fps).toBeGreaterThan(20);
    p.renderer.hit = { floorPoint: p.at() };
    p.canvas.dispatchEvent(event("pointermove", { clientX: 1, clientY: 1 }));
    p.run(0.2);
    expect(hud().debug?.cellFlags).not.toBe("–");
  });
});

describe("coworkers", () => {
  it("are seen in the player's room, and greet when met", () => {
    const seen = new Set<string>();
    const greeted: string[] = [];
    const p = start("tutorial-npc-greetings", {
      onSee: (ids) => {
        for (const id of ids) seen.add(id);
      },
      onGreet: (id) => greeted.push(id),
    });
    const greeter = p.scene.spots.find((s) => p.scene.greeters.has(s.id));
    if (!greeter) throw new Error("Nobody greets here.");

    p.session.walkToNpc(greeter.id);
    p.arrive();

    expect(seen.has(greeter.id)).toBe(true);
    expect(greeted.filter((id) => id === greeter.id)).toHaveLength(1);
  });

  it("stop for an emote meant for the player", () => {
    const p = start("tutorial-npc-walking");

    p.session.emote("priya-wanders", "wave");
    p.session.emote("player", "wave");

    expect(p.scene.walkers.isPaused("priya-wanders")).toBe(true);
    expect(p.renderer.calls.get("emote")).toEqual([
      ["priya-wanders", "wave"],
      ["player", "wave"],
    ]);
  });
});

describe("floors and locks", () => {
  it("takes the stairs to a person on another floor", () => {
    const sounds: unknown[] = [];
    const p = start("tutorial-locked-floors", { onSound: (s) => sounds.push(s) });
    const mira = p.scene.spots.find((s) => s.id === "mira-upstairs");
    if (!mira) throw new Error("No Mira.");

    p.session.walkToNpc(mira.id);
    p.arrive();

    expect(p.session.sim.model.floorId).toBe(mira.floorId);
    expect(Math.hypot(p.at()[0] - mira.position[0], p.at()[1] - mira.position[1])).toBeLessThan(2);
    expect(p.renderer.last("loadFloor")?.[0]).toMatchObject({ floorId: mira.floorId });
    expect(sounds).toContainEqual({ t: "floor", floorId: mira.floorId });
    expect(p.session.floorDiscovered(mira.floorId)).toBe(true);
  });

  it("refuses a floor from afar only once its lock is known", () => {
    const world = testWorld("tutorial-locked-floors");
    const run = runOf(world);
    const p = play(world, fake, { access: run.access });
    const [, second] = world.office.spec.floors;
    if (!second) throw new Error("One floor only.");

    expect(p.session.floorAccess(second.id)).toBeUndefined();
    p.session.discovery.encounter([second.id]);

    expect(p.session.goTo(second.id, [1, 1])).toBe(false);
    expect(p.notices).toEqual([p.session.floorAccess(second.id)?.text]);
    expect(p.session.walking).toBe(false);
  });

  it("shows the known locks on the doors and the map", () => {
    const world = testWorld("tutorial-fetch-tasks");
    const run = runOf(world);
    const p = play(world, fake, { access: run.access });
    p.run(0.2);
    p.session.discovery.encounter(["f1-door-office-west"]);
    p.run(0.2);

    const frames = p.renderer.last("setDoorFrames")?.[0];
    expect(frames).toEqual(new Map([["f1-door-office-west", "locked"]]));
    const markers = p.session.discoveredMarkers("f1-floor");
    expect(markers.map((m) => m.kind)).toContain("locked");
  });

  it("opens a door walked through, with its sound, and shows the room behind it", () => {
    const sounds: unknown[] = [];
    const entered: string[] = [];
    const p = start("tutorial-npc-walking", {
      onSound: (s) => sounds.push(s),
      onEnterRoom: (_, room) => entered.push(room),
    });
    p.run(0.2);
    const theo = p.scene.spots.find((s) => s.id === "theo-mail-round");
    if (!theo) throw new Error("No Theo.");
    const home = p.session.sim.currentRoom()?.id;

    p.session.walkToNpc(theo.id);
    p.arrive();

    expect(entered.at(-1)).not.toBe(home);
    expect(sounds).toContainEqual({ t: "cue", cue: "door" });
    const opened = p.renderer.calls.get("setOpenDoors") ?? [];
    expect(opened.some(([open]) => (open as Set<string>).size > 0)).toBe(true);
    const hidden = p.renderer.last("setHiddenRooms")?.[0] as Set<string>;
    expect(hidden.has(entered.at(-1) ?? "")).toBe(false);
  });
});
