import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core";
import {
  addScores,
  awardTotals,
  type SocialAward,
  AI_CHAT_AWARD_FACTOR,
  askSocialQuestion,
  DEFAULT_SOCIAL_QUESTION,
  checkDocument,
  dampenHalo,
  DEFAULT_SOCIAL_RANGE,
  SOCIAL_DELTA_MAX,
  isRepeat,
  leaningsOf,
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
    const ok = '{"competence":2,"warmth":-1,"assertiveness":0,"conventionality":3}';
    expect(parseScores(ok)).toEqual({
      competence: 2,
      warmth: -1,
      assertiveness: 0,
      conventionality: 3,
    });
    expect(parseScores("```json\n" + ok + "\n```")).toEqual(parseScores(ok));
    expect(parseScores('{"competence":11,"warmth":0,"assertiveness":0,"conventionality":0}')).toBe(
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

  it("scores one AI chat per coworker per day at part of its points, ignoring neutral ones", () => {
    const run = new WorkWeekRun(files(), 7);
    const s = { competence: 3, warmth: 0, assertiveness: 4, conventionality: -2 };
    const half = { competence: 1, warmth: 0, assertiveness: 2, conventionality: -1 };
    expect(AI_CHAT_AWARD_FACTOR).toBe(0.5);
    expect(run.awardSocial(DEVON, zeroScores(), "hm")).toBeUndefined();
    expect(run.chatScoredToday(DEVON)).toBe(false);
    // Devon is a Driver: each axis is held within the type's ranges (-1..1 where it has none).
    expect(run.awardSocial(DEVON, s, "a")?.scores).toEqual(half);
    expect(run.awardSocial(DEVON, s, "b")).toBeUndefined();
    expect(run.socialCount(DEVON)).toBe(0);
    for (const day of [1, 2, 3, 4]) {
      run.advance(day, 540);
      expect(run.awardSocial(DEVON, s, `d${String(day)}`)?.day).toBe(day);
    }
    expect(run.socialTexts(DEVON)).toHaveLength(5);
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

  it("gives the scorer the people bank's leanings", () => {
    const run = new WorkWeekRun(files(), 7);
    expect(run.socialLeanings(DEVON)).toMatchObject({ assertiveness: "+6..+9" });
    expect(run.socialLeanings("sam-in-kitchen")).toEqual({ warmth: "+6..+9" });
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
    expect(a?.scores.competence).toBeLessThan(0);
    const pair = typeRanges({ id: "p", label: "P", capitals: ["warmth", "competence"] }, true);
    expect(pair?.warmth?.map((r) => Math.sign(r.max))).toEqual([1, 1, -1]);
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
    if (!sc?.competence) throw new Error("fixture has no competence ranges");
    sc.competence[0] = { min: -11, max: 1 };
    expect(checkDocument("people.json", bad, "9to5-people-bank").length).toBeGreaterThan(0);
    const two = structuredClone(bank);
    two.people[at]?.socialCapital?.competence?.pop();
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

const award = (coworkerId: string, warmth: number): SocialAward => ({
  coworkerId,
  day: 0,
  minute: 0,
  source: "test",
  scores: { competence: 1, warmth, assertiveness: 0, conventionality: 0 },
});

describe("social capital totals (SCR-791)", () => {
  it("adds up each coworker's awards, the latest talked to first", () => {
    expect(awardTotals([award("nell", 2), award("omar", 3), award("nell", -5)])).toEqual([
      {
        coworkerId: "nell",
        scores: { competence: 2, warmth: -3, assertiveness: 0, conventionality: 0 },
      },
      {
        coworkerId: "omar",
        scores: { competence: 1, warmth: 3, assertiveness: 0, conventionality: 0 },
      },
    ]);
  });
});
