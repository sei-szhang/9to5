import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core";
import {
  addScores,
  awardTotals,
  type SocialAward,
  askSocialQuestion,
  DEFAULT_SOCIAL_QUESTION,
  checkDocument,
  dampenHalo,
  DEFAULT_SOCIAL_RANGE,
  SOCIAL_DELTA_MAX,
  isRepeat,
  spanOf,
  parseScores,
  presetRanges,
  rangesFor,
  rollScores,
  socialQuestionsFor,
  typeRanges,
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
    const ok = '{"skill":2,"vibe":-1,"power":0,"rules":3}';
    expect(parseScores(ok)).toEqual({
      skill: 2,
      vibe: -1,
      power: 0,
      rules: 3,
    });
    expect(parseScores("```json\n" + ok + "\n```")).toEqual(parseScores(ok));
    expect(parseScores('{"skill":11,"vibe":0,"power":0,"rules":0}')).toBe(undefined);
    expect(parseScores('{"skill":1.5,"vibe":0,"power":0,"rules":0}')).toBe(undefined);
    expect(parseScores('{"skill":1,"vibe":0,"power":0}')).toBe(undefined);
    expect(parseScores('{"skill":1,"vibe":0,"power":0,"rules":0,"x":1}')).toBe(undefined);
    expect(parseScores('{"skill":"1","vibe":0,"power":0,"rules":0}')).toBe(undefined);
    expect(parseScores("I think +2 skill")).toBe(undefined);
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
    expect(dampenHalo({ skill: 2, vibe: 3, power: 1, rules: 2 })).toEqual({
      skill: 2,
      vibe: 3,
      power: 0,
      rules: 2,
    });
    const mixed = { skill: 2, vibe: 3, power: -1, rules: 2 };
    expect(dampenHalo(mixed)).toBe(mixed);
  });

  it("clamps totals to -100..100", () => {
    const high = { ...zeroScores(), skill: 99, vibe: -99 };
    expect(addScores(high, { ...zeroScores(), skill: 3, vibe: -3 })).toMatchObject({
      skill: 100,
      vibe: -100,
    });
  });

  it("fills missing preset ranges with the default and rolls inside each range", () => {
    const r = presetRanges({ vibe: [{ min: 1, max: 3 }] });
    expect(r.skill).toEqual([DEFAULT_SOCIAL_RANGE, DEFAULT_SOCIAL_RANGE, DEFAULT_SOCIAL_RANGE]);
    expect(r.vibe[0]).toEqual({ min: 1, max: 3 });
    expect(r.vibe[1]).toEqual(DEFAULT_SOCIAL_RANGE);
    const rng = new Rng(1);
    for (let i = 0; i < 50; i += 1) {
      const s = rollScores(rangesFor(r, 0), rng);
      expect(s.vibe).toBeGreaterThanOrEqual(1);
      expect(s.vibe).toBeLessThanOrEqual(3);
      expect(Math.abs(s.skill)).toBeLessThanOrEqual(1);
    }
    const span = spanOf([
      presetRanges({
        vibe: [
          { min: 7, max: 10 },
          { min: 2, max: 4 },
          { min: -6, max: -3 },
        ],
      }),
    ]);
    expect(span.vibe).toEqual({ min: -6, max: 10 });
    expect(span.skill).toEqual({ min: -1, max: 1 });
    expect(spanOf([presetRanges({ power: [{ min: 6, max: 9 }] })]).power).toEqual({
      min: -1,
      max: 9,
    });
  });
});

