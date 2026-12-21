import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { loadPackage, type Scenario } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 60_000 });

const DIR = "content/preset/test-npc-behaviours/";

function scenario(): Scenario {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "test-npc-behaviours.scnr",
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

/** "Test: NPC behaviours" (SCR-111): every walker kind right next to Alice's desk. */
describe("Test: NPC behaviours preset", () => {
  const s = scenario();

  it("has Alice only and one idle, random, route and scheduled coworker", () => {
    expect(s.variant?.id).toBe("alice");
    const walks = new Map(s.files.setup.coworkerPlacements.map((c) => [c.id, c.walk]));
    expect(walks.get("devon-at-office")).toBeUndefined();
    expect(walks.get("priya-wanders")?.where.type).toBe("random");
    expect(walks.get("theo-mail-round")?.where.type).toBe("route");
    expect(walks.get("lena-meetings")?.when.type).toBe("scheduled");
  });

  it("starts the walkers in or beside the west office and moves them within minutes", () => {
    const g = new Playtest(s);
    expect(g.roomId()).toBe("f1-office-west");
    for (const id of ["priya-wanders", "theo-mail-round", "lena-meetings"])
      expect(["f1-office-west", "f1-corridor"]).toContain(g.coworker(id).roomId);
    const start = g.coworker("lena-meetings").position;
    g.wait(3); // Lena's first walk is at 09:02
    expect(g.coworker("lena-meetings").position).not.toEqual(start);
    expect(g.coworker("devon-at-office").moving).toBe(false);
  });
});
