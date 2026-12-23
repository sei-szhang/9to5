import { describe, expect, it } from "vitest";
import { connectorStates, doorFrames, landingKey } from "../../src/game/access-map";
import { Discovery } from "../../src/game/discovery";
import { concealed } from "../../src/render/furnishings";
import { dotsAlong } from "../../src/render/path-dots";
import { AccessState, Walkers } from "../../src/workweek";
import { buildFloorModel, FloorModelCache, roomAt } from "../../src/world";
import { testScenario } from "../helpers/test-scenario";

describe("wandering coworkers (SCR-976)", () => {
  it("strolls about their own room and never leaves it", () => {
    const { world } = testScenario("test-npc-walking");
    const walkers = new Walkers(world.coworkers, 5);
    const models = new FloorModelCache(world.spec);
    const pose = walkers.pose("devon-at-office")!;
    const model = models.get(pose.floorId);
    const home = pose.position;
    let furthest = 0;
    for (let i = 0; i < 1200; i += 1) {
      walkers.update(0.1, 0, 540, models);
      expect(roomAt(model, pose.position)?.id).toBe("f1-office-west");
      furthest = Math.max(
        furthest,
        Math.hypot(pose.position[0] - home[0], pose.position[1] - home[1]),
      );
    }
    expect(pose.walker).toBe(true);
    expect(furthest).toBeGreaterThan(0.5);
  });
});

describe("doors the player knows about (SCR-971, SCR-974, SCR-975)", () => {
  const scenario = testScenario("test-locked-doors");
  const model = buildFloorModel(scenario.world.spec, "f1-floor");
  const access = () => new AccessState(scenario.files.access, scenario.files.taskBank, new Map());

  it("frames a locked door red only once it was come across", () => {
    const discovery = new Discovery();
    expect(doorFrames(discovery, access(), model).size).toBe(0);
    discovery.encounter(["f1-door-storage", "f1-door-conference"]);
    expect([...doorFrames(discovery, access(), model)]).toEqual([["f1-door-storage", "locked"]]);
  });

  it("shows a wedge of the room behind a window door, not the whole room", () => {
    const door = model.geometry.doors.find((d) => d.door.id === "f1-door-storage")!.door;
    const slab = model.geometry.slabs.find((x) => x.roomId === "f1-storage")!;
    expect(slab.enclosed).toBe(true);
    expect(slab.views).toHaveLength(1);
    const [wedge] = slab.views;
    const reach = wedge!.map((p) => Math.hypot(p[0] - door.center[0], p[1] - door.center[1]));
    expect(Math.max(...reach)).toBeLessThan(4.5);
    const hidden = new Set(["f1-storage"]);
    const views = new Map([["f1-storage", slab.views]]);
    const middle: [number, number] = [
      wedge!.reduce((n, p) => n + p[0], 0) / 4,
      wedge!.reduce((n, p) => n + p[1], 0) / 4,
    ];
    expect(concealed(hidden, views, "f1-storage", middle)).toBe(false);
    expect(concealed(hidden, views, "f1-storage", [middle[0] + 20, middle[1]])).toBe(true);
    const glazed = new Set(
      model.geometry.doors.filter((d) => d.door.glazed).flatMap((d) => d.roomIds),
    );
    for (const x of model.geometry.slabs) if (!glazed.has(x.roomId)) expect(x.views).toEqual([]);
  });

  it("paints the doors the finishes name", () => {
    expect(scenario.finishes.doors.get("f1-door-copy")).toBe("#2F6F8F");
  });
});

describe("stairs icons (SCR-972)", () => {
  it("colors a ring only after the player reached the landing", () => {
    const { world } = testScenario("test-locked-floors");
    const model = buildFloorModel(world.spec, "f1-floor");
    const discovery = new Discovery();
    expect(connectorStates(discovery, undefined, world.spec, model).size).toBe(0);
    const [zone] = model.connectors;
    discovery.encounter([landingKey("f1-floor", zone!.connectorId)]);
    expect(connectorStates(discovery, undefined, world.spec, model).get(zone!.connectorId)).toBe(
      "open",
    );
  });
});

describe("the dotted walking path (SCR-973)", () => {
  it("keeps its dots in place as the walker goes, and drops those behind", () => {
    const far = dotsAlong([
      [0, 0],
      [3, 0],
      [3, 2],
    ]);
    const near = dotsAlong([
      [2, 0],
      [3, 0],
      [3, 2],
    ]);
    expect(near.length).toBeLessThan(far.length);
    expect(far.slice(0, near.length)).toEqual(near);
    expect(dotsAlong([])).toEqual([]);
  });
});
