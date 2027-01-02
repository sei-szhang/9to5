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
  isRepeat,
  parseScores,
  socialQuestionsFor,
  SOCIAL_AWARD_CAP,
  SOCIAL_AXES,
  chatSpan,
  drawStakes,
  hintedStakes,
  SOCIAL_DELTA_MAX,
  rollSocial,
  socialOdds,
  WorkWeekRun,
  zeroScores,
} from "../../src/workweek";
import { demoWorld } from "../helpers/demo-world";

const DEVON = "devon-at-office";
const files = () => demoWorld().files;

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

  it("gives the person's color more of a good answer's odds than a poor one's", () => {
    const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
    expect(socialOdds(["vibe"], "good", 0)).toEqual({ skill: 10, vibe: 70, power: 10, rules: 10 });
    expect(socialOdds(["vibe"], "okay", 0)).toEqual({ skill: 18, vibe: 46, power: 18, rules: 18 });
    expect(socialOdds(["vibe"], "poor", 0)).toEqual({ skill: 27, vibe: 19, power: 27, rules: 27 });
    // A pair shares the person's part; no color leans nowhere.
    const pair = socialOdds(["skill", "vibe"], "good", 0);
    expect(pair).toEqual({ skill: 35, vibe: 35, power: 15, rules: 15 });
    const even = { skill: 25, vibe: 25, power: 25, rules: 25 };
    expect(socialOdds([], "good", 3)).toEqual(even);
    for (const jitter of [-5, 0, 5])
      for (const result of ["good", "okay", "poor"] as const)
        for (const colors of [["vibe"], ["skill", "rules"]] as const)
          expect(sum(socialOdds(colors, result, jitter))).toBe(100);
  });

  it("puts a gain or loss from -10 to 10, never 0, on each answer (SCR-1940)", () => {
    const rng = new Rng(3);
    const seen = new Set<number>();
    let allLose = 0;
    for (let i = 0; i < 2000; i += 1) {
      const stakes = drawStakes(rng);
      expect(stakes).toHaveLength(3);
      stakes.forEach((n) => seen.add(n));
      if (stakes.every((n) => n < 0)) allLose += 1;
    }
    expect([...seen].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 2 * SOCIAL_DELTA_MAX + 1 }, (_, i) => i - SOCIAL_DELTA_MAX).filter(
        (n) => n !== 0,
      ),
    );
    // Fully random: now and then every answer can only lose.
    expect(allLose).toBeGreaterThan(0);
  });

  it("turns the biggest loss into a gain on a hint", () => {
    expect(hintedStakes([3, -8, -2])).toEqual([3, 8, -2]);
    expect(hintedStakes([1, 2, 3])).toEqual([1, 2, 3]);
  });

  it("lands on one color as often as its odds say, and only that one moves, by the stake", () => {
    const rng = new Rng(1);
    const odds = socialOdds(["power"], "good", 0);
    let own = 0;
    for (let i = 0; i < 2000; i += 1) {
      const { landed, scores } = rollSocial(odds, -4, rng);
      own += landed === "power" ? 1 : 0;
      expect(scores[landed]).toBe(-4);
      for (const a of SOCIAL_AXES) if (a !== landed) expect(scores[a]).toBe(0);
    }
    expect(own / 2000).toBeGreaterThan(0.65);
    expect(own / 2000).toBeLessThan(0.75);
  });

  it("lets an AI chat move the person's color furthest", () => {
    const span = chatSpan({ id: "h", label: "Host", capital: "vibe" });
    expect(span.vibe).toEqual({ min: -6, max: 10 });
    expect(span.skill).toEqual({ min: -1, max: 1 });
    expect(chatSpan(undefined).vibe).toEqual({ min: -1, max: 1 });
    expect(chatSpan({ id: "r", label: "Regular", capitals: [] }).rules).toEqual({
      min: -2,
      max: 4,
    });
  });
});

