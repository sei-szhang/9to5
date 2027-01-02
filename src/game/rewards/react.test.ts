import { describe, expect, it } from "vitest";
import { announceLeave, announceReaction, onLeave, onReaction } from "./react";

describe("reactions", () => {
  it("claps or facepalms as Reputation rose or fell in the conversation", () => {
    const heard: string[] = [];
    const off = onLeave((id, emote) => heard.push(`${id} ${emote}`));
    announceLeave("a", 3);
    announceLeave("b", -1);
    announceLeave("c", 0);
    off();
    announceLeave("d", 3);
    expect(heard).toEqual(["a clap", "b facepalm"]);
  });

  it("tells listeners until they leave", () => {
    const heard: string[] = [];
    const off = onReaction((id, kind) => heard.push(`${id} ${kind}`));
    announceReaction("a", "slump");
    off();
    announceReaction("a", "cheer");
    expect(heard).toEqual(["a slump"]);
  });
});
