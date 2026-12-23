import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { colleagueBadges } from "../../src/game/WorkWeekLayer";
import { itemMarks, loadPackage, roomMarkId, type World } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { testWorld } from "../helpers/test-world";

const DIR = "content/test/test-fetch-tasks/";
const PICKUP = "west-parcel";
const DEVON = "devon-at-office";
const MIRA = "mira-at-office";

function world(): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "test-fetch-tasks.world",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!load.world) throw new Error("no world");
  return load.world;
}

/** Quest marks overhead (SCR-560): "!" something new, "?" a goal of the player's. */
describe("quest marks", () => {
  const s = world();
  const mark = (g: Playtest, id: string) => colleagueBadges(g.run).get(id)?.mark;

  it("follows a fetch task from the offer to the delivery", () => {
    const g = new Playtest(s, { seed: 7 });
    expect(mark(g, DEVON)).toBe("!");
    expect(itemMarks(g.run).has(PICKUP)).toBe(false);

    expect(g.walkToColleague(DEVON)).toBe(true);
    g.accept(g.talkTo(DEVON)?.offer?.id ?? "");
    expect(itemMarks(g.run).get(PICKUP)).toBe("?");
    expect(mark(g, DEVON)).not.toBe("?");

    expect(g.walkToPickup(PICKUP)).toBe(true);
    g.pickUp(PICKUP);
    expect(itemMarks(g.run).has(PICKUP)).toBe(false);
    expect(mark(g, MIRA)).toBe("?");

    expect(g.walkToColleague(MIRA)).toBe(true);
    g.run.turnIn(MIRA);
    expect(mark(g, MIRA)).not.toBe("?");
  });

  it("an abandoned task takes its mark with it", () => {
    const g = new Playtest(s, { seed: 7 });
    g.walkToColleague(DEVON);
    const a = g.accept(g.talkTo(DEVON)?.offer?.id ?? "");
    g.run.abandon(a?.id ?? "");
    expect(itemMarks(g.run).has(PICKUP)).toBe(false);
  });

  it("every goal room of a world has a place for its mark", () => {
    const g = new Playtest(testWorld("test-meetings"), { seed: 7 });
    const ids = new Set(g.scene.goalRooms.map((r) => r.id));
    for (const day of testWorld("test-meetings").files.playerSchedule.days)
      for (const c of day.meetingCandidates)
        for (const r of testWorld("test-meetings").files.setup.roomBindings.filter(
          (b) => b.key === c.roomKey,
        ))
          expect(ids.has(roomMarkId(r.floorId, r.spaceId))).toBe(true);
    expect(ids.size).toBeGreaterThan(0);
  });
});
