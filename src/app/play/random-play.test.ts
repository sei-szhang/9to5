import { describe, expect, it } from "vitest";
import type { WorldSummary } from "../worlds";
import { pickRandomPlay } from "./random-play";

const row = (id: string, scenarios: string[]): WorldSummary =>
  ({ id, scenarios: scenarios.map((v) => ({ id: v, name: v })) }) as unknown as WorldSummary;

describe("Random play", () => {
  it("picks a world that has scenarios and one of its scenarios", () => {
    const rows = [row("plan-only", []), row("a", ["x", "y"]), row("b", ["z"])];
    expect(pickRandomPlay(rows, () => 0)).toEqual({ row: rows[1], scenario: "x" });
    expect(pickRandomPlay(rows, () => 0.99)).toEqual({ row: rows[2], scenario: "z" });
  });
  it("gives nothing when no world can run", () => {
    expect(pickRandomPlay([row("plan-only", [])], () => 0)).toBeUndefined();
  });
});
