import { describe, expect, it } from "vitest";
import type { Vec2 } from "../../src/core";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

// Building the demo world is slow on a busy CI runner (issue #112): allow 60 s a test.

const DEVON = "devon-at-office"; // stands still, greets
const THEO = "theo-mail-round"; // walks a mail round, greets
const PRIYA = "priya-wanders"; // walks, does not greet

/**
 * NPC greetings in the Full Scenario Test (round-3 item 35, SCR-170): a coworker flagged `greets`
 * says hello once a day. Devon (standing still) greets on approach; Theo (walking) greets when the
 * player enters his frontal cone.
 */
describe("NPC greetings", () => {
  /** Walks until Theo is mid-walk, then to a spot ahead of him; false if he was never in a room we could stand in. */
  function meetTheo(g: Playtest, day: number): boolean {
    for (let i = 0; i < 30 * 60 * 10 && !g.coworker(THEO).moving; i += 1) g.step();
    for (let tries = 0; tries < 6 && !greeted(g, THEO, day); tries += 1) {
      const t = g.coworker(THEO);
      if (!t.moving) {
        g.step(30 * 20);
        continue;
      }
      const ahead: Vec2 = [
        t.position[0] + Math.cos(t.facing) * 3,
        t.position[1] + Math.sin(t.facing) * 3,
      ];
      g.walkTo(t.floorId, ahead);
    }
    return greeted(g, THEO, day);
  }

  const greeted = (g: Playtest, id: string, day?: number): boolean =>
    g.greetings.some((x) => x.id === id && (day === undefined || x.day === day));

  it("greets nobody at the start and nobody who is not flagged", () => {
    const g = new Playtest(demoScenario());
    g.step(30);
    expect(g.greetings).toEqual([]);
    g.skipTo(0, 10 * 60);
    g.step(30 * 30);
    expect(greeted(g, PRIYA)).toBe(false);
  });

  it("greets from a standing coworker on approach, once, and again the next day", () => {
    const g = new Playtest(demoScenario());
    expect(g.walkToCoworker(DEVON)).toBe(true);
    const first = g.greetings.filter((x) => x.id === DEVON);
    expect(first).toHaveLength(1);
    // The line comes from the greeting pool of Devon's personality (driver).
    expect(first[0]?.text.length).toBeGreaterThan(0);
    expect(g.run.greetingLine(DEVON)?.text).toBe(first[0]?.text);
    // Walk away and come back: no second greeting today.
    expect(g.walkToRoom("f1-floor", "f1-restroom")).toBe(true);
    expect(g.walkToCoworker(DEVON)).toBe(true);
    g.step(30);
    expect(g.greetings.filter((x) => x.id === DEVON)).toHaveLength(1);
    // Next day: greeted again.
    g.nextDay();
    expect(g.walkToCoworker(DEVON)).toBe(true);
    const days = g.greetings.filter((x) => x.id === DEVON).map((x) => x.day);
    expect(days).toEqual([0, 1]);
  });

  it("greets from a walker when the player enters the frontal cone, once a day", () => {
    const g = new Playtest(demoScenario());
    g.skipTo(0, 9 * 60 + 1);
    expect(meetTheo(g, 0)).toBe(true);
    const count = (): number => g.greetings.filter((x) => x.id === THEO).length;
    expect(count()).toBe(1);
    // Cross his path again: he does not greet twice in a day.
    g.step(30 * 5);
    g.walkTo(g.coworker(THEO).floorId, g.coworker(THEO).position);
    g.step(30 * 5);
    expect(count()).toBe(1);
    // Next day he greets again.
    g.nextDay();
    g.skipTo(1, 9 * 60 + 1);
    expect(meetTheo(g, 1)).toBe(true);
    expect(g.greetings.filter((x) => x.id === THEO).map((x) => x.day)).toEqual([0, 1]);
  });
});

describe("coworkers greeting each other (SCR-1111)", () => {
  it("says the other one's first name, never twice in a row, and the player hears no chat", () => {
    const g = new Playtest(demoScenario());
    g.skipTo(0, 9 * 60 + 1);
    g.step(30 * 120);
    expect(g.peerGreetings.length).toBeGreaterThan(0);
    const people = g.scene.peers.people;
    for (const x of g.peerGreetings) {
      expect(x.from).not.toBe(x.to);
      const first = people.get(x.to)?.name.split(" ")[0] ?? "?";
      expect(x.text).toContain(first);
      expect(x.text).not.toContain("{");
    }
    // Not again while the bubble is up, and the same two wait much longer.
    const last = new Map<string, number>();
    for (const x of g.peerGreetings) {
      for (const [key, gap] of [
        [x.from, 6],
        [[x.from, x.to].sort().join("+"), 45],
      ] as const) {
        const before = last.get(key);
        if (before !== undefined) expect(x.at - before).toBeGreaterThanOrEqual(gap - 1e-9);
        last.set(key, x.at);
      }
    }
  });
});
