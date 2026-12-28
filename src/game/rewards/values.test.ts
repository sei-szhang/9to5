import { describe, expect, it } from "vitest";
import { moves, type Points } from "./values";

const at = (over: Partial<Points> = {}): Points => ({
  day: 0,
  pp: 10,
  ep: 10,
  reputation: 50,
  social: { skill: 0, vibe: 0, power: 0, rules: 0 },
  ...over,
});

describe("moves", () => {
  it("names the bars that rose and fell", () => {
    const social = { skill: 4, vibe: -2, power: 0, rules: 0 };
    expect(moves(at(), at({ pp: 15, reputation: 45, social }))).toEqual({
      up: ["pp", "skill"],
      down: ["reputation", "vibe"],
    });
  });

  it("takes spent EP for no loss, and ignores changes too small to see", () => {
    expect(moves(at(), at({ ep: 2, reputation: 50.2 }))).toEqual({ up: [], down: [] });
  });

  it("moves nothing from one day to the next", () => {
    expect(moves(at(), at({ day: 1, pp: 30, reputation: 40 }))).toEqual({ up: [], down: [] });
  });
});
