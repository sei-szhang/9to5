/** Auto play moving the character of a live play session (`auto-body.ts`). */
import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionBody } from "../../src/game/auto-body";
import { Autopilot } from "../../src/game/autopilot";
import { accessNames, WorkWeekRun, type PlanStep, type World } from "../../src/workweek";
import { FakeRenderer } from "../helpers/fake-renderer";
import { play } from "../helpers/session";
import { fixtureWorld } from "../helpers/test-world";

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

/** A run of the world in a live session, wired as the Play screen wires them. */
function playRun(world: World) {
  const labels = new Map(
    world.plan.floors.flatMap((f) => f.spaces.map((s) => [`${f.id}/${s.id}`, s.label])),
  );
  const names = accessNames(world.plan);
  const run = new WorkWeekRun(world.files, 7, labels, names, world.scenario, world.rooms);
  let minute = 540;
  let over = false;
  const p = play(world, fake, {
    access: run.access,
    perks: run,
    collected: (id) => run.collected(id),
    onEnterRoom: (floorId, roomId) => {
      run.enterRoom(floorId, roomId);
    },
    onSee: (ids) => {
      run.see(ids);
    },
    onHud: (hud) => {
      if (!hud.clock || over) return;
      minute = hud.clock.minute;
      run.advance(hud.clock.day, hud.clock.minute);
    },
    onDayEnd: () => {
      over = true;
    },
  });
  const body = sessionBody(
    p.session,
    p.scene,
    world,
    run,
    () => minute,
    (to) => {
      p.session.advanceClockTo(to);
    },
  );
  const pilot = new Autopilot(run, body);
  /** Ticks as the Play screen does, until `done`. */
  const auto = (done: () => boolean, ticks = 600): void => {
    for (let i = 0; i < ticks && !done(); i += 1) {
      pilot.tick();
      p.run(0.6);
    }
  };
  return { ...p, week: run, body, pilot, auto, over: () => over };
}

describe("auto play in a live session", () => {
  it("walks, turns and acts its way through a passed day", () => {
    const g = playRun(fixtureWorld("objectives", "nia"));

    g.auto(g.over);

    expect(g.over()).toBe(true);
    expect(g.week.dayReport(0)?.passed).toBe(true);
  });

  it("says where each kind of step stands", () => {
    const g = playRun(fixtureWorld("objectives", "nia"));
    g.run(0.2);
    const person = g.scene.spots[0];
    if (!person) throw new Error("Nobody here.");
    const npc: PlanStep = {
      kind: "npc",
      npcId: person.id,
      action: { type: "accept", offerId: "none" },
    };

    expect(g.body.at(npc)).toBe(false);
    expect(g.body.context().distance?.(npc)).toBeGreaterThan(0);
    g.body.walk(npc);
    g.arrive();
    expect(g.body.at(npc)).toBe(true);

    const room = g.session.sim.currentRoom();
    const here: PlanStep = {
      kind: "room",
      room: { floorId: person.floorId, spaceId: room?.id ?? "" },
      action: { type: "meeting", meetingId: "none" },
    };
    expect(g.body.at(here)).toBe(true);
    expect(g.body.face?.(here)).toBe(false);
    // A step with nowhere to go is done where the player is.
    expect(g.body.at({ kind: "day-over" })).toBe(true);
    expect(g.body.context().distance?.({ kind: "day-over" })).toBe(0);
  });
});
