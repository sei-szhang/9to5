import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, WorkWeekRun } from "../workweek";
import { RunStats, scorecardRows } from "./run-stats";

const DIR = "content/tutorial/full-world-test/";

function demoRun(): WorkWeekRun {
  const r = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "full-world-test.world",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!r.world) throw new Error("fixture");
  return new WorkWeekRun(r.world.files, 7);
}

describe("end-of-day scorecard", () => {
  it("counts per day: distance, distinct people and rooms, floors and AI replies", () => {
    const s = new RunStats();
    s.walk(12.4);
    s.walk(-3);
    s.talkedTo("a");
    s.talkedTo("a");
    s.talkedTo("b");
    s.enteredRoom("f1/r1");
    s.enteredRoom("f1/r1");
    s.changedFloor();
    s.aiReplies(2);
    s.day = 1;
    s.walk(5);
    s.talkedTo("a");
    const rows = scorecardRows(s, 1, undefined);
    const byId = new Map(rows.map((r) => [r.id, r]));
    expect(byId.get("distance")?.values).toEqual([12, 5, undefined, undefined, undefined]);
    expect(byId.get("distance")?.total).toBe(17);
    expect(byId.get("floors")?.values.slice(0, 2)).toEqual([1, 0]);
    expect(byId.get("ai")?.total).toBe(2);
    expect(byId.get("rooms")?.values[0]).toBe(1);
    // Without a Work Week run there are no task, mail, EP, PP or people rows.
    expect(byId.has("ep")).toBe(false);
    expect(byId.has("people")).toBe(false);
    expect(s.of(1).people).toEqual(["a"]);
  });

  it("says which share of the running clock the player stood still", () => {
    const s = new RunStats();
    s.pass(8, false);
    s.pass(2, true);
    s.day = 1;
    s.pass(10, true);
    const idle = scorecardRows(s, 1, undefined).find((r) => r.id === "idle");
    expect(idle?.values).toEqual([20, 100, undefined, undefined, undefined]);
    expect(idle?.total).toBe(60);
    expect(idle?.unit).toBe("%");
  });

  it("days after Friday count on Friday", () => {
    const s = new RunStats();
    s.day = 7;
    s.changedFloor();
    expect(s.of(4).floorChanges).toBe(1);
  });

  it("puts EP and PP first and highlighted, from the run's earnings by day", () => {
    const run = demoRun();
    const s = new RunStats();
    run.advance(0, 540);
    const q = run.accept("mon-trivia")?.trivia?.questions[0];
    run.answer("mon-trivia", q?.id ?? "", q?.correctChoiceId ?? "");
    s.talkedTo("devon-at-office");
    s.endDay(run.reputation);
    const rows = scorecardRows(s, 0, run);
    expect(rows.slice(0, 2).map((r) => [r.id, r.highlight])).toEqual([
      ["ep", true],
      ["pp", true],
    ]);
    const byId = new Map(rows.map((r) => [r.id, r]));
    const reward = run.attempts.get("mon-trivia")?.offer.task.reward;
    expect(byId.get("ep")?.values[0]).toBe(reward?.ep);
    expect(byId.get("pp")?.values[0]).toBe(reward?.ppMax);
    expect(byId.get("completed")?.values[0]).toBe(1);
    expect(byId.get("accepted")?.values[0]).toBe(1);
    expect(byId.get("mail")?.values[0]).toBe(1);
    expect(byId.get("people")?.values[0]).toBe(1);
    expect(byId.get("reputation")?.total).toBe(run.reputation);
    expect(byId.get("ep")?.values[1]).toBeUndefined();
  });

  it("restores a snapshot of the counters", () => {
    const s = new RunStats();
    s.walk(3);
    const snap = s.snapshot();
    s.walk(10);
    s.day = 2;
    s.restore(snap);
    expect(s.day).toBe(0);
    expect(s.of(0).distanceM).toBe(3);
    s.walk(1);
    expect(snap.days[0]?.distanceM).toBe(3);
  });
});
