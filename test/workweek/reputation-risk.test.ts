import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, WorkWeekRun, type ScenarioFiles } from "../../src/workweek";

const DIR = "content/preset/full-scenario-test/";
let cached: ScenarioFiles | undefined;
function files(): ScenarioFiles {
  if (cached) return cached;
  const r = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "full-scenario-test.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!r.scenario) throw new Error("fixture");
  cached = r.scenario.files;
  return cached;
}

const answerOn = (seed: number, choice: string, help = false) => {
  const run = new WorkWeekRun(files(), seed);
  run.advance(0, 600);
  const odds = run.view("devon-at-office")?.promptOdds[choice];
  if (help) run.helpPrompt("devon-at-office");
  const reply = run.answerPrompt("devon-at-office", choice);
  return { run, reply, odds };
};

describe("Risky reputation answers (SCR-080)", () => {
  it("rolls the same for the same seed and mixes wins with losses across seeds", () => {
    expect(answerOn(11, "bold").reply?.won).toBe(answerOn(11, "bold").reply?.won);
    const wins = Array.from({ length: 60 }, (_, i) => answerOn(i + 1, "bold").reply?.won);
    // "bold" pays off 40% or 35% of the time: both outcomes must show up.
    expect(wins).toContain(true);
    expect(wins).toContain(false);
    const rate = wins.filter(Boolean).length / wins.length;
    expect(rate).toBeGreaterThan(0.15);
    expect(rate).toBeLessThan(0.65);
  });

  it("applies exactly the reward or the penalty of the choice, clamped to the rules", () => {
    for (const choice of ["bold", "steady", "safe"]) {
      const { run, reply } = answerOn(3, choice);
      const c = run.files.dialogueBank.prompts
        .flatMap((p) => p.choices)
        .find((x) => x.id === choice);
      expect(reply?.delta).toBe(reply?.won ? c?.reward.reputation : c?.penalty.reputation);
      expect(run.reputation).toBe(50 + (reply?.delta ?? 0));
    }
  });

  it("help raises the reward chance by 5 to 25 points once, and starts the cooldown", () => {
    const run = new WorkWeekRun(files(), 5);
    run.advance(0, 600);
    const before = run.view("devon-at-office")?.promptOdds.steady ?? 0;
    expect(run.help.ready).toBe(true);
    const boost = run.helpPrompt("devon-at-office");
    expect(boost).toBeGreaterThanOrEqual(0.05);
    expect(boost).toBeLessThanOrEqual(0.25);
    const view = run.view("devon-at-office");
    expect(view?.promptHelped).toBe(true);
    expect(view?.promptOdds.steady).toBeGreaterThan(before);
    expect(view?.promptOdds.steady).toBeLessThanOrEqual(95);
    expect(run.help.ready).toBe(false);
    expect(run.helpPrompt("devon-at-office")).toBeUndefined();
    // The boost is part of a save point.
    const snap = run.snapshot();
    run.restore(snap);
    expect(run.view("devon-at-office")?.promptHelped).toBe(true);
  });

  it("helped runs win at least as often as unhelped ones", () => {
    const rate = (help: boolean) =>
      Array.from({ length: 80 }, (_, i) => answerOn(i + 100, "bold", help).reply?.won).filter(
        Boolean,
      ).length;
    expect(rate(true)).toBeGreaterThan(rate(false));
  });

  it("explains gated entries: Devon's Tuesday task needs more Reputation", () => {
    const run = new WorkWeekRun(files(), 7);
    run.advance(0, 600);
    expect(run.view("devon-at-office")?.gateHint).toMatch(/task offer.*55 or more.*50/);
    expect(run.view("sam-in-kitchen")?.gateHint).toBeUndefined();
  });

  it("the bank offers three choices each, with a mix of high and low risk", () => {
    const prompts = files().dialogueBank.prompts;
    for (const p of prompts) {
      expect(p.choices).toHaveLength(3);
      const rewards = p.choices.map((c) => c.reward.reputation);
      const chances = p.choices.map((c) => c.reward.percent);
      expect(Math.max(...rewards)).toBeGreaterThan(Math.min(...rewards));
      expect(Math.min(...chances)).toBeLessThan(Math.max(...chances));
    }
  });
});