describe("Social capital in a run", () => {
  it("asks seeded questions; each answer rolls from the range it is mapped to, then stops", () => {
    const run = new WorkWeekRun(files(), 7);
    const ranges = run.socialRanges(DEVON);
    const awards = [0, 1, 2].map((i) => {
      const asked = run.socialQuestion(DEVON);
      expect(asked?.rangeOf.slice().sort()).toEqual([0, 1, 2]);
      const a = run.testSocial(DEVON, i);
      expect(a?.source).toBe("test");
      expect(a?.question).toEqual({
        id: asked?.question.id,
        answerId: asked?.question.answers[i]?.id,
      });
      expect(a?.ranges).toEqual(rangesFor(ranges, asked?.rangeOf[i] ?? -1));
      for (const axis of SOCIAL_AXES) {
        const r = rangesFor(ranges, asked?.rangeOf[i] ?? 0)[axis];
        expect(a?.scores[axis]).toBeGreaterThanOrEqual(r.min);
        expect(a?.scores[axis]).toBeLessThanOrEqual(r.max);
      }
      return a;
    });
    expect(run.socialCount(DEVON)).toBe(SOCIAL_AWARD_CAP);
    expect(run.socialQuestion(DEVON)).toBeUndefined();
    expect(run.testSocial(DEVON, 0)).toBeUndefined();
    // The questions and the daily AI chat are counted apart (SCR-671).
    expect(run.canAwardSocial(DEVON)).toBe(true);
    for (const axis of SOCIAL_AXES) {
      expect(run.social[axis]).toBe(awards.reduce((s, a) => s + (a?.scores[axis] ?? 0), 0));
    }
    // Same seed, same question and rolls; an invalid answer does nothing.
    const again = new WorkWeekRun(files(), 7);
    expect(again.testSocial(DEVON, 5)).toBeUndefined();
    expect(again.socialCount(DEVON)).toBe(0);
    expect(again.testSocial(DEVON, 0)?.scores).toEqual(awards[0]?.scores);
    expect(run.socialCount("mira-at-office")).toBe(0);
  });

  it("maps the three ranges to the answers differently for other seeds", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed += 1) {
      const asked = new WorkWeekRun(files(), seed).socialQuestion(DEVON);
      seen.add(String(asked?.rangeOf));
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it("scores one AI chat per coworker per day within their span, ignoring neutral ones", () => {
    const run = new WorkWeekRun(files(), 7);
    const span = run.socialSpan(DEVON);
    const wild = { skill: 10, vibe: 0, power: 10, rules: -10 };
    const held = { skill: span.skill.max, vibe: 0, power: span.power.max, rules: span.rules.min };
    expect(run.awardSocial(DEVON, zeroScores(), "hm")).toBeUndefined();
    expect(run.chatScoredToday(DEVON)).toBe(false);
    // Devon is a Driver: power has the wide range.
    expect(span.power.max).toBeGreaterThan(5);
    const first = run.awardSocial(DEVON, wild, "a");
    expect(first?.scores).toEqual(held);
    expect(first?.ranges).toEqual(span);
    expect(run.awardSocial(DEVON, wild, "b")).toBeUndefined();
    expect(run.socialCount(DEVON)).toBe(0);
    for (const day of [1, 2, 3, 4]) {
      run.advance(day, 540);
      expect(run.awardSocial(DEVON, wild, `d${String(day)}`)?.day).toBe(day);
    }
    expect(run.socialTexts(DEVON)).toHaveLength(5);
  });

  it("reads a score written with plus signs", () => {
    expect(parseScores('{"skill":+1,"vibe": +7,"power":-2,"rules":0}')).toEqual({
      skill: 1,
      vibe: 7,
      power: -2,
      rules: 0,
    });
  });

  it("keeps social capital in the day checkpoint", () => {
    const run = new WorkWeekRun(files(), 7);
    run.testSocial(DEVON, 0);
    const snap = run.snapshot();
    const before = { ...run.social };
    run.testSocial(DEVON, 1);
    run.restore(snap);
    expect(run.social).toEqual(before);
    expect(run.socialCount(DEVON)).toBe(1);
    // An older save without social capital restores to zero.
    const { social: _s, socialAwards: _a, ...old } = snap;
    run.restore(old);
    expect(run.social).toEqual(zeroScores());
    expect(run.socialCount(DEVON)).toBe(0);
  });
});

describe("Social question pool (SCR-160)", () => {
  const q = (id: string) => ({
    id,
    question: id,
    answers: [
      { id: "a", text: "a" },
      { id: "b", text: "b" },
      { id: "c", text: "c" },
    ],
  });

  it("gives three different questions from a pool of three or more", () => {
    const pool = ["q1", "q2", "q3", "q4"].map(q);
    for (let seed = 1; seed < 20; seed += 1) {
      const ids = [0, 1, 2].map(
        (n) => askSocialQuestion(pool, n, new Rng(seed), new Rng(seed + n)).question.id,
      );
      expect(new Set(ids).size).toBe(3);
    }
  });

  it("repeats questions when the pool is smaller than three, and never runs dry", () => {
    const pool = [q("q1"), q("q2")];
    const ids = [0, 1, 2].map(
      (n) => askSocialQuestion(pool, n, new Rng(3), new Rng(n)).question.id,
    );
    expect(ids[2]).toBe(ids[0]);
    expect(askSocialQuestion([q("only")], 2, new Rng(1), new Rng(1)).question.id).toBe("only");
    expect(askSocialQuestion([], 0, new Rng(1), new Rng(1)).question).toBe(DEFAULT_SOCIAL_QUESTION);
  });

  it("lets an answer say which range it rolls from (SCR-800)", () => {
    const base = q("q1");
    const results = ["poor", "good", "okay"] as const;
    const named = { ...base, answers: base.answers.map((a, i) => ({ ...a, result: results[i]! })) };
    for (let seed = 1; seed < 9; seed += 1)
      expect(askSocialQuestion([named], 0, new Rng(seed), new Rng(seed)).rangeOf).toEqual([
        2, 0, 1,
      ]);
  });

  it("asks a person's own questions, else their type's, else the ones for anyone", () => {
    const pool = [
      q("any"),
      { ...q("mine"), personId: "ann" },
      { ...q("host"), personalityId: "host" },
    ];
    const ids = (id: string, personalityId: string): string[] =>
      socialQuestionsFor(pool, { id, name: id, title: id, personalityId }).map((x) => x.id);
    expect(ids("ann", "host")).toEqual(["mine"]);
    expect(ids("bob", "host")).toEqual(["host"]);
    expect(ids("cat", "expert")).toEqual(["any"]);
  });

  it("gives default ranges for good, okay and poor answers, and shows the reply", () => {
    const run = new WorkWeekRun(files(), 7);
    const mira = "mira-at-office";
    const asked = run.socialQuestion(mira)!.question;
    expect(asked.personId).toBe("mira");
    const poor = asked.answers.find((x) => x.result === "poor");
    const a = run.testSocial(mira, asked.answers.indexOf(poor!));
    expect(run.socialReply(mira)).toBe(poor?.reply);
    expect(run.socialReply(DEVON)).toBeUndefined();
    expect(a?.ranges).toEqual(rangesFor(run.socialRanges(mira, true), 2));
    expect(a?.scores.skill).toBeLessThan(0);
    const pair = typeRanges({ id: "p", label: "P", capitals: ["vibe", "skill"] }, true);
    expect(pair?.vibe?.map((r) => Math.sign(r.max))).toEqual([1, 1, -1]);
  });

  it("maps answers to a permutation of the three ranges, seeded", () => {
    const a = askSocialQuestion([q("q1")], 0, new Rng(1), new Rng(9));
    expect(a.rangeOf.slice().sort()).toEqual([0, 1, 2]);
    expect(askSocialQuestion([q("q1")], 0, new Rng(1), new Rng(9)).rangeOf).toEqual(a.rangeOf);
  });

  it("checks the bank schema: exactly three answers", () => {
    const bank = JSON.parse(
      readFileSync("content/test/full-scenario-test/lib/social-question-bank.json", "utf8"),
    ) as { questions: { answers: unknown[] }[] };
    expect(checkDocument("sq.json", bank, "9to5-social-question-bank")).toEqual([]);
    const bad = structuredClone(bank);
    bad.questions[0]?.answers.pop();
    expect(checkDocument("sq.json", bad, "9to5-social-question-bank").length).toBeGreaterThan(0);
  });
});

describe("People bank social capital schema", () => {
  const bank = JSON.parse(
    readFileSync("content/test/full-scenario-test/lib/people-bank.json", "utf8"),
  ) as { people: { socialCapital?: Record<string, { min: number; max: number }[]> }[] };

  it("accepts the Full Scenario Test and rejects bad ranges", () => {
    expect(checkDocument("people.json", bank, "9to5-people-bank")).toEqual([]);
    const bad = structuredClone(bank);
    const at = bank.people.findIndex((p) => p.socialCapital);
    const sc = bad.people[at]?.socialCapital;
    if (!sc?.skill) throw new Error("fixture has no skill ranges");
    sc.skill[0] = { min: -11, max: 1 };
    expect(checkDocument("people.json", bad, "9to5-people-bank").length).toBeGreaterThan(0);
    const two = structuredClone(bank);
    two.people[at]?.socialCapital?.skill?.pop();
    expect(checkDocument("people.json", two, "9to5-people-bank").length).toBeGreaterThan(0);
  });
});

describe("the award limit (SCR-533)", () => {
  it("is the same in the people bank schema as in the code", () => {
    const schema = JSON.parse(readFileSync("docs/schemas/people-bank.v1.schema.json", "utf8")) as {
      $defs: { socialRange: { properties: Record<string, object> } };
    };
    for (const end of ["min", "max"]) {
      expect(schema.$defs.socialRange.properties[end]).toMatchObject({
        minimum: -SOCIAL_DELTA_MAX,
        maximum: SOCIAL_DELTA_MAX,
      });
    }
  });
});

const award = (coworkerId: string, vibe: number): SocialAward => ({
  coworkerId,
  day: 0,
  minute: 0,
  source: "test",
  scores: { skill: 1, vibe, power: 0, rules: 0 },
});

describe("social capital totals (SCR-791)", () => {
  it("adds up each coworker's awards, the latest talked to first", () => {
    expect(awardTotals([award("nell", 2), award("omar", 3), award("nell", -5)])).toEqual([
      {
        coworkerId: "nell",
        scores: { skill: 2, vibe: -3, power: 0, rules: 0 },
      },
      {
        coworkerId: "omar",
        scores: { skill: 1, vibe: 3, power: 0, rules: 0 },
      },
    ]);
  });
});
