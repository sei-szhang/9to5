import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { directory } from "../../src/game/people";
import { loadPackage, SOCIAL_AXIS_INFO, type Scenario } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

/** Personality types (SCR-670) in the test scenarios. */
function preset(id: string): Scenario {
  const dir = `content/test/${id}/`;
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown,
    `${id}.scnr`,
    {
      asset: (p) => new Uint8Array(readFileSync(dir + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!load.scenario) throw new Error(JSON.stringify(load.problems));
  return load.scenario;
}

const entry = (g: Playtest, id: string) =>
  directory(g.run, g.scene.decor.coworkers, String).find((e) => e.id === id);

describe("Personality types", () => {
  it("stay unknown in the directory until the player shares a room with the person", () => {
    const g = new Playtest(preset("test-social-reputation"));
    g.run.see([]);
    expect(entry(g, "sam-in-kitchen")?.type).toBeUndefined();
    expect(g.walkToCoworker("sam-in-kitchen")).toBe(true);
    expect(entry(g, "sam-in-kitchen")?.type).toEqual({
      label: "Host",
      color: SOCIAL_AXIS_INFO.warmth.color,
    });
    // It stays known, and a day's save point keeps it.
    const save = g.run.snapshot();
    const again = new Playtest(preset("test-social-reputation"));
    again.run.restore(save);
    expect(again.run.knownPersonality("sam-in-kitchen")?.label).toBe("Host");
  });

  it("give their ranges to everyone of the type who has none of their own", () => {
    const g = new Playtest(preset("test-social-reputation"));
    expect(g.run.socialLeanings("sam-in-kitchen")).toEqual({
      warmth: "+6..+9",
      conventionality: "+2..+3",
      assertiveness: "-2..-1",
    });
    const award = g.run.testSocial("sam-in-kitchen", 0);
    expect(award?.scores.warmth).toBeGreaterThanOrEqual(6);
    expect(award?.scores.competence).toBeGreaterThanOrEqual(-1);
    // Devon's own ranges win over the type's.
    expect(g.run.socialLeanings("devon-at-office").assertiveness).not.toBe("+6..+9");
  });

  it("let one person have their own greeting and work talk", () => {
    const g = new Playtest(preset("full-scenario-test"));
    expect(g.run.greetingLine("theo-mail-round")?.text).toMatch(/post|pigeonholes/);
    expect(g.walkToCoworker("priya-wanders")).toBe(true);
    expect(g.talkTo("priya-wanders")?.prompt?.id).toBe("priya-welcome");
    expect(g.scene.decor.coworkers.find((c) => c.id === "devon-at-office")?.manner).toMatch(
      /next steps/,
    );
  });
});
