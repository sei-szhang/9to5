import { describe, expect, it } from "vitest";
import { builtinBytes } from "../game";
import { bankClips, voiceBytes } from "./voice-preview";

describe("hearing a voice outside a run (SCR-1240)", () => {
  const own = bankClips("lib/audio-bank.json", { clips: [{ id: "mine", file: "a.mp3" }] }, (p) =>
    p === "lib/a.mp3" ? new Uint8Array([1]) : undefined,
  );

  it("plays the named voice, a character's or a colleague's", () => {
    expect(voiceBytes({ person: { voice: "mine" }, own }, () => 0)).toEqual(new Uint8Array([1]));
    expect(voiceBytes({ person: { personId: "a", voice: "game-hello-soft-f" } }, () => 0)).toEqual(
      builtinBytes("game-hello-soft-f"),
    );
  });

  it("uses the voice the sound layout names for a colleague without one", () => {
    const layout = {
      format: "9to5-sound-layout",
      version: 1,
      id: "s",
      buildingId: "b",
      greetings: { voices: [], people: [{ personId: "a", clipId: "mine" }] },
    } as const;
    expect(voiceBytes({ person: { personId: "a" }, own, layout }, () => 0)).toEqual(
      new Uint8Array([1]),
    );
  });
});
