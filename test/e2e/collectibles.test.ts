import { discoveryNotice } from "../../src/game/WorkWeekLayer";
import { describe, expect, it } from "vitest";
import { itemMarks, DISCOVERY_EP } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { testScenario } from "../helpers/test-scenario";

const scenario = testScenario("test-collectibles");

/** Goes home every day from Monday to Friday. */
function finishWeek(g: Playtest): void {
  for (let day = 0; day < 5; day += 1) {
    g.walkToComputer();
    expect(g.leaveWork()).toBe(true);
    if (day < 4) g.nextDay();
  }
}

describe("Test: Collectibles and discovery (SCR-1070 to 1076)", () => {
  it("hides them without any overhead mark, and each leaves the world when picked up", () => {
    const g = new Playtest(scenario);
    expect([...itemMarks(g.run).keys()]).not.toContain("brass-gear");
    expect(g.takeCollectible("brass-gear")).toMatchObject({ first: true, got: 1, total: 2 });
    expect(g.run.collected("brass-gear")).toBe(true);
    expect(g.takeCollectible("brass-gear")).toBeUndefined();
  });

  it("finds all of them, and the full set adds its line on Friday", () => {
    const g = new Playtest(scenario);
    const newOnes: string[] = [];
    g.run.onFound((id) => newOnes.push(id));
    for (const id of ["brass-gear", "windup-key", "lost-mug"])
      expect(g.takeCollectible(id)?.first).toBe(true);
    expect(newOnes).toEqual(["brass-gear", "windup-key", "lost-mug"]);
    finishWeek(g);
    expect(g.run.ending()?.lines).toContain("The broken toy on the front desk works again.");
  });

  it("remembers earlier finds: back in the world, told apart, and counted for the ending", () => {
    const g = new Playtest(scenario);
    g.run.loadRecord(["brass-gear"]);
    const newOnes: string[] = [];
    g.run.onFound((id) => newOnes.push(id));
    expect(g.run.collections()[0]?.slots[0]).toMatchObject({ here: false, found: true });
    expect(g.takeCollectible("brass-gear")?.first).toBe(false);
    expect(g.takeCollectible("windup-key")).toMatchObject({ first: true, got: 2 });
    expect(newOnes).toEqual(["windup-key"]);
    finishWeek(g);
    expect(g.run.ending()?.lines).toContain("The broken toy on the front desk works again.");
  });

  it("names the room in the notice of a new one", () => {
    expect(discoveryNotice({ kind: "room", floorId: "f1", ep: 1, room: "Kitchen" })).toBe(
      "Found Kitchen: +1 EP.",
    );
    expect(discoveryNotice({ kind: "floor", floorId: "f1", ep: 3 })).toBe("Floor explored: +3 EP.");
  });

  it("pays a little for each new room and a bonus for the whole floor, once", () => {
    const g = new Playtest(scenario);
    const floor = "f1-floor";
    // The start room is known from the start and pays nothing.
    g.walkToComputer();
    const start = g.run.exploredOn(floor);
    expect(start?.seen).toBe(1);
    expect(g.run.discoveryEp).toBe(0);
    for (const room of start?.left ?? []) g.walkToRoom(floor, room);
    const done = g.run.exploredOn(floor);
    expect(done?.left).toEqual([]);
    const paid = ((done?.total ?? 1) - 1) * DISCOVERY_EP.room + DISCOVERY_EP.floor;
    expect(g.run.discoveryEp).toBe(paid);
    const snapshot = g.run.snapshot();
    g.walkToRoom(floor, "f1-kitchen");
    g.run.restore(snapshot);
    expect(g.run.discoveryEp).toBe(paid);
  });
});
