import { describe, expect, it } from "vitest";
import { speakerNpc, talkLines } from "./meeting-talk";

const CAST = [
  { npcId: "ida", name: "Ida Kroll" },
  { npcId: "crane", name: "The Widow Crane" },
  { npcId: "ann-a", name: "Ann Lee" },
  { npcId: "ann-b", name: "Ann Poe" },
];

describe("A meeting's talk (SCR-2460)", () => {
  it("knows a speaker by the whole name or by words of it, when only one fits", () => {
    expect(speakerNpc(CAST, "Ida Kroll")).toBe("ida");
    expect(speakerNpc(CAST, "Ida")).toBe("ida");
    expect(speakerNpc(CAST, "Widow Crane")).toBe("crane");
    expect(speakerNpc(CAST, "Ann")).toBeUndefined();
    expect(speakerNpc(CAST, "The Inspector")).toBeUndefined();
  });

  it("has the first speaker who is here speak for a sender who is not", () => {
    const lines = talkLines(
      CAST,
      [
        { speaker: "Narrator", text: "A bell rings." },
        { speaker: "Ida", text: "Sit." },
      ],
      0,
      { from: "Calendar", text: "First the numbers." },
    );
    expect(lines.map((l) => l.speaker)).toEqual(["Narrator", "Ida", "Ida"]);
    expect(lines.at(-1)?.npcId).toBe("ida");
  });

  it("says the opening only before the first step", () => {
    const opening = [{ speaker: "Ida", text: "Sit." }];
    expect(talkLines(CAST, opening, 1, undefined)).toEqual([]);
    expect(talkLines(CAST, opening, 1, { from: "Ida", text: "Next." })).toHaveLength(1);
  });
});
