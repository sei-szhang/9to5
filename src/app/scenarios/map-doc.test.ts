import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FORMATS } from "./formats";

const doc = readFileSync("docs/scenario-map.md", "utf8");

describe("the scenario map page (SCR-100)", () => {
  it("names each file of the Full Scenario Test's layout", () => {
    for (const name of [
      "blueprint.json",
      "variants.json",
      "setup.json",
      "furnishings.json",
      "player-schedule-setup.json",
      "gameplay-rules.json",
      "building-finishes.json",
      "furnishing-bank.json",
      "decoration-bank.json",
      "people-bank.json",
      "dialogue-bank.json",
      "task-bank.json",
      "schedule-bank.json",
      "trivia-bank.json",
      "sudoku-puzzles-bank.json",
      ".scnr",
    ]) {
      expect(doc, name).toContain(name);
    }
  });

  it("states every dependency the editor gives an AI as a dependency", () => {
    // Each `depends` pair of the formats must appear as a line of the dependency diagram.
    const short = (f: string): string =>
      f
        .replace(/^9to5-/, "")
        .replace("furnishing-layout", "furnishings")
        .replace("player-schedule-setup", "player-schedule")
        .replace("gameplay-rules", "gameplay-rules");
    const diagram = doc.slice(doc.indexOf("## What depends on what"));
    for (const f of FORMATS.filter((x) => x.group === "library" && x.depends.length > 0)) {
      for (const dep of f.depends) {
        const want = short(dep).replace("puzzle-bank", "sudoku-puzzles-bank");
        expect(diagram, `${f.format} -> ${dep}`).toContain(want);
      }
    }
  });
});
