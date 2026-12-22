import { describe, expect, it } from "vitest";
import { variantCards } from "../../src/app/play/variant-cards";
import { bundledFolders, packageOf } from "../../src/app/scenarios";

describe("variant popup cards (SCR-540)", () => {
  it("says who each Full Scenario Test variant is and where they start", () => {
    const folder = bundledFolders().find((f) => f.id === "preset/full-scenario-test");
    const pkg = folder && packageOf(folder);
    if (!folder || !pkg) throw new Error("the Full Scenario Test is missing");
    const cards = variantCards(pkg, folder.files.get(pkg.blueprint));
    expect(cards.map((c) => c.name)).toEqual(["Alice", "Bob"]);
    expect(cards[0]).toMatchObject({
      title: "Analyst",
      startsIn: "Floor 1, West office 101",
      helpHours: 2,
    });
    expect(cards[1]?.goal).toContain("Keep requests moving");
    expect(cards[1]?.look).toMatchObject({ height: "tall", face: "sad" });
  });
});
