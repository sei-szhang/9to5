import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { directory, filterByCapital } from "../../src/game/people";
import {
  loadPackage,
  NEUTRAL_COLOR,
  personalityLook,
  SOCIAL_AXIS_INFO,
  type World,
} from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

/** Personality types (SCR-670) in the test worlds. */
function preset(id: string): World {
  const dir = `content/tutorial/${id}/`;
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown,
    `${id}.world`,
    {
      asset: (p) => new Uint8Array(readFileSync(dir + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!load.world) throw new Error(JSON.stringify(load.problems));
  return load.world;
}

const entry = (g: Playtest, id: string) =>
  directory(g.run, g.scene.decor.npcs, String).find((e) => e.id === id);

describe("Personality types", () => {
  it("stay unknown in the directory until the player shares a room with the person", () => {
    const g = new Playtest(preset("tutorial-social-capital"));
    g.run.see([]);
    g.run.meet("sam-in-kitchen");
    expect(entry(g, "sam-in-kitchen")?.type).toBeUndefined();
    expect(g.walkToNpc("sam-in-kitchen")).toBe(true);
    expect(entry(g, "sam-in-kitchen")?.type).toEqual({
      label: "Regular",
      color: NEUTRAL_COLOR,
      capitals: [],
    });
    // It stays known, and a day's save point keeps it.
    const save = g.run.snapshot();
    const again = new Playtest(preset("tutorial-social-capital"));
    again.run.restore(save);
    expect(again.run.knownPersonality("sam-in-kitchen")?.label).toBe("Regular");
  });

  it("filter by capital, leaving out neutral types and people not met yet (SCR-872)", () => {
    const g = new Playtest(preset("tutorial-social-capital"));
    g.run.see([]);
    for (const c of g.run.files.setup.npcPlacements) g.run.meet(c.id);
    const rows = () => directory(g.run, g.scene.decor.npcs, String);
    expect(filterByCapital(rows(), "skill")).toEqual([]);
    expect(g.walkToNpc("sam-in-kitchen")).toBe(true);
    expect(g.walkToNpc("mira-at-office")).toBe(true);
    const ids = (axis: "skill" | "rules" | "vibe") =>
      filterByCapital(rows(), axis).map((e) => e.id);
    expect(ids("skill")).toContain("mira-at-office");
    expect(ids("rules")).toContain("mira-at-office");
    expect(ids("skill")).not.toContain("sam-in-kitchen");
    expect(filterByCapital(rows(), undefined)).toHaveLength(rows().length);
  });

  it("shows a pair type in both colors, in the order of the bars", () => {
    const g = new Playtest(preset("tutorial-social-capital"));
    expect(g.walkToNpc("mira-at-office")).toBe(true);
    g.run.meet("mira-at-office");
    expect(entry(g, "mira-at-office")?.type).toEqual({
      label: "Auditor",
      color: SOCIAL_AXIS_INFO.skill.color,
      color2: SOCIAL_AXIS_INFO.rules.color,
      capitals: ["skill", "rules"],
    });
  });

  it("gain most in their capitals: big for one, medium for two, small in all for neutral", () => {
    const g = new Playtest(preset("tutorial-social-capital"));
    // A scored chat spans what the type allows (SCR-873).
    expect(g.run.socialSpan("devon-at-office").power).toEqual({ min: -6, max: 10 });
    expect(g.run.socialSpan("mira-at-office").skill.max).toBeGreaterThanOrEqual(6);
    expect(g.run.socialSpan("sam-in-kitchen").vibe.min).toBeLessThanOrEqual(0);
    // An answer leans to the person's colors, and only one color gains (SCR-1830).
    const colors = g.run.socialColors("mira-at-office");
    const odds = g.run.socialAnswerOdds("mira-at-office") ?? [];
    expect(odds).toHaveLength(3);
    for (const o of odds) expect(colors.reduce((n, a) => n + o[a], 0)).toBeGreaterThan(0);
    const offline = g.run.testSocial("mira-at-office", 0);
    expect(Object.values(offline?.scores ?? {}).filter((v) => v > 0)).toHaveLength(1);
    // The same keen AI score counts for more in a type's capitals than elsewhere.
    const keen = { skill: 10, vibe: 10, power: -10, rules: 10 };
    expect(g.run.awardSocial("devon-at-office", keen, "a")?.scores).toEqual({
      skill: 1,
      vibe: 1,
      power: -6,
      rules: 1,
    });
    expect(g.run.awardSocial("mira-at-office", keen, "b")?.scores).toEqual({
      skill: 7,
      vibe: 1,
      power: -1,
      rules: 7,
    });
  });

  it("are all met in Tutorial: Personality types", () => {
    const g = new Playtest(preset("tutorial-personality-types"));
    const met = g.scene.decor.npcs.map((c) => {
      expect(g.walkToNpc(c.id), c.id).toBe(true);
      g.run.meet(c.id);
      return entry(g, c.id)?.type?.label;
    });
    expect(new Set(met).size).toBe(11);
  });

  it("are all in the Full World Test", () => {
    const { peopleBank } = preset("full-world-test").files;
    expect(peopleBank.personalities).toHaveLength(11);
    expect(new Set(peopleBank.people.map((p) => p.personalityId)).size).toBe(11);
  });

  it("still load from before capitals, with their own color", () => {
    const look = personalityLook({ id: "old", label: "Old type", color: "#C46A39" });
    expect(look).toEqual({ label: "Old type", color: "#C46A39" });
  });

  it("let one person have their own greeting and work talk", () => {
    const g = new Playtest(preset("full-world-test"));
    expect(g.run.greetingLine("theo-mail-round")?.text).toMatch(/post|pigeonholes/);
    expect(g.walkToNpc("priya-wanders")).toBe(true);
    expect(g.talkTo("priya-wanders")?.prompt?.id).toBe("priya-welcome");
    expect(g.scene.decor.npcs.find((c) => c.id === "devon-at-office")?.manner).toMatch(
      /next steps/,
    );
  });
});
