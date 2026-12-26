import { describe, expect, it } from "vitest";
import { stepDoors } from "./door-steps";

describe("door animation", () => {
  it("moves a door once a frame and reports it, so all its parts follow", () => {
    const doors = new Map([["a", { now: 0, target: 1 }]]);
    expect(stepDoors(doors, 0.5).get("a")).toBe(0.5);
    expect(stepDoors(doors, 0.5).get("a")).toBe(1);
    expect(stepDoors(doors, 0.5).size).toBe(0);
  });

  it("reports the final position when one step covers the whole swing", () => {
    const doors = new Map([["a", { now: 1, target: 0 }]]);
    expect(stepDoors(doors, 1).get("a")).toBe(0);
  });
});
