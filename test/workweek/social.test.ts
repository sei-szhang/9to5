import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core";
import {
  addScores,
  checkDocument,
  dampenHalo,
  DEFAULT_SOCIAL_RANGE,
  isRepeat,
  leaningsOf,
  parseScores,
  presetRanges,
  rangesFor,
  rollScores,
  SOCIAL_AWARD_CAP,
  SOCIAL_AXES,
  WorkWeekRun,
  zeroScores,
} from "../../src/workweek";
import { demoScenario } from "../helpers/demo-scenario";

const DEVON = "devon-at-office";
const files = () => demoScenario().files;

describe("Social capital model (SCR-090)", () => {
  it("parses strict score JSON and rejects anything else", () => {
    const ok = '{"competence":2,"warmth":-1,"assertiveness":0,"conventionality":3}';
    expect(parseScores(ok)).toEqual({
      competence: 2,
      warmth: -1,
      assertiveness: 0,
      conventionality: 3,
    });
    expect(parseScores("```json\n" + ok + "\n```")).toEqual(parseScores(ok));
    expect(parseScores('{"competence":4,"warmth":0,"assertiveness":0,"conventionality":0}')).toBe(
      undefined,
    );
    expect(parseScores('{"competence":1.5,"warmth":0,"assertiveness":0,"conventionality":0}')).toBe(
      undefined,
    );
    expect(parseScores('{"competence":1,"warmth":0,"assertiveness":0}')).toBe(undefined);
    expect(
      parseScores('{"competence":1,"warmth":0,"assertiveness":0,"conventionality":0,"x":1}'),
    ).toBe(undefined);
    expect(parseScores('{"competence":"1","warmth":0,"assertiveness":0,"conventionality":0}')).toBe(
      undefined,
    );
    expect(parseScores("I think +2 competence")).toBe(undefined);
    expect(parseScores("{not json}")).toBe(undefined);
  });

  it("flags repeats by word overlap and keeps different messages", () => {
    const earlier = ["You did a great job on the release, thanks!"];
    expect(isRepeat("you did a great job on the release thanks", earlier)).toBe(true);
    expect(isRepeat("Great job on the release, thanks!!", earlier)).toBe(true);
    expect(isRepeat("Can we move the review to Thursday?", earlier)).toBe(false);
    expect(isRepeat("???", [])).toBe(true);
  });

  it("cuts the smallest axis when an LLM score is positive everywhere (anti-halo)", () => {
    expect(dampenHalo({ competence: 2, warmth: 3, assertiveness: 1, conventionality: 2 })).toEqual({
      competence: 2,
      warmth: 3,
      assertiveness: 0,
      conventionality: 2,
    });
    const mixed = { competence: 2, warmth: 3, assertiveness: -1, conventionality: 2 };
    expect(dampenHalo(mixed)).toBe(mixed);
  });

  it("clamps totals to -100..100", () => {
    const high = { ...zeroScores(), competence: 99, warmth: -99 };
    expect(addScores(high, { ...zeroScores(), competence: 3, warmth: -3 })).toMatchObject({
      competence: 100,
      warmth: -100,
    });
  });

  it("fills missing preset ranges with the default and rolls inside each range", () => {
    const r = presetRanges({ warmth: [{ min: 1, max: 3 }] });
    expect(r.competence).toEqual([
      DEFAULT_SOCIAL_RANGE,
      DEFAULT_SOCIAL_RANGE,
      DEFAULT_SOCIAL_RANGE,
    ]);
    expect(r.warmth[0]).toEqual({ min: 1, max: 3 });
    expect(r.warmth[1]).toEqual(DEFAULT_SOCIAL_RANGE);
    const rng = new Rng(1);
    for (let i = 0; i < 50; i += 1) {
      const s = rollScores(rangesFor(r, 0), rng);
      expect(s.warmth).toBeGreaterThanOrEqual(1);
      expect(s.warmth).toBeLessThanOrEqual(3);
      expect(Math.abs(s.competence)).toBeLessThanOrEqual(1);
    }
    expect(
      leaningsOf({
        warmth: [
          { min: 1, max: 3 },
          { min: 0, max: 1 },
        ],
      }),
    ).toEqual({
      warmth: "0..+3",
    });
  });
});

