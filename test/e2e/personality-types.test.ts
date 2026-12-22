import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { directory } from "../../src/game/people";
import {
  loadPackage,
  NEUTRAL_COLOR,
  personalityLook,
  SOCIAL_AXIS_INFO,
  type Scenario,
} from "../../src/workweek";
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
      label: "Regular",
      color: NEUTRAL_COLOR,
    });
    // It stays known, and a day's save point keeps it.
    const save = g.run.snapshot();
    const again = new Playtest(preset("test-social-reputation"));
    again.run.restore(save);
    expect(again.run.knownPersonality("sam-in-kitchen")?.label).toBe("Regular");
  });

  it("shows a pair type in both colors, in the order of the bars", () => {
    const g = new Playtest(preset("test-social-reputation"));
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    expect(entry(g, "mira-at-office")?.type).toEqual({
      label: "Auditor",
      color: SOCIAL_AXIS_INFO.competence.color,
      color2: SOCIAL_AXIS_INFO.conventionality.color,
    });
  });

  it("gain most in their capitals: big for one, medium for two, small in all for neutral", () => {
    const g = new Playtest(preset("test-social-reputation"));
    expect(g.run.socialLeanings("devon-at-office")).toEqual({ assertiveness: "+6..+9" });
    expect(g.run.socialLeanings("mira-at-office")).toEqual({
      competence: "+4..+6",
      conventionality: "+4..+6",
    });
    expect(g.run.socialLeanings("sam-in-kitchen")).toEqual({
      competence: "+1..+3",
      warmth: "+1..+3",
      assertiveness: "+1..+3",
      conventionality: "+1..+3",
    });
    const offline = g.run.testSocial("mira-at-office", 0)?.scores;
    expect(offline?.competence).toBeGreaterThanOrEqual(4);
    expect(Math.abs(offline?.warmth ?? 9)).toBeLessThanOrEqual(1);
    // The same keen AI score counts for more in a type's capitals than elsewhere.
    const keen = { competence: 10, warmth: 10, assertiveness: -10, conventionality: 10 };
    expect(g.run.awardSocial("devon-at-office", keen, "a")?.scores).toEqual({
      competence: 1,
      warmth: 1,
      assertiveness: 0,
      conventionality: 1,
    });
    expect(g.run.awardSocial("mira-at-office", keen, "b")?.scores).toEqual({
      competence: 3,
      warmth: 1,
      assertiveness: -1,
      conventionality: 3,
    });
  });

  it("are all in the Full Scenario Test, where a person's own ranges still win", () => {
    const { peopleBank } = preset("full-scenario-test").files;
    expect(peopleBank.personalities).toHaveLength(11);
    expect(new Set(peopleBank.people.map((p) => p.personalityId)).size).toBe(11);
    expect(peopleBank.people.find((p) => p.id === "lena")?.socialCapital).toBeDefined();
  });

  it("still load from before capitals, with their own color", () => {
    const look = personalityLook({ id: "old", label: "Old type", color: "#C46A39" });
    expect(look).toEqual({ label: "Old type", color: "#C46A39" });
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
