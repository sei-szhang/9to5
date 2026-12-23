import { describe, expect, it } from "vitest";
import { parsePeopleDoc, withSound } from "./people-doc";

const text = JSON.stringify({
  format: "9to5-people-bank",
  people: [{ id: "a", person: { top: "dress", voice: "game-hello-low" } }, { id: "b" }],
});

describe("the People view's changes (SCR-1241)", () => {
  it("sets one person's gender and voice and keeps the rest", () => {
    const doc = parsePeopleDoc(text);
    if (!doc) throw new Error("no people");
    const next = parsePeopleDoc(withSound(doc, 0, { gender: "female", voice: undefined }));
    expect(next?.people[0]?.person).toEqual({
      top: "dress",
      voice: "game-hello-low",
      gender: "female",
    });
    expect(next?.people[1]).toEqual({ id: "b" });
  });

  it("shows nothing for a file that lists no people", () => {
    expect(parsePeopleDoc("{")).toBeUndefined();
    expect(parsePeopleDoc("{}")).toBeUndefined();
  });
});
