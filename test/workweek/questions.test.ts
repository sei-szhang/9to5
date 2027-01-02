import { describe, expect, it } from "vitest";
import { questionSeconds } from "../../src/workweek";
import { demoWorld } from "../helpers/demo-world";
import { Playtest } from "../helpers/playtest";

describe("question timers (SCR-1540)", () => {
  const words = (n: number): string => Array.from({ length: n }, () => "word").join(" ");

  it("takes a question's own time", () => {
    expect(questionSeconds({ seconds: 7, question: words(100), answers: [] })).toBe(7);
  });

  it("gives more time the more there is to read, within bounds", () => {
    const time = (n: number): number => questionSeconds({ question: words(n), answers: ["a b c"] });
    expect(time(1)).toBe(15);
    expect(time(37)).toBe(26);
    expect(time(500)).toBe(60);
  });
});

describe("help and running out of time (SCR-1541)", () => {
  it("picks one of the open answers when the time is up", () => {
    const g = new Playtest(demoWorld());
    expect(["a", "b"]).toContain(g.run.timeoutChoice("test", ["a", "b"]));
  });

  it("offers help on a work talk only while it can still do something", () => {
    const g = new Playtest(demoWorld());
    const id = g.run.files.setup.npcPlacements.find((c) => g.run.view(c.id)?.prompt)?.id;
    expect(g.run.canHelpPrompt(id ?? "")).toBe(true);
    g.run.helpPrompt(id ?? "");
    expect(g.run.canHelpPrompt(id ?? "")).toBe(false);
    expect(g.run.help.recharge).toEqual([g.run.helpCooldownMinutes]);
  });
});
