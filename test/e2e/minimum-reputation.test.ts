import { describe, expect, it } from "vitest";
import { bankingText, finishDay, type DayEndInfo } from "../../src/game/day-end";
import { RunStats } from "../../src/game/run-stats";
import { bestChoice, loadPackage, nextStep, type WorkWeekRun } from "../../src/workweek";
import { testScenario } from "../helpers/test-scenario";
import { Playtest } from "../helpers/playtest";
import { readFileSync } from "node:fs";

const ID = "test-minimum-reputation";
const SAM = "sam-in-kitchen";

/** Sam's riskiest answer: the one that loses the most Reputation when it backfires. */
function riskiest(g: Playtest): string {
  const choices = g.talkTo(SAM)?.prompt?.choices ?? [];
  const worst = [...choices].sort((x, y) => x.penalty.reputation - y.penalty.reputation)[0];
  if (!worst) throw new Error("Sam has no question.");
  return worst.id;
}

/** A run on the first seed where Sam's riskiest answer backfires. */
function failRun(): Playtest {
  for (let seed = 1; seed < 50; seed += 1) {
    const g = new Playtest(testScenario(ID), { seed });
    expect(g.walkToCoworker(SAM)).toBe(true);
    if (g.run.answerPrompt(SAM, riskiest(g))?.won === false) return g;
  }
  throw new Error("No seed backfires.");
}

describe("Test: Minimum Reputation (SCR-1450)", () => {
  it("starts above the minimum and is not lost", () => {
    const g = new Playtest(testScenario(ID));
    expect(g.run.minReputation).toBe(30);
    expect(g.run.reputation).toBe(33);
    expect(g.run.belowMinimum).toBe(false);
  });

  it("is lost the moment an answer drops Reputation below the minimum", () => {
    const g = failRun();
    expect(g.run.reputation).toBeLessThan(30);
    expect(g.run.belowMinimum).toBe(true);
    // Nothing more is answered, and auto play has nothing left to do.
    expect(g.run.answerPrompt("devon-at-office", "safe")).toBeUndefined();
    expect(nextStep(g.run, { reachable: new Set() }).kind).toBe("day-over");
  });

  it("banks no EP for the day, keeps no next morning, and a save undoes it", async () => {
    const fresh = new Playtest(testScenario(ID)).run.snapshot();
    const g = failRun();
    const saved: number[] = [];
    let info: DayEndInfo | undefined;
    const banking = await finishDay(
      0,
      g.run,
      new RunStats(),
      (d) => saved.push(d),
      (i) => {
        info = i;
        return Promise.resolve({ day: 0, earned: i.dayEp, before: 0, added: i.dayEp });
      },
    );
    expect(saved).toEqual([]);
    expect(info?.dayEp).toBe(0);
    expect(banking?.forfeited).toBeGreaterThan(0);
    expect(banking && bankingText(banking, "Monday")).toContain("not added");
    g.run.restore(fresh);
    expect(g.run.belowMinimum).toBe(false);
  });

  it("lets Reputation sit exactly at the minimum", () => {
    const run = runAt(30);
    expect(run.belowMinimum).toBe(false);
  });

  it("auto play takes the answer least likely to lose the run", () => {
    const g = new Playtest(testScenario(ID));
    g.walkToCoworker(SAM);
    const view = g.talkTo(SAM);
    const best = view?.prompt && bestChoice(g.run, view.prompt, view.promptOdds);
    expect(best?.risk).toBe(0);
  });

  it("reports an avatar that would start below the minimum", () => {
    const dir = `content/test/${ID}/`;
    const load = loadPackage(
      (n) => {
        const doc = JSON.parse(readFileSync(dir + n, "utf8")) as Record<string, unknown>;
        if (n !== "cfg/variants.json") return doc;
        const [v] = doc.variants as object[];
        return { ...doc, variants: [{ ...v, minReputation: 40 }] };
      },
      `${ID}.scnr`,
      {
        asset: (p) => new Uint8Array(readFileSync(dir + p)),
        now: "2000-01-01T00:00:00.000Z",
        appVersion: "test",
      },
    );
    expect(load.problems.map((p) => p.message).join()).toContain("below the minimum of 40");
  });
});

/** A run whose answer lands exactly on the minimum. */
function runAt(minimum: number): WorkWeekRun {
  const g = new Playtest(testScenario(ID));
  const run = g.run as unknown as { changeReputation: (n: number) => void };
  // Called on the run: the method reads its own state.
  run.changeReputation(minimum - g.run.reputation);
  expect(g.run.reputation).toBe(minimum);
  return g.run;
}