describe("Social capital in a run", () => {
  it("asks seeded questions; each answer rolls a color by its odds and moves it by its stake, then stops", () => {
    const run = new WorkWeekRun(files(), 7);
    const awards = Array.from({ length: SOCIAL_AWARD_CAP }, (_, i) => {
      const asked = run.socialQuestion(DEVON);
      expect(asked?.landsAs.slice().sort()).toEqual(["good", "okay", "poor"]);
      const odds = run.socialAnswerOdds(DEVON)?.[i];
      const stake = run.socialAnswerStakes(DEVON)?.[i];
      // What the dialog shows before it counts is what counts.
      const rolled = run.rollSocialAnswer(DEVON, i);
      const a = run.testSocial(DEVON, i);
      expect(a).toEqual(rolled);
      expect(a?.source).toBe("test");
      expect(a?.question).toEqual({
        id: asked?.question.id,
        answerId: asked?.question.answers[i]?.id,
      });
      expect(a?.odds).toEqual(odds);
      for (const axis of SOCIAL_AXES)
        if (axis === a?.landed) expect(a.scores[axis]).toBe(stake);
        else expect(a?.scores[axis]).toBe(0);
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

  it("maps good, okay and poor to the answers differently for other seeds", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed += 1) {
      const asked = new WorkWeekRun(files(), seed).socialQuestion(DEVON);
      seen.add(String(asked?.landsAs));
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it("scores one AI chat per NPC per day within their span, ignoring neutral ones", () => {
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

  it("lets an answer say how it lands (SCR-800)", () => {
    const base = q("q1");
    const results = ["poor", "good", "okay"] as const;
    const named = { ...base, answers: base.answers.map((a, i) => ({ ...a, result: results[i]! })) };
    for (let seed = 1; seed < 9; seed += 1)
      expect(askSocialQuestion([named], 0, new Rng(seed), new Rng(seed)).landsAs).toEqual(results);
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

  it("shows the reply, and a hint turns the biggest loss into a gain", () => {
    const mira = "mira-at-office";
    // The first run whose question has a loss to turn.
    const run = [...Array(20).keys()]
      .map((seed) => new WorkWeekRun(files(), seed))
      .find((r) => r.canHelpSocial(mira))!;
    const asked = run.socialQuestion(mira)!.question;
    expect(asked.personId).toBe("mira");
    const before = run.socialAnswerStakes(mira)!;
    const odds = run.socialAnswerOdds(mira);
    expect(run.helpSocial(mira)).toBe(true);
    expect(run.helpSocial(mira)).toBe(false);
    expect(run.socialAnswerStakes(mira)).toEqual(hintedStakes(before));
    expect(run.socialAnswerOdds(mira)).toEqual(odds);
    const poor = asked.answers.find((x) => x.result === "poor");
    run.testSocial(mira, asked.answers.indexOf(poor!));
    expect(run.socialReply(mira)).toBe(poor?.reply);
    expect(run.socialReply(DEVON)).toBeUndefined();
  });

  it("maps answers to a permutation of good, okay and poor, seeded", () => {
    const a = askSocialQuestion([q("q1")], 0, new Rng(1), new Rng(9));
    expect(a.landsAs.slice().sort()).toEqual(["good", "okay", "poor"]);
    expect(askSocialQuestion([q("q1")], 0, new Rng(1), new Rng(9)).landsAs).toEqual(a.landsAs);
  });

  it("checks the bank schema: exactly three answers", () => {
    const bank = JSON.parse(
      readFileSync("content/tutorial/full-world-test/lib/question-bank.json", "utf8"),
    ) as { social: { answers: unknown[] }[] };
    expect(checkDocument("q.json", bank, "9to5-question-bank")).toEqual([]);
    const bad = structuredClone(bank);
    bad.social[0]?.answers.pop();
    expect(checkDocument("q.json", bad, "9to5-question-bank").length).toBeGreaterThan(0);
  });
});

const award = (npcId: string, vibe: number): SocialAward => ({
  npcId,
  day: 0,
  minute: 0,
  source: "test",
  scores: { skill: 1, vibe, power: 0, rules: 0 },
});

describe("social capital totals (SCR-791)", () => {
  it("adds up each NPC's awards, the latest talked to first", () => {
    expect(awardTotals([award("nell", 2), award("omar", 3), award("nell", -5)])).toEqual([
      {
        npcId: "nell",
        scores: { skill: 2, vibe: -3, power: 0, rules: 0 },
      },
      {
        npcId: "omar",
        scores: { skill: 1, vibe: 3, power: 0, rules: 0 },
      },
    ]);
  });
});
