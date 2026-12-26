import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, type World } from "../../src/workweek";
import { PLAYERS } from "../../tools/difficulty/players";
import { playWeek } from "../../tools/difficulty/week";
import { toppleAndCo } from "../helpers/topple-and-co";

const DIR = "content/themed/topple-and-co/";

function sequel(): World {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "topple-and-co.world",
    {
      asset: (p) => (existsSync(DIR + p) ? new Uint8Array(readFileSync(DIR + p)) : undefined),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      scenarioId: "return-to-sender",
    },
  );
  if (!load.world) throw new Error(JSON.stringify(load.problems));
  return load.world;
}

describe("Topple & Co., Ep. 2: Return to Sender (SCR-1520)", () => {
  const world = sequel();
  const perfect = PLAYERS[0]!;

  it("can be passed every day", () => {
    const week = playWeek(world, 1, perfect);
    expect(week.days.map((d) => d.passed)).toEqual([true, true, true, true, true]);
    expect(week.lost).toBe(false);
  });

  it("opens only after Ep. 1", () => {
    expect(world.scenario?.requires).toBe("the-new-hire");
  });

  it("has its own greetings, idle chatter and work talks", () => {
    const own = world.files.dialogueBank;
    const first = toppleAndCo().files.dialogueBank;
    const said = (bank: typeof own) =>
      new Set(
        bank.linePools
          .filter((p) => p.use !== "follow-up")
          .flatMap((p) => p.lines.map((l) => l.text)),
      );
    expect([...said(own)].filter((line) => said(first).has(line))).toEqual([]);
    expect(world.files.questionBank.reputation.some((p) => p.id === "nell-visitors")).toBe(false);
    expect(toppleAndCo().files.questionBank.reputation.some((p) => p.id.startsWith("r-nell"))).toBe(
      false,
    );
  });

  it("asks every NPC three social questions", () => {
    const questions = world.files.questionBank.social;
    for (const { id } of world.files.peopleBank.people)
      expect(
        questions.filter((q) => q.personId === id),
        id,
      ).toHaveLength(3);
  });

  it("pays more for every ending than the same ending of Ep. 1", () => {
    for (const h of world.files.endings?.headlines ?? []) {
      expect(h.epMultiplier).toBeGreaterThan(1);
      expect(h.ppMultiplier).toBeGreaterThan(1);
    }
  });
});
