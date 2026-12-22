import { describe, expect, it } from "vitest";
import { awardTotals, type SocialAward } from "./social";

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
