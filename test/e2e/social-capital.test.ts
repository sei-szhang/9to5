import { describe, expect, it, vi } from "vitest";
import { ChatController, runSocial, type ChatPerson } from "../../src/game/chat";
import { barFraction } from "../../src/game/StatBar";
import { coworkerBadges } from "../../src/game/WorkWeekLayer";
import { SOCIAL_AXES, SOCIAL_MAX, SOCIAL_MIN, zeroScores } from "../../src/workweek";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

const DEVON = "devon-at-office";

/** A chat whose cone holds every coworker in the player's room, answered by `send`. */
function chatFor(g: Playtest, send: (m: readonly { content: string }[]) => Promise<string>) {
  const people: ChatPerson[] = g.scene.decor.coworkers.map((c) => ({
    id: c.id,
    name: c.name,
    title: c.title,
    personality: c.personality.label,
    floorId: c.floorId,
    roomId: c.roomId,
    position: c.position,
  }));
  return new ChatController({
    llm: { available: true, send },
    people,
    spot: () => ({ floorId: g.floorId(), roomId: g.roomId(), pos: g.position() }),
    cone: () => ({ floorId: g.floorId(), origin: g.position(), contains: () => true }),
    speak: () => undefined,
    onAiMessage: () => {
      g.run.countAiMessage();
    },
    social: runSocial(g.run),
    setTimer: () => 0,
    clearTimer: () => undefined,
  });
}

describe("Social capital (round-3 item 37)", () => {
  it("Test social interaction answers three questions offline, then stops", () => {
    const g = new Playtest(demoScenario());
    expect(g.walkToCoworker(DEVON)).toBe(true);
    expect(g.talkTo(DEVON)).toBeDefined();
    expect(coworkerBadges(g.run).get(DEVON)?.social).toBe(0);

    const total = zeroScores();
    for (let i = 1; i <= 3; i += 1) {
      const asked = g.run.socialQuestion(DEVON);
      expect(asked?.question.answers).toHaveLength(3);
      const a = g.run.testSocial(DEVON, i % 3);
      expect(a?.question?.id).toBe(asked?.question.id);
      expect(a).toBeDefined();
      for (const axis of SOCIAL_AXES) total[axis] += a?.scores[axis] ?? 0;
      expect(coworkerBadges(g.run).get(DEVON)?.social).toBe(i);
    }
    expect(g.run.socialQuestion(DEVON)).toBeUndefined();
    expect(g.run.testSocial(DEVON, 0)).toBeUndefined();
    expect(g.run.aiMessages).toBe(0);
    expect(coworkerBadges(g.run).get(DEVON)?.social).toBe(3);
    expect(coworkerBadges(g.run).get("mira-at-office")?.social).toBe(0);
    expect(g.run.social).toEqual(total);
    // Every award that moved an axis is also a notification (SCR-304).
    expect(g.notifications.filter((n) => n.text.startsWith("Social capital with"))).toHaveLength(3);
    // The HUD bar marker sits where the value is on -100..100.
    for (const axis of SOCIAL_AXES) {
      expect(barFraction(g.run.social[axis], SOCIAL_MIN, SOCIAL_MAX)).toBeCloseTo(
        (total[axis] + 100) / 200,
      );
    }
    // Going back to a morning of the run keeps the totals and the cap.
    const save = structuredClone(g.run.snapshot());
    const g2 = new Playtest(demoScenario());
    g2.run.restore(save);
    expect(g2.run.social).toEqual(total);
    expect(g2.run.testSocial(DEVON, 0)).toBeUndefined();
  });

  it("scores a chat message with a stubbed LLM, once a day at half points and skips repeats", async () => {
    const g = new Playtest(demoScenario());
    expect(g.walkToCoworker(DEVON)).toBe(true);
    const prompts: string[] = [];
    const send = vi.fn((m: readonly { content: string }[]) => {
      const sys = m[0]?.content ?? "";
      prompts.push(sys);
      if (sys.includes("Reply with JSON only")) {
        return Promise.resolve(
          '{"competence":2,"warmth":1,"assertiveness":-1,"conventionality":0}',
        );
      }
      return Promise.resolve("Sounds good.");
    });
    const chat = chatFor(g, send);

    await chat.say("I finished the deployment checklist ahead of schedule.");
    expect(send).toHaveBeenCalledTimes(2);
    // Both the reply and the scoring call count towards AI usage (SCR-160).
    expect(g.run.aiMessages).toBe(2);
    const scorer = prompts[1] ?? "";
    expect(scorer).toContain("Devon");
    expect(scorer).toContain("Leanings:");
    // Devon's ranges bound the score (no assertiveness loss), then half counts (SCR-671).
    expect(g.run.social).toEqual({
      competence: 1,
      warmth: 1,
      assertiveness: 0,
      conventionality: 0,
    });
    expect(chat.log.at(-1)?.text).toMatch(/noticed: Competence \+1, Warmth \+1\./);

    // One blue circle over Devon's head for today's chat, no question circles (SCR-672).
    expect(coworkerBadges(g.run).get(DEVON)).toMatchObject({ chat: true, social: 0 });
    expect(coworkerBadges(g.run).get("mira-at-office")?.chat).toBe(false);

    // Today's chat has counted: Devon still replies, but the scorer is not asked.
    await chat.say("Could you review my test plan before lunch?");
    expect(send).toHaveBeenCalledTimes(3);
    expect(g.run.aiMessages).toBe(3);

    // The offline questions stay beside the chat, counted apart.
    expect(g.run.testSocial(DEVON, 0)?.source).toBe("test");
    expect(coworkerBadges(g.run).get(DEVON)?.social).toBe(1);

    // Next day a repeat is still not scored, a new message is.
    g.run.advance(1, 540);
    expect(coworkerBadges(g.run).get(DEVON)).toMatchObject({ chat: false, social: 1 });
    await chat.say("I finished the deployment checklist ahead of schedule!");
    expect(send).toHaveBeenCalledTimes(4);
    await chat.say("I disagree with skipping the security review.");
    expect(prompts.at(-1)).toContain("Already scored from the player");
    expect(g.run.socialAwards.filter((a) => a.source === "llm")).toHaveLength(2);
  });

  it("awards nothing when the scorer's reply is not valid JSON", async () => {
    const g = new Playtest(demoScenario());
    expect(g.walkToCoworker(DEVON)).toBe(true);
    const chat = chatFor(g, (m) =>
      Promise.resolve(
        (m[0]?.content ?? "").includes("Reply with JSON only") ? "competence: high" : "Hi.",
      ),
    );
    await chat.say("Morning! Ready for standup?");
    expect(g.run.socialCount(DEVON)).toBe(0);
    expect(g.run.social).toEqual(zeroScores());
  });
});
