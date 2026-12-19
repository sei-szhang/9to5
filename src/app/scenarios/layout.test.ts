import { describe, expect, it } from "vitest";
import { layoutFiles } from "./analyze";
import { bundledFolder, summarizeFolder } from "./bundled";
import { folderName, freeName } from "./store";

describe("scenario file layout (SCR-045)", () => {
  it("puts the demo's banks in the Library and how they are used in Setup", () => {
    const folder = bundledFolder("preset/work-week-demo");
    expect(folder).toBeDefined();
    if (!folder) return;
    const layout = layoutFiles(summarizeFolder(folder), folder.files);
    expect(layout.floorplan).toBe("example-floor.9to5.json");
    expect(layout.library).toEqual([
      "decoration-bank.json",
      "dialogue-bank.json",
      "furnishing-bank.json",
      "people-bank.json",
      "schedule-bank.json",
      "sudoku-puzzles-bank.json",
      "task-bank.json",
      "trivia-bank.json",
    ]);
    expect(layout.setup.slice(0, 2)).toEqual(["scenario.json", "setup.json"]);
    expect(layout.setup).toContain("furnishing-layout.json");
    expect(layout.setup).toContain("player-schedule-setup.json");
    expect(layout.setup).toContain("gameplay-rules.json");
    expect(layout.setup).toContain("building-finishes.json");
  });

  it("lists scenario.json and a lone building file for a preset building", () => {
    const folder = bundledFolder("preset/loop-office");
    if (!folder) throw new Error("missing preset");
    const layout = layoutFiles(summarizeFolder(folder), folder.files);
    expect(layout.floorplan).toBe("building.json");
    expect(layout.setup).toEqual(["scenario.json"]);
    expect(layout.library).toEqual([]);
  });

  it("names folders safely and avoids clashes", () => {
    expect(folderName("My Office #2!")).toBe("my-office-2");
    expect(folderName("   ")).toBe("scenario");
    expect(freeName("a", new Set(["user/a", "user/a-2"]))).toBe("a-3");
    expect(freeName("b", new Set(["user/a"]))).toBe("b");
  });
});
