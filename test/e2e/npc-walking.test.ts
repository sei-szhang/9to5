import { describe, expect, it, vi } from "vitest";
import { WALK_CONFIG } from "../../src/workweek";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

// Building the demo world is slow on a busy CI runner (issue #112): allow 60 s a test.
vi.setConfig({ testTimeout: 60_000 });

/**
 * Walking coworkers in the Full Scenario Test (round-3 item 25, SCR-110): Devon stays put, Priya
 * walks to random rooms at random times, Theo does a mail round, Lena walks a route at fixed times.
 */
describe("NPC walking", () => {
  const dist = (a: readonly number[], b: readonly number[]): number =>
    Math.hypot((a[0] ?? 0) - (b[0] ?? 0), (a[1] ?? 0) - (b[1] ?? 0));

  /** Steps until the coworker stops walking (or `seconds` pass); true when they stopped. */
  function untilStill(g: Playtest, id: string, seconds = 60): boolean {
    for (let i = 0; i < seconds * 30; i += 1) {
      g.step();
      if (!g.coworker(id).moving && !g.coworker(id).paused) return true;
    }
    return false;
  }

  it("keeps a coworker without a walk at their spot all day", () => {
    const g = new Playtest(demoScenario());
    const before = g.coworker("devon-at-office");
    g.wait(90);
    const after = g.coworker("devon-at-office");
    expect(after.walker).toBe(false);
    expect(after.position).toEqual(before.position);
    expect(after.roomId).toBe("f1-team-room");
  });

  it("walks a scheduled walker to the next room of the route at its time", () => {
    const g = new Playtest(demoScenario());
    expect(g.coworker("lena-meetings").roomId).toBe("f1-corridor");
    g.wait(4); // 09:04, before the 09:05 departure
    expect(g.coworker("lena-meetings").moving).toBe(false);
    g.wait(2);
    expect(g.coworker("lena-meetings").moving).toBe(true);
    expect(untilStill(g, "lena-meetings")).toBe(true);
    expect(g.coworker("lena-meetings").roomId).toBe("f1-kitchen");
  });

  it("walks more slowly than the player", () => {
    expect(WALK_CONFIG.speed).toBeLessThan(new Playtest(demoScenario()).sim.config.walkSpeed);
  });

  it("sends a random walker to more than one room over a morning", () => {
    const g = new Playtest(demoScenario());
    const rooms = new Set<string>();
    for (let m = 0; m < 120; m += 5) {
      g.wait(5);
      rooms.add(g.coworker("priya-wanders").roomId);
    }
    expect(rooms.size).toBeGreaterThan(1);
    const allowed = ["f1-mail", "f1-copy", "f1-storage", "f1-kitchen", "f1-lobby", "f1-corridor"];
    for (const r of rooms) expect(allowed).toContain(r);
  });

  it("follows a route in order", () => {
    const g = new Playtest(demoScenario());
    const plan = g.scene.walkers.plan("theo-mail-round", 0);
    expect(plan.slice(0, 5).map((d) => d.roomId)).toEqual([
      "f1-mail",
      "f1-copy",
      "f1-lobby",
      "f1-storage",
      "f1-mail",
    ]);
    const first = plan[0]?.minute ?? 0;
    g.skipTo(0, first);
    g.step(2);
    expect(untilStill(g, "theo-mail-round")).toBe(true);
    expect(g.coworker("theo-mail-round").roomId).toBe("f1-mail");
  });

  it("puts a walker where they should be after the clock jumps", () => {
    const g = new Playtest(demoScenario());
    g.skipTo(0, 11 * 60); // Lena's 10:30 departure went to the conference room
    g.step(2);
    expect(g.coworker("lena-meetings").roomId).toBe("f1-conference");
    expect(g.coworker("lena-meetings").moving).toBe(false);
  });

  it("starts every day back at their spot", () => {
    const g = new Playtest(demoScenario());
    const home = g.coworker("lena-meetings").position;
    g.skipTo(0, 12 * 60 + 40);
    g.step(2);
    expect(dist(g.coworker("lena-meetings").position, home)).toBeGreaterThan(1);
    g.nextDay();
    g.step(2);
    expect(g.coworker("lena-meetings").position).toEqual(home);
  });

  it("stops a walker who is talked to for a few seconds, then lets them walk on", () => {
    const g = new Playtest(demoScenario());
    g.skipTo(0, 10 * 60 + 20);
    g.step(2);
    expect(g.coworker("lena-meetings").roomId).toBe("f1-kitchen");
    expect(g.walkToCoworker("lena-meetings")).toBe(true);
    // Wait for the 10:30 departure to the conference room.
    for (let i = 0; i < 30 * 30 * 15 && !g.coworker("lena-meetings").moving; i += 1) g.step();
    expect(g.coworker("lena-meetings").moving).toBe(true);
    expect(g.canTalkTo("lena-meetings")).toBe(true);
    expect(g.talkTo("lena-meetings")).toBeDefined();
    const held = g.coworker("lena-meetings");
    expect(held.paused).toBe(true);
    // She turned toward the player.
    const toPlayer = Math.atan2(
      g.position()[1] - held.position[1],
      g.position()[0] - held.position[0],
    );
    expect(
      Math.abs(Math.atan2(Math.sin(held.facing - toPlayer), Math.cos(held.facing - toPlayer))),
    ).toBeLessThan(0.01);
    g.step(30 * (WALK_CONFIG.pauseSeconds - 1));
    expect(g.coworker("lena-meetings").position).toEqual(held.position);
    // Step away so she does not wait for the player, then she carries on to the conference room.
    expect(g.walkToRoom("f1-floor", "f1-restroom")).toBe(true);
    expect(untilStill(g, "lena-meetings")).toBe(true);
    expect(g.coworker("lena-meetings").roomId).toBe("f1-conference");
  });
});
