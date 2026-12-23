import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, type Scenario } from "../../src/workweek";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

const DIR = "content/test/test-fetch-tasks/";
const PICKUP = "west-parcel";

function scenario(): Scenario {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "test-fetch-tasks.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  expect(load.problems).toEqual([]);
  if (!load.scenario) throw new Error("no scenario");
  return load.scenario;
}

/** Accepts Devon's Monday fetch offer: the parcel sits on a shelf in the start room. */
function acceptParcel(g: Playtest): string {
  expect(g.walkToCoworker("devon-at-office")).toBe(true);
  const offer = g.talkTo("devon-at-office")?.offer;
  expect(offer?.task.id).toBe("fetch-parcel");
  const attempt = g.accept(offer?.id ?? "");
  expect(attempt?.status).toBe("active");
  return attempt?.id ?? "";
}

/** Fetch tasks (SCR-190, issue #94): accept, pick up, carry, turn in; drop on abandon or expiry. */
describe("Fetch tasks", () => {
  const s = scenario();

  it("the pickup is a few steps from the start desk", () => {
    const g = new Playtest(s);
    const spot = g.scene.pickups.find((p) => p.id === PICKUP);
    expect(spot?.roomId).toBe("f1-office-west");
    expect(g.distanceTo(spot?.position ?? [0, 0])).toBeLessThan(8);
  });

  it("nothing happens at the pickup before the task is accepted", () => {
    const g = new Playtest(s);
    expect(g.walkToPickup(PICKUP)).toBe(true);
    expect(g.pickUp(PICKUP)).toEqual([]);
    expect(g.run.carried()).toEqual([]);
  });

  it("accept, pick up, carry and turn in to the recipient: reward paid, item gone", () => {
    const g = new Playtest(s);
    const id = acceptParcel(g);
    expect(g.pickUp(PICKUP)).toBeUndefined(); // out of reach from Devon
    expect(g.walkToPickup(PICKUP)).toBe(true);
    const told: string[] = [];
    g.run.onPickedUp((items) => told.push(...items.map((a) => a.id)));
    const got = g.pickUp(PICKUP);
    expect(got?.map((a) => a.id)).toEqual([id]);
    expect(told).toEqual([id]);
    expect(g.run.carried().map((a) => g.run.itemLabel(a))).toEqual(["Parcel"]);
    // A second use does not hand out a second item.
    expect(g.pickUp(PICKUP)).toEqual([]);
    expect(told).toEqual([id]); // nor another sound and notice
    // Handing it to the wrong person does nothing.
    expect(g.walkToCoworker("devon-at-office")).toBe(true);
    expect(g.talkTo("devon-at-office")?.turnInTasks).toEqual([]);
    expect(g.run.turnIn("devon-at-office")).toEqual([]);
    // Mira is the recipient.
    const ep = g.run.ep - g.run.discoveryEp;
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    expect(g.talkTo("mira-at-office")?.turnInTasks.map((a) => a.id)).toEqual([id]);
    expect(g.run.turnIn("mira-at-office").map((a) => a.id)).toEqual([id]);
    expect(g.tasks("completed").map((a) => a.id)).toEqual([id]);
    expect(g.run.ep - g.run.discoveryEp).toBe(ep + 3);
    expect(g.run.carried()).toEqual([]);
    expect(g.notifications.at(-1)?.text).toContain("Task complete");
  });

  it("the inventory log says what was picked up and delivered, when and where (SCR-340)", () => {
    const g = new Playtest(s);
    acceptParcel(g);
    g.walkToPickup(PICKUP);
    g.pickUp(PICKUP);
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    g.run.turnIn("mira-at-office");
    expect(g.run.inventory.map((e) => [e.action, e.item, e.floorId, e.spaceId, e.to])).toEqual([
      ["picked-up", "Parcel", "f1-floor", "f1-office-west", undefined],
      [
        "delivered",
        "Parcel",
        expect.any(String),
        expect.any(String),
        expect.stringMatching(/Mira/),
      ],
    ]);
    expect(g.run.inventory[1]?.minute).toBeGreaterThanOrEqual(
      g.run.inventory[0]?.minute ?? Infinity,
    );
  });

  it("abandoning while carrying drops the item and a new pickup is needed", () => {
    const g = new Playtest(s);
    const id = acceptParcel(g);
    g.walkToPickup(PICKUP);
    g.pickUp(PICKUP);
    expect(g.run.carried()).toHaveLength(1);
    g.run.abandon(id);
    expect(g.run.carried()).toEqual([]);
    expect(g.tasks("abandoned").map((a) => a.id)).toEqual([id]);
    expect(g.run.inventory.map((e) => e.action)).toEqual(["picked-up", "dropped"]);
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    expect(g.run.turnIn("mira-at-office")).toEqual([]);
    expect(g.run.ep - g.run.discoveryEp).toBe(0);
  });

  it("an expired task drops the item", () => {
    const g = new Playtest(s);
    const id = acceptParcel(g);
    g.walkToPickup(PICKUP);
    g.pickUp(PICKUP);
    g.skipTo(0, 17 * 60);
    expect(g.tasks("expired").map((a) => a.id)).toEqual([id]);
    expect(g.run.inventory.map((e) => e.action)).toEqual(["picked-up", "dropped"]);
    expect(g.run.carried()).toEqual([]);
  });

  it("the carried item is part of a saved checkpoint", () => {
    const g = new Playtest(s);
    const id = acceptParcel(g);
    g.walkToPickup(PICKUP);
    g.pickUp(PICKUP);
    const snap = g.run.snapshot();
    g.run.abandon(id);
    expect(g.run.carried()).toEqual([]);
    g.run.restore(snap);
    expect(g.run.carried().map((a) => a.id)).toEqual([id]);
    expect(g.run.inventory.map((e) => e.action)).toEqual(["picked-up"]);
  });
});

describe("Full Scenario Test fetch sample", () => {
  it("Mira's Tuesday notebook comes from the kitchen shelf and goes back to Mira", () => {
    const g = new Playtest(demoScenario());
    g.run.reputation = 40; // the offer opens at Reputation 45 or less
    g.skipTo(1, 9 * 60);
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    const offer = g.talkTo("mira-at-office")?.offer;
    expect(offer?.task.id).toBe("deliver-notebook");
    const id = g.accept(offer?.id ?? "")?.id ?? "";
    expect(g.walkToPickup("break-shelf")).toBe(true);
    expect(g.pickUp("break-shelf")?.map((a) => a.id)).toEqual([id]);
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    expect(g.run.turnIn("mira-at-office").map((a) => a.id)).toEqual([id]);
    expect(g.tasks("completed").map((a) => a.id)).toEqual([id]);
  });
});
