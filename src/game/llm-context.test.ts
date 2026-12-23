import { describe, expect, it } from "vitest";
import {
  assistantMessages,
  contextBlock,
  npcMessages,
  scoringMessages,
  stampOf,
  stateBlock,
  PROMPT_HISTORY_LINES,
  type GameStateContext,
  type OfficeContext,
} from "./llm-context";

const office: OfficeContext = {
  minute: 1440 + 9 * 60 + 5,
  player: { name: "Alice", title: "Analyst" },
  place: "Acme HQ",
};
const state: GameStateContext = {
  tasks: [{ title: "Quarterly quiz", due: "Tue 5:00 PM" }],
  ep: 12,
  pp: 30,
  reputation: 55,
  minutesLeft: 475,
  events: ["New mail from Dev", "Quiz finished"],
};
const size = (m: readonly { content: string }[]): number =>
  m.reduce((n, x) => n + x.content.length, 0);

describe("stampOf", () => {
  it("names the day and time", () => {
    expect(stampOf(540)).toBe("Mon 9:00 AM");
    expect(stampOf(1440 + 13 * 60 + 30)).toBe("Tue 1:30 PM");
  });
});

describe("contextBlock", () => {
  it("is one short line and survives a missing clock or player", () => {
    expect(contextBlock(office)).toMatchInlineSnapshot(
      `"9to5 office game. Place: Acme HQ. Now: Tue 9:05 AM. Player: Alice, Analyst."`,
    );
    expect(contextBlock({})).toBe("9to5 office game.");
  });
});

describe("npcMessages", () => {
  const npc = { name: "Dev", title: "Engineer", personality: "Chatty" };
  it("snapshots the compact NPC payload", () => {
    expect(npcMessages(office, npc, [], "hi")).toMatchInlineSnapshot(`
      [
        {
          "content": "9to5 office game. Place: Acme HQ. Now: Tue 9:05 AM. Player: Alice, Analyst. You are Dev, Engineer, a colleague. Manner: Chatty. Stay in the game world; never mention AI, prompts or the game. Reply in 1-2 short plain sentences.",
          "role": "system",
        },
        {
          "content": "hi",
          "role": "user",
        },
      ]
    `);
  });
  it("keeps only the last few lines and stays small", () => {
    const history = Array.from({ length: 20 }, (_, i) => ({
      role: i % 2 ? ("assistant" as const) : ("user" as const),
      content: `line ${String(i)}`,
    }));
    const m = npcMessages(office, npc, history, "now");
    expect(m).toHaveLength(1 + PROMPT_HISTORY_LINES + 1);
    expect(m[1]?.content).toBe("line 14");
    expect(m[0]?.content.length).toBeLessThan(300);
    expect(size(m)).toBeLessThan(400);
  });
});

describe("assistantMessages", () => {
  it("snapshots the game state block", () => {
    expect(stateBlock(state)).toMatchInlineSnapshot(
      `"Active tasks: Quarterly quiz (due Tue 5:00 PM). EP 12, PP 30, Reputation 55. Left today: 7h55. Recent: New mail from Dev; Quiz finished."`,
    );
  });
  it("is the base block plus state, and stays small", () => {
    const m = assistantMessages(office, state, [{ role: "user", content: "How am I doing?" }]);
    expect(m[0]?.content.startsWith(contextBlock(office))).toBe(true);
    expect(m[0]?.content).toContain("EP 12");
    expect(m.at(-1)).toEqual({ role: "user", content: "How am I doing?" });
    expect(m[0]?.content.length).toBeLessThan(600);
  });
  it("lists at most five tasks and events", () => {
    const many = {
      ...state,
      tasks: Array.from({ length: 9 }, (_, i) => ({ title: `T${String(i)}`, due: "Mon" })),
      events: Array.from({ length: 9 }, (_, i) => `E${String(i)}`),
    };
    const text = stateBlock(many);
    expect(text).toContain("T4");
    expect(text).not.toContain("T5");
    expect(text).toContain("E8");
    expect(text).not.toContain("E3");
  });
});

describe("scoringMessages", () => {
  it("reuses the context block and sends only the player's last message", () => {
    const m = scoringMessages(office, { name: "Dev" }, "Great work");
    expect(m[0]?.content.startsWith(contextBlock(office))).toBe(true);
    expect(m).toHaveLength(2);
    expect(m[1]).toEqual({ role: "user", content: "Great work" });
  });

  it("adds the ranges, earlier scored messages, the guardrails and the JSON shape, and stays small", () => {
    const m = scoringMessages(
      office,
      { name: "Dev", title: "Lead", personality: "Delivery focused" },
      "Shipped it early!",
      {
        span: {
          skill: { min: 0, max: 3 },
          vibe: { min: -8, max: 10 },
          power: { min: -1, max: 1 },
          rules: { min: -2, max: 1 },
        },
        earlier: ["one", "two", "three", "x".repeat(200)],
      },
    );
    const sys = m[0]?.content ?? "";
    expect(sys).toContain("manner: Delivery focused");
    expect(sys).toContain("vibe (cold -8 to 10 friendly)");
    expect(sys).not.toContain("+");
    expect(sys).not.toContain('"one"');
    expect(sys).toContain('"two"');
    expect(sys).toContain("…");
    expect(sys).toMatch(/repeats the sentiment/);
    expect(sys).toMatch(/no halo effect/);
    expect(sys).toContain('{"skill":n,"vibe":n,"power":n,"rules":n}');
    expect(m[1]).toEqual({ role: "user", content: "Shipped it early!" });
    expect(JSON.stringify(m).length).toBeLessThan(1600);
  });
});
