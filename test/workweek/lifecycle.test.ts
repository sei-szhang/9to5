import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadScenario, rewardText, WorkWeekRun, type ScenarioFiles } from "../../src/workweek";

const DIR = "content/preset/work-week-demo/";
const MON = 0;
const TUE = 1;

function baseFiles(): ScenarioFiles {
  const r = loadScenario(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "setup.json",
    {
      finishes: "building-finishes.json",
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!r.scenario) throw new Error("fixture");
  return r.scenario.files;
}
const BASE = baseFiles();

/** The demo with mon-trivia due Tuesday 12:00 and its PP range -4 to 12 (a carryover task). */
function carryFiles(): ScenarioFiles {
  const playerSchedule = structuredClone(BASE.playerSchedule);
  for (const d of playerSchedule.days)
    for (const e of d.emails)
      for (const o of e.offers ?? [])
        if (o.id === "mon-trivia") Object.assign(o, { deadline: { day: "tue", at: "12:00" } });
  const taskBank = structuredClone(BASE.taskBank);
  const t = taskBank.tasks.find((x) => x.id === "planning-check");
  if (!t) throw new Error("fixture");
  Object.assign(t, { reward: { ep: 4, ppMin: -4, ppMax: 12 } });
  return { ...BASE, playerSchedule, taskBank };
}

describe("offer lifecycle (WW1.2-02)", () => {
  it("shows exact EP, the PP range, difficulty and deadline before accepting", () => {
    const run = new WorkWeekRun(carryFiles(), 7);
    run.advance(MON, 540);
    const o = run.offers.get("mon-trivia");
    expect(o?.task.difficulty).toBeTruthy();
    expect(o?.task.reward).toMatchObject({ ep: 4, ppMin: -4, ppMax: 12 });
    expect(o?.deadline).toEqual({ day: "tue", at: "12:00" });
    const a = run.accept("mon-trivia");
    expect(a && rewardText(a)).toBe("EP 4 · PP -4 to 12");
  });

  it("zero correct earns full EP and the authored minimum PP, which may be negative", () => {
    const run = new WorkWeekRun(carryFiles(), 7);
    run.advance(MON, 540);
    const qs = run.accept("mon-trivia")?.trivia?.questions ?? [];
    for (const q of qs) {
      const wrong = q.choices.find((c) => c.id !== q.correctChoiceId);
      run.answer("mon-trivia", q.id, wrong?.id ?? "");
    }
    expect(run.attempts.get("mon-trivia")?.status).toBe("completed");
    expect(run.earnings).toEqual([{ day: MON, ep: 4, pp: -4, source: "mon-trivia" }]);
    expect(run.pp).toBe(-4);
  });

  it("carries an accepted task past 17:00 into the next day until its deadline", () => {
    const run = new WorkWeekRun(carryFiles(), 7);
    run.advance(MON, 540);
    run.accept("mon-trivia");
    run.advance(MON, 17 * 60);
    expect(run.attempts.get("mon-trivia")?.status).toBe("active");
    run.advance(TUE, 9 * 60);
    expect(run.attempts.get("mon-trivia")?.status).toBe("active");
    run.advance(TUE, 12 * 60);
    expect(run.attempts.get("mon-trivia")?.status).toBe("expired");
    expect(run.earnings).toEqual([]);
  });

  it("refuses acceptance after 17:00 even for a later-day deadline, and expires unaccepted offers", () => {
    const run = new WorkWeekRun(carryFiles(), 7);
    run.advance(MON, 17 * 60);
    expect(run.canAccept("mon-trivia")).toBe(false);
    expect(run.accept("mon-trivia")).toBeUndefined();
    run.advance(TUE, 12 * 60);
    expect(run.offers.get("mon-trivia")?.status).toBe("expired");
  });

  it("pays nothing for an abandoned or expired task and never pays twice", () => {
    const run = new WorkWeekRun(carryFiles(), 7);
    run.advance(MON, 540);
    run.accept("mon-puzzle");
    run.abandon("mon-puzzle");
    run.abandon("mon-puzzle");
    expect(run.attempts.get("mon-puzzle")?.status).toBe("abandoned");
    expect(run.accept("mon-puzzle")).toBeUndefined();
    const q = run.accept("mon-trivia")?.trivia?.questions ?? [];
    for (const x of q) run.answer("mon-trivia", x.id, x.correctChoiceId);
    // Answering again after completion changes nothing.
    for (const x of q) run.answer("mon-trivia", x.id, x.correctChoiceId);
    run.advance(TUE, 13 * 60);
    expect(run.earnings.map((e) => e.source)).toEqual(["mon-trivia"]);
  });
});
