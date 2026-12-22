import { describe, expect, it } from "vitest";
import { avatarCards, variantCards } from "../../src/app/play/variant-cards";
import { bundledFolders, packageOf } from "../../src/app/scenarios";

describe("variant popup cards (SCR-540)", () => {
  it("says who each Full Scenario Test variant is and where they start", () => {
    const folder = bundledFolders().find((f) => f.id === "preset/full-scenario-test");
    const pkg = folder && packageOf(folder);
    if (!folder || !pkg) throw new Error("the Full Scenario Test is missing");
    const cards = variantCards(pkg, (name) => folder.files.get(name));
    expect(cards.map((c) => c.title)).toEqual(["Analyst", "Coordinator"]);
    expect(cards.map((c) => c.avatarId)).toEqual(["alice", "bob"]);
    expect(cards[0]).toMatchObject({
      title: "Analyst",
      startsIn: "Floor 1, West office 101",
      helpHours: 2,
      difficulty: "Easy",
    });
    expect(cards[0]?.start().reputation).toMatchObject({ min: 0, max: 100 });
    expect(cards[0]?.days[0]).toMatchObject({ day: "Monday", pick: "Meet 1 of these" });
    expect(cards[1]?.difficulty).toBe("Hard");
    expect(cards[1]?.goal).toContain("Keep requests moving");
    expect(avatarCards(pkg)[1]?.look).toMatchObject({ height: "tall", face: "sad" });
  });

  it("shows a variant's rating, starting values and daily objectives", () => {
    const folder = bundledFolders().find((f) => f.id === "preset/full-scenario-test");
    const pkg = folder && packageOf(folder);
    const alice = pkg?.variants[0];
    if (!folder || !pkg || !alice) throw new Error("the Full Scenario Test is missing");
    const rated = {
      ...alice,
      difficulty: "hard" as const,
      start: { reputation: 20, social: { warmth: -2 } },
      objectives: [
        {
          day: "tue" as const,
          goals: [
            { kind: "pp" as const, min: 10 },
            { kind: "reputation" as const, min: 30 },
          ],
          pick: 1,
          bonus: [{ kind: "pp" as const, min: 20, ep: 5 }],
          limits: [{ kind: "help" as const, max: 0 }],
        },
      ],
    };
    const [card] = variantCards({ ...pkg, variants: [rated] }, (name) => folder.files.get(name));
    expect(card?.difficulty).toBe("Hard");
    expect(card?.start()).toMatchObject({ reputation: { value: 20 }, social: { warmth: -2 } });
    expect(card?.start({ reputation: -30, social: { warmth: 5 } })).toMatchObject({
      reputation: { value: 0 },
      social: { warmth: 3 },
    });
    expect(card?.days).toEqual([
      {
        day: "Tuesday",
        pick: "Meet 1 of these",
        goals: ["Earn 10 PP", "End the day with Reputation 30 or more"],
        limits: ["Do not use Help"],
        bonus: ["Earn 20 PP (+5 EP)"],
      },
    ]);
  });
});
