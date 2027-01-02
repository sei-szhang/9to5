import { discoveryNotice } from "../../src/game/layer/reward-notices";
import { describe, expect, it } from "vitest";
import { itemMarks, DISCOVERY_EP } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { fixtureWorld } from "../helpers/test-world";
import { paying } from "../helpers/paying";

const world = fixtureWorld("collectibles");

/** Goes home on each of the world's days. */
function finishWeek(g: Playtest): void {
  for (let day = 0; day < g.run.dayCount; day += 1) {
    g.walkToComputer();
    expect(g.leaveWork()).toBe(true);
    if (day < g.run.dayCount - 1) g.nextDay();
  }
}

describe("Tutorial: Collectibles and discovery (SCR-1070 to 1076)", () => {
  it("hides them without any overhead mark, and each leaves the office when picked up", () => {
    const g = new Playtest(world);
    expect([...itemMarks(g.run).keys()]).not.toContain("brass-gear");
    expect(g.takeCollectible("brass-gear")).toMatchObject({ first: true, got: 1, total: 2 });
    expect(g.run.collected("brass-gear")).toBe(true);
    expect(g.takeCollectible("brass-gear")).toBeUndefined();
  });

  it("finds all of them, and the full set adds its line on the last day", () => {
    const g = new Playtest(world);
    const newOnes: string[] = [];
    g.run.onFound((id) => newOnes.push(id));
    for (const id of ["brass-gear", "windup-key", "lost-mug"])
      expect(g.takeCollectible(id)?.first).toBe(true);
    expect(newOnes).toEqual(["brass-gear", "windup-key", "lost-mug"]);
    finishWeek(g);
    expect(g.run.ending()?.lines).toContain("The broken toy on the front desk works again.");
  });

  it("remembers earlier finds: back in the office, told apart, and counted for the ending", () => {
    const g = new Playtest(world);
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
    expect(discoveryNotice({ kind: "room", floorId: "f1", ep: 1, name: "Kitchen" })).toBe(
      "Discovered Kitchen: +1 EP.",
    );
    expect(discoveryNotice({ kind: "floor", floorId: "f2", ep: 5, name: "Floor 2" })).toBe(
      "Discovered Floor 2: +5 EP.",
    );
    expect(discoveryNotice({ kind: "all", floorId: "f1", ep: 5, name: "Floor 1" })).toBe(
      "All of Floor 1 discovered: +5 EP.",
    );
  });

  it("pays a little for each new room and a bonus for the whole floor, once", () => {
    const g = new Playtest(paying(world));
    const floor = "f1-floor";
    // The start room is known from the start and pays nothing.
    g.walkToComputer();
    const start = g.run.exploredOn(floor);
    expect(start?.seen).toBe(1);
    expect(g.run.discoveryEp).toBe(0);
    for (const room of start?.left ?? []) g.walkToRoom(floor, room);
    const done = g.run.exploredOn(floor);
    expect(done?.left).toEqual([]);
    const paid = ((done?.total ?? 1) - 1) * DISCOVERY_EP.room + DISCOVERY_EP.all;
    expect(g.run.discoveryEp).toBe(paid);
    const snapshot = g.run.snapshot();
    g.walkToRoom(floor, "f1-kitchen");
    g.run.restore(snapshot);
    expect(g.run.discoveryEp).toBe(paid);
  });
});
