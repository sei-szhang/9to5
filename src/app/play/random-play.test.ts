import { describe, expect, it } from "vitest";
import type { ScenarioSummary } from "../scenarios";
import { pickRandomPlay } from "./random-play";

const row = (id: string, variants: string[]): ScenarioSummary =>
  ({ id, variants: variants.map((v) => ({ id: v, name: v })) }) as unknown as ScenarioSummary;

describe("Random play", () => {
  it("picks a scenario that has variants and one of its variants", () => {
    const rows = [row("plan-only", []), row("a", ["x", "y"]), row("b", ["z"])];
    expect(pickRandomPlay(rows, () => 0)).toEqual({ row: rows[1], variant: "x" });
    expect(pickRandomPlay(rows, () => 0.99)).toEqual({ row: rows[2], variant: "z" });
  });
  it("gives nothing when no scenario can run", () => {
    expect(pickRandomPlay([row("plan-only", [])], () => 0)).toBeUndefined();
  });
});
