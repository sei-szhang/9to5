import { describe, expect, it } from "vitest";
import { characterCards, scenarioCards } from "../../src/app/play/scenario-cards";
import { bundledFolders, packageOf } from "../../src/app/worlds";

describe("scenario popup cards (SCR-540)", () => {
  it("says who each Full World Test scenario is and where they start", () => {
    const folder = bundledFolders().find((f) => f.id === "preset/full-world-test");
    const pkg = folder && packageOf(folder);
    if (!folder || !pkg) throw new Error("the Full World Test is missing");
    const cards = scenarioCards(pkg, (name) => folder.files.get(name));
    expect(cards.map((c) => c.title)).toEqual(["Ep. 1: The Analyst", "Coordinator"]);
    expect(cards.map((c) => c.characterId)).toEqual(["alice", "bob"]);
    expect(cards[0]).toMatchObject({
      title: "Ep. 1: The Analyst",
      startsIn: "Floor 1, 101 · West Office",
      difficulty: "Easy",
    });
    expect(cards[0]?.start().reputation).toMatchObject({ min: 0, max: 100 });
    expect(cards[0]?.days()[0]).toMatchObject({ day: "Monday", pick: "Meet 1 of these" });
    expect(cards[1]?.difficulty).toBe("Hard");
    expect(cards[1]?.goal).toContain("Keep requests moving");
    expect(characterCards(pkg)[1]?.look).toMatchObject({ height: "tall", hair: false });
  });

  it("shows a scenario's rating, starting values and daily objectives", () => {
    const folder = bundledFolders().find((f) => f.id === "preset/full-world-test");
    const pkg = folder && packageOf(folder);
    const alice = pkg?.scenarios[0];
    if (!folder || !pkg || !alice) throw new Error("the Full World Test is missing");
    const rated = {
      ...alice,
      difficulty: "hard" as const,
      start: { reputation: 20, social: { vibe: -2 } },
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
    const [card] = scenarioCards({ ...pkg, scenarios: [rated] }, (name) => folder.files.get(name));
    expect(card?.difficulty).toBe("Hard");
    expect(card?.start()).toMatchObject({ reputation: { value: 20 }, social: { vibe: -2 } });
    expect(card?.start({ reputation: -30, social: { vibe: 5 } })).toMatchObject({
      reputation: { value: 0 },
      social: { vibe: 3 },
    });
    const [day] = card?.days() ?? [];
    expect(day).toMatchObject({ day: "Tuesday", pick: "Meet 1 of these" });
    expect(day?.goals.map((g) => g.meter)).toMatchObject([
      { label: "PP gain needed", value: 0, target: 10 },
      { label: "Reputation", value: 20, target: 30 },
    ]);
    expect(day?.limits[0]?.meter).toMatchObject({ label: "Hints used", target: 0, atMost: true });
    expect(day?.bonus[0]).toMatchObject({ ep: 5, meter: { target: 20 } });
    // The character's start moves where the bars stand.
    expect(card?.days({ reputation: 5 })[0]?.goals[1]?.meter.value).toBe(25);
  });
});
