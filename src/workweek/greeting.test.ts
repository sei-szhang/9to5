import { describe, expect, it } from "vitest";
import {
  GREETING_CONFIG,
  GreetingWatcher,
  greetByName,
  inGreetingRange,
  type GreeterPose,
  type GreetPlayer,
} from "./greeting";

const pose = (over: Partial<GreeterPose> = {}): GreeterPose => ({
  id: "ann",
  floorId: "f1",
  roomId: "room",
  position: [10, 10],
  facing: 0, // toward +x
  moving: false,
  ...over,
});
const player = (x: number, z: number, roomId: string | undefined = "room"): GreetPlayer => ({
  floorId: "f1",
  roomId,
  position: [x, z],
});

describe("inGreetingRange", () => {
  it("greets a still coworker's visitor by proximity, in any direction", () => {
    const near = GREETING_CONFIG.proximityM - 0.1;
    expect(inGreetingRange(pose(), player(10 + near, 10))).toBe(true);
    expect(inGreetingRange(pose(), player(10 - near, 10))).toBe(true); // behind them
    expect(inGreetingRange(pose(), player(10 + GREETING_CONFIG.proximityM + 0.1, 10))).toBe(false);
  });

  it("greets only inside a walker's frontal cone", () => {
    const walking = pose({ moving: true });
    expect(inGreetingRange(walking, player(13, 10))).toBe(true); // ahead, beyond proximity
    expect(inGreetingRange(walking, player(7, 10))).toBe(false); // behind
    expect(inGreetingRange(walking, player(10, 12))).toBe(false); // beside, 90 degrees off
    expect(inGreetingRange(walking, player(10 + GREETING_CONFIG.coneRangeM + 0.2, 10))).toBe(false);
  });

  it("needs the same floor and room", () => {
    expect(inGreetingRange(pose(), player(11, 10, "other"))).toBe(false);
    expect(inGreetingRange(pose(), { ...player(11, 10), floorId: "f2" })).toBe(false);
  });
});

describe("GreetingWatcher", () => {
  it("greets once per day and again the next day", () => {
    const w = new GreetingWatcher(new Set(["ann"]));
    expect(w.update(0, player(30, 30), [pose()])).toEqual([]);
    expect(w.update(0, player(11, 10), [pose()])).toEqual(["ann"]);
    expect(w.update(0, player(11, 10), [pose()])).toEqual([]);
    expect(w.update(0, player(30, 30), [pose()])).toEqual([]);
    expect(w.update(0, player(11, 10), [pose()])).toEqual([]);
    expect(w.update(1, player(11, 10), [pose()])).toEqual(["ann"]);
  });

  it("ignores coworkers who do not greet", () => {
    const w = new GreetingWatcher(new Set(["bob"]));
    expect(w.update(0, player(11, 10), [pose()])).toEqual([]);
  });

  it("does not use up the day's greeting while the player is out of range", () => {
    const w = new GreetingWatcher(new Set(["ann"]));
    const walking = pose({ moving: true });
    expect(w.update(0, player(7, 10), [walking])).toEqual([]);
    expect(w.update(0, player(12, 10), [walking])).toEqual(["ann"]);
  });
});

describe("greetings say the first name (SCR-852)", () => {
  it("adds it to a greeting that lacks it, and to nothing else", () => {
    const pool = (use: "greeting" | "ambient", ...texts: string[]) => ({
      id: use,
      use,
      lines: texts.map((text, i) => ({ id: String(i), text })),
    });
    const bank = greetByName(
      {
        format: "9to5-dialogue-bank",
        linePools: [pool("greeting", "Hello.", "Hi, Juno."), pool("ambient", "Hm.")],
        prompts: [],
      },
      "Juno",
    );
    expect(bank.linePools.map((p) => p.lines.map((l) => l.text))).toEqual([
      ["Juno! Hello.", "Hi, Juno."],
      ["Hm."],
    ]);
  });
});
