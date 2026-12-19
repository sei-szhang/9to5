import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dayLengthFor } from "../../src/app/play/day-length";
import { CAMERA_CONFIG } from "../../src/render";
import { chatIntro } from "../../src/game/ComputerScreen";
import { rewardNotice, roomLabels } from "../../src/game/WorkWeekLayer";
import {
  arrangeTasks,
  deadlineMinute,
  loadScenario,
  rewardText,
  timeLeftFraction,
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

  it("records origin and acceptance time and computes the time-left fraction", () => {
    const run = runWith();
    const a = run.accept("mon-talk");
    expect(a).toBeDefined();
    if (!a) return;
    expect(a.acceptedAt).toBe(run.now);
    expect(a.offer.origin).toBeTruthy();
    expect(timeLeftFraction(a, a.acceptedAt)).toBe(1);
    expect(timeLeftFraction(a, deadlineMinute(a.offer.deadline))).toBe(0);
    expect(rewardText(a)).toMatch(/^EP \d+ · PP \d+/);
  });

  it("filters by status and type and sorts by due, EP and max PP", () => {
    const run = runWith();
    const quiz = [...run.offers.values()].filter((o) => run.canAccept(o.id));
    for (const o of quiz) run.accept(o.id);
    const all = [...run.attempts.values()];
    expect(all.length).toBeGreaterThan(0);
    const first = all[0];
    if (!first) return;
    run.abandon(first.id);
    expect(arrangeTasks(all, "abandoned", "all", "due")).toEqual([first]);
    expect(arrangeTasks(all, "open", "all", "due")).not.toContain(first);
    const t = first.offer.task.activity.type;
    expect(arrangeTasks(all, "all", t, "due").every((a) => a.offer.task.activity.type === t)).toBe(
      true,
    );
    const ep = arrangeTasks(all, "all", "all", "ep").map((a) => a.offer.task.reward.ep);
    expect(ep).toEqual([...ep].sort((x, y) => y - x));
    const pp = arrangeTasks(all, "all", "all", "pp").map((a) => a.offer.task.reward.ppMax);
    expect(pp).toEqual([...pp].sort((x, y) => y - x));
    const due = arrangeTasks(all, "all", "all", "due").map((a) => deadlineMinute(a.offer.deadline));
    expect(due).toEqual([...due].sort((x, y) => x - y));
  });
});
