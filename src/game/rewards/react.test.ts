import { afterEach, describe, expect, it, vi } from "vitest";
import { Character } from "../../render/character";
import { announceReaction, onReaction } from "./react";

afterEach(() => {
  vi.restoreAllMocks();
});

const stand = (c: Character): void => {
  c.update(0, 0, 0, 0, { state: "idle", phase: 0 }, 0);
};

describe("reactions", () => {
  it("lifts a cheering figure off the floor and sets it down again", () => {
    const clock = vi.spyOn(performance, "now").mockReturnValue(1000);
    const c = new Character(undefined, "#888888");
    c.react("cheer");
    clock.mockReturnValue(1200);
    stand(c);
    expect(c.root.position.y).toBeGreaterThan(0.1);
    clock.mockReturnValue(3000);
    stand(c);
    expect(c.root.position.y).toBe(0);
    c.dispose();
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
