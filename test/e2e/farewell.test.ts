/** The goodbye chat before a finished week's results (SCR-2220). */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { farewellOf } from "../../src/game/day-end";
import { loadPackage, type World } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { fixtureWorld } from "../helpers/test-world";

/** Talks to Devon with `choice`, then goes home until the last day has ended. */
function playWeek(choice: "bold" | undefined): Playtest {
  const g = new Playtest(fixtureWorld("endings"));
  if (choice) {
    g.walkToNpc("devon-by-desk");
    g.run.answerPrompt("devon-by-desk", choice);
  }
  for (let day = 0; day < g.run.dayCount; day += 1) {
    g.walkToComputer();
    expect(g.leaveWork()).toBe(true);
    if (day < g.run.dayCount - 1) g.nextDay();
  }
  return g;
}

function story(name: string, scenarioId?: string): World {
  const dir = `content/story/${name}/`;
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown,
    `${name}.world`,
    {
      asset: (p) => (existsSync(dir + p) ? new Uint8Array(readFileSync(dir + p)) : undefined),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      ...(scenarioId ? { scenarioId } : {}),
    },
  );
  if (!load.world || load.problems.length > 0) throw new Error(JSON.stringify(load.problems));
  return load.world;
}

describe("the goodbye chat", () => {
  it("is said by the person of the ending reached, with the player's name", () => {
    const g = playWeek("bold");
    const said = farewellOf(g.run.dayCount - 1, g.run);
    expect(said?.npcId).toBe("devon-by-desk");
    expect(said?.lines[0]).toBe("So it went out today.");
    expect(said?.lines[1]).not.toContain("{first}");
  });

  it("differs with the ending", () => {
    const g = playWeek(undefined);
    expect(farewellOf(g.run.dayCount - 1, g.run)?.lines).toHaveLength(1);
  });

  it("comes on the last day only", () => {
    const g = playWeek("bold");
    expect(farewellOf(g.run.dayCount - 2, g.run)).toBeUndefined();
  });

  const worlds = readdirSync("content/story", { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);

  it.each(worlds)("has one for every ending of %s, from someone in the building", (name) => {
    const all = story(name).files;
    const placed = new Set(all.setup.npcPlacements.map((c) => c.personId));
    const headlines = JSON.parse(
      readFileSync(`content/story/${name}/cfg/endings.json`, "utf8"),
    ) as { headlines: { id: string; farewell?: { personId: string } }[] };
    for (const h of headlines.headlines) {
      expect(h.farewell, h.id).toBeDefined();
      expect(placed, h.id).toContain(h.farewell?.personId);
    }
  });
});
