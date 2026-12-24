import { describe, expect, it } from "vitest";
import { WORLD_CONFIG } from "./config";
import { doorKnobs, hingedLeaves, otherName, roomLine, type PlanDoor } from "./geometry";

const door = (over: Partial<PlanDoor>): PlanDoor => ({
  id: "d",
  kind: "single",
  center: [0, 0],
  dir: [1, 0],
  normal: [0, 1],
  width: 1,
  leafLength: 1,
  swingSide: 1,
  hinge: "start",
  hostWallIds: [],
  elevatorId: undefined,
  glazed: false,
  ...over,
});

const knobX = (d: PlanDoor) => doorKnobs(d, WORLD_CONFIG, 0).map((k) => k.position[0]);

describe("door knobs (SCR-1690)", () => {
  it("sit near the free edge, away from the hinge", () => {
    expect(knobX(door({ hinge: "start" }))[0]).toBeCloseTo(0.41);
    expect(knobX(door({ hinge: "end" }))[0]).toBeCloseTo(-0.41);
  });

  it("come one to a leaf, so two meet in the middle of a double door", () => {
    const [a, b] = knobX(door({ kind: "double", width: 2 }));
    expect(a).toBeCloseTo(-0.09);
    expect(b).toBeCloseTo(0.09);
    expect(knobX(door({ kind: "opening" }))).toEqual([]);
  });

  it("turn with the leaf as it opens", () => {
    const [knob] = doorKnobs(door({}), WORLD_CONFIG, 1);
    const [leaf] = hingedLeaves(door({}), WORLD_CONFIG, 1);
    expect(knob?.rotationY).toBe(leaf?.rotationY);
    expect(Math.abs(knob?.position[2] ?? 0)).toBeGreaterThan(0.8);
  });
});

describe("room signs (SCR-1691)", () => {
  it("say a name once", () => {
    expect(otherName("Kitchen", "Kitchen")).toBeUndefined();
    expect(otherName("101", "West office 101")).toBe("West office");
    expect(otherName("10", "Room 101")).toBe("Room 101");
    expect(otherName(undefined, "Lobby")).toBe("Lobby");
    expect(roomLine("101", "West office 101")).toBe("101 · West office");
    expect(roomLine("Kitchen", "Kitchen")).toBe("Kitchen");
  });
});
