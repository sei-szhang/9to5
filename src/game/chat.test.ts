import { describe, expect, it, vi } from "vitest";
import {
  BUBBLE_MAX_CHARS,
  BUBBLE_MS,
  ChatController,
  NO_ONE_HEARS,
  NO_ONE_IN_FRONT,
  nearestInCone,
  type ChatCone,
  replyMessages,
  truncateBubble,
  type ChatDeps,
  type ChatLlm,
  type ChatPerson,
} from "./chat";
import { THOUGHT_BUBBLE } from "../core";
import { inViewCone } from "./first-person";

const person = (id: string, roomId: string, x: number, floorId = "f1"): ChatPerson => ({
  id,
  name: id.toUpperCase(),
  personality: "Chatty",
  floorId,
  roomId,
  position: [x, 0],
});

describe("truncateBubble", () => {
  it("keeps short text and cuts long text with an ellipsis", () => {
    expect(truncateBubble("  hi   there ")).toBe("hi there");
    const cut = truncateBubble("x".repeat(200));
    expect(cut.length).toBe(BUBBLE_MAX_CHARS);
    expect(cut.endsWith("…")).toBe(true);
  });
});

/** A cone at the origin facing +x (35 degrees each side, 4 m). */
const cone = (floorId = "f1"): ChatCone => ({
  floorId,
  origin: [0, 0],
  contains: (p) => inViewCone([0, 0], 0, p),
});

describe("nearestInCone", () => {
  const people = [
    person("far", "r1", 3.5),
    person("near", "r1", 2),
    person("behind", "r1", -1),
    person("tooFar", "r1", 6),
    person("other", "r2", 1),
  ];
  it("picks the closest person in front, in the same room", () => {
    expect(nearestInCone(cone(), "r1", people)?.id).toBe("near");
  });
  it("ignores people behind, out of range, to the side, in other rooms or floors", () => {
    expect(nearestInCone(cone(), "r1", [people[2]!, people[3]!])).toBeUndefined();
    const side: ChatPerson = { ...person("side", "r1", 0), position: [1, 2] };
    expect(nearestInCone(cone(), "r1", [side])).toBeUndefined();
    expect(nearestInCone(cone(), "r2", [people[0]!])).toBeUndefined();
    expect(nearestInCone(cone("f2"), "r1", people)).toBeUndefined();
    expect(nearestInCone(cone(), undefined, people)).toBeUndefined();
  });
});

describe("replyMessages", () => {
  it("starts with who the colleague is and ends with the new line", () => {
    const m = replyMessages(person("a", "r1", 1), [], "hello");
    expect(m[0]?.role).toBe("system");
    expect(m[0]?.content).toContain("A");
    expect(m.at(-1)).toEqual({ role: "user", content: "hello" });
  });
});

function setup(llm: ChatLlm | undefined, people = [person("dev", "r1", 2)]) {
  vi.useFakeTimers();
  const speak = vi.fn<(who: string, text: string | undefined) => void>();
  const onAiMessage = vi.fn();
  const deps: ChatDeps = {
    llm,
    people,
    spot: () => ({ floorId: "f1", roomId: "r1", pos: [0, 0] }),
    cone: () => cone(),
    speak,
    onAiMessage,
    now: () => 540,
  };
  return { chat: new ChatController(deps), speak, onAiMessage };
}

