import { describe, expect, it, vi } from "vitest";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 30_000 });

const MON = 0;

/** The roll uses the run seed, so one fixed run answers one choice the same way every time. */
describe("Risky reputation answers (round-3 item 32, #96)", () => {
  it("shows three lettered choices with both outcomes, rolls once and changes Reputation", () => {
    const g = new Playtest(demoScenario());
    g.skipTo(MON, 11 * 60 + 30);
    expect(g.walkToCoworker("devon-at-office")).toBe(true);
    const view = g.talkTo("devon-at-office");
    const prompt = view?.prompt;
    expect(prompt?.choices).toHaveLength(3);
    for (const c of prompt?.choices ?? []) {
      expect(c.reward.reputation).toBeGreaterThan(0);
      expect(c.penalty.reputation).toBeLessThan(0);
      expect(c.reward.percent + c.penalty.percent).toBe(100);
      expect(view?.promptOdds[c.id]).toBe(c.reward.percent);
    }
    const before = g.run.reputation;
    const reply = g.run.answerPrompt("devon-at-office", "safe");
    const choice = prompt?.choices.find((c) => c.id === "safe");
    expect(reply?.delta).toBe(reply?.won ? choice?.reward.reputation : choice?.penalty.reputation);
    expect(g.run.reputation).toBe(before + (reply?.delta ?? 0));
    // The answered prompt is retired: no second answer today.
    expect(g.run.answerPrompt("devon-at-office", "safe")).toBeUndefined();
  });

  it("tells the player when more of a coworker's talk is locked behind Reputation", () => {
    const g = new Playtest(demoScenario());
    g.skipTo(MON, 11 * 60 + 30);
    g.walkToCoworker("devon-at-office");
    const hint = g.talkTo("devon-at-office")?.gateHint;
    // Devon's Tuesday task needs Reputation 55 or more; the player starts at 50.
    expect(hint).toContain("task offer");
    expect(hint).toContain("55");
  });
});