describe("Social capital in a run", () => {
  it("rolls three seeded awards from the coworker's ranges in turn, then stops", () => {
    const run = new WorkWeekRun(files(), 7);
    const ranges = run.socialRanges(DEVON);
    const awards = [run.testSocial(DEVON), run.testSocial(DEVON), run.testSocial(DEVON)];
    awards.forEach((a, i) => {
      expect(a?.source).toBe("test");
      expect(a?.ranges).toEqual(rangesFor(ranges, i));
      for (const axis of SOCIAL_AXES) {
        const r = rangesFor(ranges, i)[axis];
        expect(a?.scores[axis]).toBeGreaterThanOrEqual(r.min);
        expect(a?.scores[axis]).toBeLessThanOrEqual(r.max);
      }
    });
    expect(run.socialCount(DEVON)).toBe(SOCIAL_AWARD_CAP);
    expect(run.testSocial(DEVON)).toBeUndefined();
    expect(run.canAwardSocial(DEVON)).toBe(false);
    for (const axis of SOCIAL_AXES) {
      expect(run.social[axis]).toBe(awards.reduce((s, a) => s + (a?.scores[axis] ?? 0), 0));
    }
    // Same seed, same rolls; other coworkers are untouched.
    const again = new WorkWeekRun(files(), 7);
    expect(again.testSocial(DEVON)?.scores).toEqual(awards[0]?.scores);
    expect(run.socialCount("mira-at-office")).toBe(0);
  });

  it("caps LLM awards per coworker per run, across days, and ignores neutral scores", () => {
    const run = new WorkWeekRun(files(), 7);
    const s = { competence: 1, warmth: 0, assertiveness: 2, conventionality: -1 };
    expect(run.awardSocial(DEVON, zeroScores(), "hm")).toBeUndefined();
    expect(run.socialCount(DEVON)).toBe(0);
    expect(run.awardSocial(DEVON, s, "a")?.text).toBe("a");
    run.advance(1, 540);
    expect(run.awardSocial(DEVON, s, "b")?.day).toBe(1);
    run.advance(2, 540);
    expect(run.awardSocial(DEVON, s, "c")).toBeDefined();
    expect(run.awardSocial(DEVON, s, "d")).toBeUndefined();
    expect(run.socialTexts(DEVON)).toEqual(["a", "b", "c"]);
    expect(run.socialOnDay(1)).toEqual(s);
    expect(run.social.assertiveness).toBe(6);
  });

  it("keeps social capital in the day checkpoint", () => {
    const run = new WorkWeekRun(files(), 7);
    run.testSocial(DEVON);
    const snap = run.snapshot();
    const before = { ...run.social };
    run.testSocial(DEVON);
    run.restore(snap);
    expect(run.social).toEqual(before);
    expect(run.socialCount(DEVON)).toBe(1);
    // An older save without social capital restores to zero.
    const { social: _s, socialAwards: _a, ...old } = snap;
    run.restore(old);
    expect(run.social).toEqual(zeroScores());
    expect(run.socialCount(DEVON)).toBe(0);
  });

  it("gives the scorer the people bank's leanings", () => {
    const run = new WorkWeekRun(files(), 7);
    expect(run.socialLeanings(DEVON)).toMatchObject({ assertiveness: "0..+3" });
    expect(Object.keys(run.socialLeanings("sam-in-kitchen")).sort()).toEqual([
      "conventionality",
      "warmth",
    ]);
  });
});

describe("People bank social capital schema", () => {
  const bank = JSON.parse(
    readFileSync("content/preset/full-scenario-test/lib/people-bank.json", "utf8"),
  ) as { people: { socialCapital?: Record<string, { min: number; max: number }[]> }[] };

  it("accepts the Full Scenario Test and rejects bad ranges", () => {
    expect(checkDocument("people.json", bank, "9to5-people-bank")).toEqual([]);
    const bad = structuredClone(bank);
    const sc = bad.people[0]?.socialCapital;
    if (!sc?.competence) throw new Error("fixture has no competence ranges");
    sc.competence[0] = { min: -5, max: 1 };
    expect(checkDocument("people.json", bad, "9to5-people-bank").length).toBeGreaterThan(0);
    const two = structuredClone(bank);
    two.people[0]?.socialCapital?.competence?.pop();
    expect(checkDocument("people.json", two, "9to5-people-bank").length).toBeGreaterThan(0);
  });
});
