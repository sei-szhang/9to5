import { describe, expect, it } from "vitest";
import { layoutFiles } from "./analyze";
import { bundledFolder, summarizeFolder } from "./bundled";
import { folderName, freeName } from "./store";

describe("scenario file layout (SCR-045)", () => {
  it("puts the demo's banks in the Library and how they are used in Setup", () => {
    const folder = bundledFolder("preset/full-scenario-test");
    expect(folder).toBeDefined();
    if (!folder) return;
    const layout = layoutFiles(summarizeFolder(folder), folder.files);
    expect(layout.blueprint).toBe("bp/blueprint.json");
    expect(layout.library).toEqual([
      "lib/cable-connect-puzzles-bank.json",
      "lib/calendar-tetris-puzzles-bank.json",
      "lib/coffee-run-puzzles-bank.json",
      "lib/copier-jam-puzzles-bank.json",
      "lib/decoration-bank.json",
      "lib/dialogue-bank.json",
      "lib/furnishing-bank.json",
      "lib/image-bank.json",
      "lib/inbox-sort-puzzles-bank.json",
      "lib/meeting-memory-puzzles-bank.json",
      "lib/people-bank.json",
      "lib/schedule-bank.json",
      "lib/social-question-bank.json",
      "lib/spot-the-typo-puzzles-bank.json",
      "lib/spreadsheet-sum-puzzles-bank.json",
      "lib/stapler-timing-puzzles-bank.json",
      "lib/sudoku-puzzles-bank.json",
      "lib/task-bank.json",
      "lib/trivia-bank.json",
    ]);
    expect(layout.setup.slice(0, 3)).toEqual([
      "full-scenario-test.scnr",
      "cfg/variants.json",
      "cfg/setup.json",
    ]);
    expect(layout.setup).toContain("cfg/furnishings.json");
    expect(layout.setup).not.toContain("cfg/furnishing-layout-palettes.json");
    expect(layout.setup).toContain("cfg/player-schedule-setup.json");
    expect(layout.setup).toContain("cfg/gameplay-rules.json");
    expect(layout.setup).toContain("cfg/building-finishes.json");
  });

  it("names folders safely and avoids clashes", () => {
    expect(folderName("My Office #2!")).toBe("my-office-2");
    expect(folderName("   ")).toBe("scenario");
    expect(freeName("a", new Set(["user/a", "user/a-2"]))).toBe("a-3");
    expect(freeName("b", new Set(["user/a"]))).toBe("b");
  });
});
