import { describe, expect, it } from "vitest";
import { itemMarks } from "../../src/workweek";
import { demoWorld } from "../helpers/demo-world";
import { Playtest } from "../helpers/playtest";

/** Items taken and kept with no task (SCR-1913): the Full World Test's spare key. */
describe("Kept items", () => {
  it("is marked, taken once, held beside a task's item and kept over the days", () => {
    const g = new Playtest(demoWorld());
    expect(itemMarks(g.run).get("break-counter")).toBe("!");

    expect(g.walkToPickup("break-counter")).toBe(true);
    const told: string[] = [];
    g.run.onPickedUp((_got, kept) => told.push(...kept.map((k) => k.label)));
    g.pickUp("break-counter");
    g.pickUp("break-counter"); // only once
    expect(told).toEqual(["Spare key"]);
    expect(g.run.keptItems().map((i) => i.id)).toEqual(["spare-key"]);
    expect(itemMarks(g.run).has("break-counter")).toBe(false);
    expect(g.run.inventory.map((e) => [e.action, e.item, e.task])).toEqual([
      ["picked-up", "Spare key", undefined],
    ]);

    // Beside it, a task's item is carried too.
    g.run.reputation = 40;
    g.skipTo(1, 9 * 60);
    expect(g.walkToNpc("mira-at-office")).toBe(true);
    g.accept(g.talkTo("mira-at-office")?.offer?.id ?? "");
    expect(g.walkToPickup("break-shelf")).toBe(true);
    g.pickUp("break-shelf");
    expect(g.run.carried()).toHaveLength(1);
    expect(g.run.keptItems()).toHaveLength(1);

    // A day later the task's item is gone and the key is still there.
    const snap = g.run.snapshot();
    g.skipTo(3, 9 * 60);
    expect(g.run.keptItems()).toHaveLength(1);
    g.run.restore(snap);
    expect(g.run.keptItems().map((i) => i.label)).toEqual(["Spare key"]);
  });
});
