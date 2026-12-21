import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dayLengthFor } from "../../src/app/play/day-length";
import { CAMERA_CONFIG } from "../../src/render";
import { chatIntro } from "../../src/game/ComputerScreen";
import { rewardNotice, roomLabels } from "../../src/game/WorkWeekLayer";
import {
  arrangeTasks,
  NO_FILTERS,
  type SortDir,
  type TaskAttempt,
  type TaskFilters,
  type TaskSort,
  deadlineMinute,
  loadScenario,
  rewardText,
  minutesLeft,
  formatStamp,
  formatTimeLeft,
  WorkWeekRun,
  type Scenario,
} from "../../src/workweek";

const DIR = "content/preset/work-week-demo/";
function scenario(): Scenario {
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
  return r.scenario;
}

describe("playtest polish (SCR-034)", () => {
  it("the day-length setting decides a scenario run, not the scenario's own default", () => {
    const sc = scenario();
    const own = sc.files.rules.clock.realMinutesPerDay;
    expect(dayLengthFor(sc, 1, false)).toBe(1);
    expect(dayLengthFor(sc, undefined, false)).toBe(own);
    expect(dayLengthFor(undefined, 6, true)).toBeUndefined();
  });

  it("a completed task raises a reward notice with EP and PP", () => {
    const sc = scenario();
    const run = new WorkWeekRun(sc.files, 7, roomLabels(sc));
    const seen: string[] = [];
    run.onCompleted((a) => seen.push(rewardNotice(a)));
    run.advance(0, 540);
    run.accept("mon-talk");
    run.confirmTalk("mon-talk");
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatch(/Task complete: .*\d+ EP, .*PP/);
  });

  it("knows the room number a coworker sits in", () => {
    const sc = scenario();
    const run = new WorkWeekRun(sc.files, 7, roomLabels(sc));
    const room = run.roomOf("devon-at-office");
    expect(room).toBeTruthy();
    expect(new WorkWeekRun(sc.files, 7).roomOf("devon-at-office")).toBeUndefined();
  });

  it("AI Chat's intro names the endpoint and model", () => {
    const text = chatIntro({
      available: true,
      endpoint: "http://llm.local/api",
      model: "m1",
      send: () => Promise.resolve(""),
    });
    expect(text).toContain("http://llm.local/api");
    expect(text).toContain("m1");
    expect(text).not.toMatch(/ask the ai anything/i);
  });

  it("the camera starts all the way out", () => {
    expect(CAMERA_CONFIG.distance).toBe(CAMERA_CONFIG.maxDistance);
  });
});

describe("task list details, filters and sort (SCR-035)", () => {
  function runWith() {
    const sc = scenario();
    const run = new WorkWeekRun(sc.files, 7, roomLabels(sc));
    run.advance(0, 540);
    return run;
  }

  it("records origin and acceptance time and computes the minutes left", () => {
    const run = runWith();
    const a = run.accept("mon-talk");
    expect(a).toBeDefined();
    if (!a) return;
    expect(a.acceptedAt).toBe(run.now);
    expect(a.offer.origin).toBeTruthy();
    expect(minutesLeft(a, a.acceptedAt)).toBe(deadlineMinute(a.offer.deadline) - a.acceptedAt);
    expect(minutesLeft(a, deadlineMinute(a.offer.deadline) + 5)).toBe(0);
    expect(rewardText(a)).toMatch(/^EP \d+ · PP \d+/);
  });

  it("filters by status, type, difficulty and text, and sorts any column both ways", () => {
    const run = runWith();
    const quiz = [...run.offers.values()].filter((o) => run.canAccept(o.id));
    for (const o of quiz) run.accept(o.id);
    const all = [...run.attempts.values()];
    expect(all.length).toBeGreaterThan(1);
    const first = all[0];
    if (!first) return;
    run.abandon(first.id);
    const f = (p: Partial<TaskFilters>): TaskFilters => ({ ...NO_FILTERS, ...p });
    expect(arrangeTasks(all, f({ status: "abandoned" }), "due")).toEqual([first]);
    expect(arrangeTasks(all, f({ status: "open" }), "due")).not.toContain(first);
    const t = first.offer.task.activity.type;
    expect(
      arrangeTasks(all, f({ type: t }), "due").every((a) => a.offer.task.activity.type === t),
    ).toBe(true);
    const d = first.offer.task.difficulty;
    expect(
      arrangeTasks(all, f({ difficulty: d }), "due").every((a) => a.offer.task.difficulty === d),
    ).toBe(true);
    expect(arrangeTasks(all, f({ text: first.offer.task.title.toUpperCase() }), "due")).toContain(
      first,
    );
    expect(arrangeTasks(all, f({ text: "no such task" }), "due")).toEqual([]);
    const col = (k: TaskSort, dir: SortDir, get: (a: TaskAttempt) => number | string) =>
      arrangeTasks(all, NO_FILTERS, k, dir).map(get);
    const asc = (xs: (number | string)[]): (number | string)[] =>
      [...xs].sort((x, y) =>
        typeof x === "string" || typeof y === "string" ? String(x).localeCompare(String(y)) : x - y,
      );
    const cols: [TaskSort, (a: TaskAttempt) => number | string][] = [
      ["ep", (a) => a.offer.task.reward.ep],
      ["pp", (a) => a.offer.task.reward.ppMax],
      ["due", (a) => deadlineMinute(a.offer.deadline)],
      ["task", (a) => a.offer.task.title.toLowerCase()],
    ];
    for (const [k, get] of cols) {
      expect(col(k, "asc", get)).toEqual(asc(col(k, "asc", get)));
      expect(col(k, "desc", get)).toEqual(asc(col(k, "desc", get)).reverse());
    }
    // Default direction: richest first for EP and PP, soonest first for due.
    expect(arrangeTasks(all, NO_FILTERS, "ep").map((a) => a.offer.task.reward.ep)).toEqual(
      col("ep", "desc", (a) => a.offer.task.reward.ep),
    );
  });
});

describe("time text", () => {
  it("formats a week minute as a stamp and minutes left as hh:mm", () => {
    expect(formatStamp(540)).toBe("Mon 9:00 AM");
    expect(formatStamp(1440 + 15 * 60 + 5)).toBe("Tue 3:05 PM");
    expect(formatTimeLeft(150)).toBe("02:30");
    expect(formatTimeLeft(1500)).toBe("25:00");
    expect(formatTimeLeft(-4)).toBe("00:00");
    expect(formatTimeLeft(0.2)).toBe("00:01");
  });
});
