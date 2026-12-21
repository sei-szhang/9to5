import { describe, expect, it, vi } from "vitest";
import type { LlmMessage } from "../../src/core";
import { aiContext, askAssistant, type AiLine } from "../../src/game/ai-chat";
import { ChatController, type ChatPerson } from "../../src/game/chat";
import { inViewCone } from "../../src/game/first-person";
import { EventLog } from "../../src/game/events";
import { HOW_AM_I_DOING, stampOf } from "../../src/game/llm-context";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 30_000 });

const FLOOR = "f1-floor";
const ROOM = "f1-kitchen";

describe("AI Chat grounded in game state (round-3 items 18 and 19)", () => {
  it("stamps both sides with the in-game day and time and sends the game state", async () => {
    const g = new Playtest(demoScenario("alice"));
    g.skipTo(1, 9 * 60 + 5);
    const events = new EventLog(() => g.run.now);
    events.add("info", "Test event");
    let lines: AiLine[] = [];
    const seen: LlmMessage[][] = [];
    await askAssistant({
      lines,
      text: HOW_AM_I_DOING,
      context: () => aiContext(demoScenario("alice"), g.run, events),
      fallbackSystem: "x",
      send: (m) => {
        seen.push([...m]);
        return Promise.resolve("Doing fine.");
      },
      onLines: (l) => {
        lines = l;
      },
    });
    expect(lines.map((l) => l.role)).toEqual(["user", "assistant"]);
    expect(lines.map((l) => l.minute)).toEqual([g.run.now, g.run.now]);
    expect(stampOf(lines[0]?.minute ?? 0)).toBe("Tue 9:05 AM");
    const system = seen[0]?.[0]?.content ?? "";
    expect(system).toContain("Now: Tue 9:05 AM");
    expect(system).toContain("Player: Alice");
    expect(system).toContain("EP 0, PP 0, Reputation");
    expect(system).toContain("Recent: Test event");
    expect(seen[0]?.at(-1)).toEqual({ role: "user", content: HOW_AM_I_DOING });
  });

  it("sends active tasks and an NPC reply carries the world context", async () => {
    const g = new Playtest(demoScenario("alice"));
    g.skipTo(0, 9 * 60 + 30);
    const ctx = aiContext(demoScenario("alice"), g.run, new EventLog(() => g.run.now));
    expect(ctx.state.tasks).toEqual([]);
    expect(g.walkToRoom(FLOOR, ROOM)).toBe(true);
    const pos = g.position();
    const person: ChatPerson = {
      id: "npc",
      name: "Dev",
      title: "Engineer",
      personality: "Chatty",
      floorId: g.floorId(),
      roomId: ROOM,
      position: [pos[0] + 1, pos[1]],
    };
    const send = vi.fn((_m: readonly LlmMessage[]) => Promise.resolve("Morning."));
    const chat = new ChatController({
      llm: { available: true, send },
      people: [person],
      spot: () => ({ floorId: g.floorId(), roomId: ROOM, pos: g.position() }),
      cone: () => ({
        floorId: g.floorId(),
        origin: g.position(),
        contains: (p) => inViewCone(g.position(), 0, p),
      }),
      speak: () => undefined,
      onAiMessage: () => undefined,
      now: () => g.run.now,
      world: () => ctx.world,
    });
    await chat.say("hello");
    const system = send.mock.calls[0]?.[0][0]?.content ?? "";
    expect(system).toContain("Now: Mon 9:30 AM");
    expect(system).toContain("Player: Alice");
    expect(system).toContain("You are Dev, Engineer");
    expect(chat.log.at(-1)).toMatchObject({ from: "npc", text: "Morning." });
  });
});
