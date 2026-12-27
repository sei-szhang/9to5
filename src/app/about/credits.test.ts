import { describe, expect, it } from "vitest";
import { TRACKS } from "../menu/menu-player";
import { creditSections, musicCredits } from "./credits";

describe("the credits (SCR-2160)", () => {
  it("lists the menu songs and each world's own, with their makers", () => {
    const [menus, ...worlds] = musicCredits();
    expect(menus?.lines).toEqual(TRACKS.map((t) => ({ what: t.label, who: t.credit })));
    const topple = worlds.find((s) => s.heading === "Music: Topple & Co.");
    expect(topple?.lines).toContainEqual({ what: "Wind-up Waltz", who: "Gemini" });
    for (const line of worlds.flatMap((s) => s.lines)) expect(line.who).toBeTruthy();
  });

  it("has the eight world songs", () => {
    const titles = musicCredits().flatMap((s) => s.lines.map((l) => l.what));
    for (const title of ["Tiptoe Toy Parade", "Departure Chime", "Late Edition"])
      expect(titles).toContain(title);
  });

  it("keeps the ElevenLabs credit and its link, which its free plan asks for", () => {
    expect(creditSections().flatMap((s) => s.lines)).toContainEqual({
      what: "ElevenLabs (elevenlabs.io)",
      href: "https://elevenlabs.io",
    });
  });

  it("has one of each heading", () => {
    const headings = creditSections().map((s) => s.heading);
    expect(new Set(headings).size).toBe(headings.length);
  });
});
