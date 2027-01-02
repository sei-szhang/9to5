import { afterEach, describe, expect, it, vi } from "vitest";
import { playUiSound } from "./ui-sound";

const on = { muted: false, music: 1, effects: 0.4, voices: 1 };

function fakeAudio(): { src: string; volume: number }[] {
  const made: { src: string; volume: number }[] = [];
  vi.stubGlobal(
    "Audio",
    class {
      volume = 1;
      constructor(readonly src: string) {
        made.push(this);
      }
      play(): Promise<void> {
        return Promise.reject(new Error("blocked"));
      }
    },
  );
  return made;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a perk's sound (SCR-2610)", () => {
  it("has one of its own for each change, at the effects volume", () => {
    const made = fakeAudio();
    for (const name of ["perk-enable", "perk-disable", "perk-equip", "perk-unequip"] as const)
      playUiSound(name, on);
    expect(new Set(made.map((a) => a.src)).size).toBe(4);
    expect(made.map((a) => a.volume)).toEqual([0.4, 0.4, 0.4, 0.4]);
  });

  it("is silent when sound is muted or effects are at zero", () => {
    const made = fakeAudio();
    playUiSound("perk-equip", { ...on, muted: true });
    playUiSound("perk-equip", { ...on, effects: 0 });
    expect(made).toEqual([]);
  });
});
