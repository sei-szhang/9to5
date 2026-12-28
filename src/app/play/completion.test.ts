import { describe, expect, it } from "vitest";
import { emptyProgress, type BestScore, type WorldProgress } from "../worlds";
import { maxPpOf, scenarioCompletion, worldCompletion } from "./completion";

const best = (pp: number): BestScore => ({ pp, at: "2026-12-26T10:00:00Z", day: 5 });
const maxes = new Map([
  ["a", 200],
  ["b", 100],
]);
const played = (scores: Record<string, number>): WorldProgress => ({
  ...emptyProgress(),
  best: Object.fromEntries(Object.entries(scores).map(([id, pp]) => [id, best(pp)])),
});

describe("Completion", () => {
  it("is the best PP over the max, rounded down and capped at 100", () => {
    expect(scenarioCompletion(undefined, 200)).toBe(0);
    expect(scenarioCompletion(best(199), 200)).toBe(99);
    expect(scenarioCompletion(best(250), 200)).toBe(100);
    expect(scenarioCompletion(best(-5), 200)).toBe(0);
    expect(scenarioCompletion(best(5), undefined)).toBeUndefined();
    expect(scenarioCompletion(best(5), 0)).toBeUndefined();
  });

  it("caps each scenario before adding up, and counts unplayed ones as nothing", () => {
    expect(worldCompletion(maxes, played({}))).toBe(0);
    expect(worldCompletion(maxes, played({ a: 500 }))).toBe(66);
    expect(worldCompletion(maxes, played({ a: 200, b: 100 }))).toBe(100);
    expect(worldCompletion(new Map(), played({}))).toBeUndefined();
  });

  it("has a max for every scenario of every built-in world", () => {
    // Launch Week: every task's and epic's PP plus the starting Reputation, times the best ending.
    expect([...maxPpOf("preset/topple-and-co").keys()]).toEqual([
      "the-new-hire",
      "return-to-sender",
      "secret-send-off",
    ]);
    for (const max of maxPpOf("preset/topple-and-co").values()) expect(max).toBeGreaterThan(500);
    // A Challenge pays by the right answer only: one question from each of its 36 people.
    for (const id of ["video-game-trivia", "sports-1", "cinema-1", "culinary-1"])
      expect([...maxPpOf(`preset/${id}`).values()], id).toEqual([36, 36]);
  });
});
