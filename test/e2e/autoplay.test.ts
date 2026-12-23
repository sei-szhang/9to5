import { describe, expect, it } from "vitest";
import { toppleAndCo } from "../helpers/topple-and-co";
import { testWorld } from "../helpers/test-world";
import { autoPlay } from "../helpers/autoplay";

const ALL_DAYS = [true, true, true, true, true];

describe("auto play", () => {
  for (const character of ["juno", "milo", "amara", "kit"])
    it(`passes every day of Topple & Co. as ${character}`, () => {
      const r = autoPlay(toppleAndCo(character));
      expect(r.passed).toEqual(ALL_DAYS);
    });

  it("leaves out work that no objective needs", () => {
    const { g } = autoPlay(toppleAndCo());
    const done = [...g.run.attempts.values()]
      .filter((a) => a.status === "completed")
      .map((a) => a.offer.task.id);
    // Friday's goals and a bonus task are done; errands and newsletters are not.
    expect(done).toEqual(expect.arrayContaining(["cut-the-ribbon", "placemat", "surprise-card"]));
    for (const id of ["tea-run", "good-pen", "party-cake", "times-fri"])
      expect(done).not.toContain(id);
  });

  it("passes days that ask for points, a task or an epic in the test world", () => {
    const r = autoPlay(testWorld("test-objectives", "nia"));
    expect(r.passed).toEqual(ALL_DAYS);
  });

  it("never plays the games of objects, which no objective asks for", () => {
    const { g } = autoPlay(testWorld("test-object-games"));
    expect([...(g.run.snapshot().objectGames?.keys() ?? [])]).toEqual([]);
  });
});