describe("ChatController", () => {
  it("without an LLM nothing answers and the log says so", async () => {
    const { chat, speak, onAiMessage } = setup(undefined);
    await chat.say("anyone?");
    expect(chat.log.map((e) => [e.from, e.text])).toEqual([
      ["you", "anyone?"],
      ["system", NO_ONE_HEARS],
    ]);
    expect(speak).toHaveBeenCalledWith("player", "anyone?");
    expect(onAiMessage).not.toHaveBeenCalled();
  });

  it("the nearest person replies through the mocked LLM, with a bubble and a count", async () => {
    const send = vi.fn(() => Promise.resolve("  Morning!  "));
    const { chat, speak, onAiMessage } = setup({ available: true, send });
    await chat.say("hi");
    expect(send).toHaveBeenCalledTimes(1);
    expect(chat.log.at(-1)).toMatchObject({ from: "npc", name: "DEV", text: "Morning!" });
    expect(speak).toHaveBeenCalledWith("dev", "Morning!");
    expect(onAiMessage).toHaveBeenCalledTimes(1);
  });

  it("long text is cut in the bubble but not in the log; bubbles clear after a while", async () => {
    const { chat, speak } = setup(undefined);
    const long = "word ".repeat(40).trim();
    await chat.say(long);
    expect(chat.log[0]?.text).toBe(long);
    expect(speak.mock.calls[0]?.[1]?.length).toBe(BUBBLE_MAX_CHARS);
    vi.advanceTimersByTime(BUBBLE_MS);
    expect(speak).toHaveBeenLastCalledWith("player", undefined);
  });

  it("says so when the LLM is on but nobody is in the room, and when it fails", async () => {
    const send = vi.fn(() => Promise.resolve("x"));
    const alone = setup({ available: true, send }, []);
    await alone.chat.say("hello?");
    expect(alone.chat.log.at(-1)).toMatchObject({ from: "system", text: NO_ONE_IN_FRONT });
    expect(send).not.toHaveBeenCalled();

    const behind = setup({ available: true, send }, [person("dev", "r1", -2)]);
    await behind.chat.say("hello?");
    expect(behind.chat.log.at(-1)).toMatchObject({ from: "system", text: NO_ONE_IN_FRONT });
    expect(send).not.toHaveBeenCalled();

    const failing = setup({ available: true, send: () => Promise.reject(new Error("boom")) });
    await failing.chat.say("hi");
    expect(failing.chat.log.at(-1)?.text).toContain("boom");
    expect(failing.onAiMessage).not.toHaveBeenCalled();
  });

  it("ignores blank messages and keeps earlier lines as memory", async () => {
    const send = vi.fn((_m: readonly unknown[]) => Promise.resolve("ok"));
    const { chat } = setup({ available: true, send });
    await chat.say("   ");
    expect(chat.log).toHaveLength(0);
    await chat.say("one");
    await chat.say("two");
    expect(send.mock.calls[1]?.[0]).toHaveLength(4); // system, one, ok, two
  });

  it("stamps every line with the game time", async () => {
    const { chat } = setup({ available: true, send: () => Promise.resolve("hey") });
    await chat.say("hi");
    expect(chat.log.map((e) => e.minute)).toEqual([540, 540]);
  });
});

describe("thinking bubble (SCR-300)", () => {
  it("shows while the reply is pending, discards input to that colleague, then clears", async () => {
    let answer: (text: string) => void = () => undefined;
    const send = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          answer = resolve;
        }),
    );
    const { chat, speak } = setup({ available: true, send });
    const first = chat.say("hello");
    expect(speak).toHaveBeenLastCalledWith("dev", THOUGHT_BUBBLE);
    await chat.say("are you there?");
    expect(send).toHaveBeenCalledTimes(1);
    expect(chat.log.map((e) => e.text)).not.toContain("are you there?");
    expect(chat.log.at(-1)?.text).toBe("DEV is still thinking. Your message was not sent.");
    speak.mockClear();
    answer("Hi!");
    await first;
    expect(speak.mock.calls).toEqual([
      ["dev", undefined],
      ["dev", "Hi!"],
    ]);
    void chat.say("again");
    expect(send).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("clears when the LLM fails", async () => {
    const { chat, speak } = setup({
      available: true,
      send: () => Promise.reject(new Error("offline")),
    });
    await chat.say("hello");
    expect(speak).toHaveBeenLastCalledWith("dev", undefined);
    vi.useRealTimers();
  });
});
