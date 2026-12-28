import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { npcBadges } from "../../src/game/WorkWeekLayer";
import { itemMarks, loadPackage, roomMarkId, type World } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { testWorld } from "../helpers/test-world";

const DIR = "content/tutorial/tutorial-fetch-tasks/";
const PICKUP = "west-parcel";
const DEVON = "devon-at-office";
const MIRA = "mira-at-office";

function world(): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "tutorial-fetch-tasks.world",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!load.world) throw new Error("no world");
  return load.world;
}

/** Quest marks overhead (SCR-560): "!" something new, a flag for a goal of the player's. */
describe("quest marks", () => {
  const s = world();
  const mark = (g: Playtest, id: string) => npcBadges(g.run).get(id)?.mark;

  it("follows a fetch task from the offer to the delivery", () => {
    const g = new Playtest(s, { seed: 7 });
    expect(mark(g, DEVON)).toBe("!");
    expect(itemMarks(g.run).has(PICKUP)).toBe(false);

    expect(g.walkToNpc(DEVON)).toBe(true);
    g.accept(g.talkTo(DEVON)?.offer?.id ?? "");
    expect(itemMarks(g.run).get(PICKUP)).toBe("flag");
    expect(mark(g, DEVON)).not.toBe("flag");

    expect(g.walkToPickup(PICKUP)).toBe(true);
    g.pickUp(PICKUP);
    expect(itemMarks(g.run).has(PICKUP)).toBe(false);
    expect(mark(g, MIRA)).toBe("flag");

    expect(g.walkToNpc(MIRA)).toBe(true);
    g.run.turnIn(MIRA);
    expect(mark(g, MIRA)).not.toBe("flag");
  });

  it("an expired task takes its mark with it", () => {
    const g = new Playtest(s, { seed: 7 });
    g.walkToNpc(DEVON);
    g.accept(g.talkTo(DEVON)?.offer?.id ?? "");
    g.skipTo(0, 17 * 60);
    expect(itemMarks(g.run).has(PICKUP)).toBe(false);
  });

  it("every goal room of a world has a place for its mark", () => {
    const g = new Playtest(testWorld("tutorial-meetings"), { seed: 7 });
    const ids = new Set(g.scene.goalRooms.map((r) => r.id));
    for (const day of testWorld("tutorial-meetings").files.playerSchedule.days)
      for (const c of day.meetingCandidates)
        for (const r of testWorld("tutorial-meetings").files.setup.roomBindings.filter(
          (b) => b.key === c.roomKey,
        ))
          expect(ids.has(roomMarkId(r.floorId, r.spaceId))).toBe(true);
    expect(ids.size).toBeGreaterThan(0);
  });
});
