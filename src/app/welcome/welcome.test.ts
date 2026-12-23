import { describe, expect, it } from "vitest";
import { isStartKey, showsWelcome } from "./welcome";

const key = (k: string, mods: { ctrlKey?: boolean } = {}) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});

describe("welcome screen (SCR-1380)", () => {
  it("shows at the main menu only", () => {
    for (const hash of ["", "#/", "#/nowhere"]) expect(showsWelcome(hash)).toBe(true);
    for (const hash of ["#/play", "#/play/topple-and-co", "#/settings", "#/manual/play"])
      expect(showsWelcome(hash)).toBe(false);
  });

  it("starts on ordinary keys, not on Escape, modifiers or shortcuts", () => {
    for (const k of ["Enter", " ", "a", "Tab", "ArrowDown"]) expect(isStartKey(key(k))).toBe(true);
    for (const k of ["Escape", "Shift", "Control", "F5"]) expect(isStartKey(key(k))).toBe(false);
    expect(isStartKey(key("r", { ctrlKey: true }))).toBe(false);
  });
});
