import { describe, expect, it } from "vitest";
import { ClockRun, WAIT_MS } from "../../src/game/clock-run";

function clock(start: number) {
  let now = start;
  const seen: number[] = [];
  const run = new ClockRun(
    () => now,
    (m) => {
      now = m;
      seen.push(m);
    },
  );
  return { run, seen, now: () => now };
}

describe("auto play's waiting", () => {
  it("reaches the time in two seconds, passing the minutes between in order", () => {
    const c = clock(540);
    c.run.start(780);
    for (let i = 0; i < 39; i += 1) c.run.advance(WAIT_MS / 40);
    expect(c.run.until).toBe(780);
    c.run.advance(WAIT_MS / 40);
    expect(c.run.until).toBeUndefined();
    expect(c.now()).toBe(780);
    expect(c.seen).toEqual([...c.seen].sort((a, b) => a - b));
    expect(c.seen.length).toBe(40);
  });

  it("stays where it got to when nobody moves it on", () => {
    const c = clock(540);
    c.run.start(1020);
    c.run.advance(WAIT_MS / 2);
    expect(c.now()).toBe(780);
  });

  it("leaves the clock alone for a time already past", () => {
    const c = clock(600);
    c.run.start(600);
    c.run.advance(WAIT_MS);
    expect(c.run.until).toBeUndefined();
    expect(c.seen).toEqual([]);
  });
});
