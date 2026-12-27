import { describe, expect, it } from "vitest";
import { stopWithin } from "../../src/game/SocialStrip";
import { demoWorld } from "../helpers/demo-world";
import { Playtest } from "../helpers/playtest";

describe("Reputation slider (SCR-2240)", () => {
  it("stops inside the part rolled, off its edges", () => {
    for (const spot of [0, 0.5, 1]) {
      expect(stopWithin(0, 70, spot)).toBeGreaterThan(0);
      expect(stopWithin(0, 70, spot)).toBeLessThan(70);
      expect(stopWithin(70, 30, spot)).toBeGreaterThan(70);
      expect(stopWithin(70, 30, spot)).toBeLessThan(100);
    }
  });

  it("rolls a work talk without applying it, as the answer then does", () => {
    const g = new Playtest(demoWorld());
    g.walkToNpc("devon-at-office");
    const choice = g.run.view("devon-at-office")?.prompt?.choices[0]?.id ?? "";
    const before = g.run.reputation;
    const rolled = g.run.rollPrompt("devon-at-office", choice);
    expect(g.run.reputation).toBe(before);
    const reply = g.run.answerPrompt("devon-at-office", choice);
    expect(reply).toMatchObject({ won: rolled?.won, percent: rolled?.percent });
  });
});
