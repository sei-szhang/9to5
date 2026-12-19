import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ELEMENTS, isComplete, isEditable, presentCount, summarizeScenario } from "./analyze";
import { bundledFolder, bundledFolders, bundledSummaries, presetSummaries } from "./bundled";
import { MemoryStorage } from "../../platform";
import { chosenFolder, forgetFolder, persistFolders, readFolders, restoreFolders } from "./folder";
import { openFolder } from "./open";

const STAMP = { now: "2026-12-19T00:00:00.000Z", appVersion: "test" };
const DEMO = "content/work-week-demo/";
const plan = (): unknown => JSON.parse(readFileSync(`${DEMO}example-floor.9to5.json`, "utf8"));

describe("scenario summaries (SCR-036)", () => {
  it("shows the Work Week Demo as complete", () => {
    const demo = bundledSummaries().find((s) => s.id === "work-week-demo");
    expect(demo).toBeDefined();
    expect(demo && isComplete(demo)).toBe(true);
    expect(demo?.source).toBe("demo");
    expect(demo?.name).toBe("Work Week Demo");
    expect(demo?.floors).toBe(1);
    expect(demo && isEditable(demo)).toBe(false);
  });

  it("lists every preset as a read-only lone floor plan", () => {
    const presets = presetSummaries();
    expect(presets.length).toBeGreaterThanOrEqual(3);
    for (const p of presets) {
      expect(p.source).toBe("preset");
      expect(p.elements.floorplan.present).toBe(true);
      expect(presentCount(p)).toBe(1);
      expect(isEditable(p)).toBe(false);
    }
  });

  it("marks a floor plan without a setup as having only a floor plan", () => {
    const s = summarizeScenario({
      id: "solo",
      source: "folder",
      files: new Map([["office.json", plan()]]),
    });
    expect(s.hasSetup).toBe(false);
    expect(s.elements.floorplan.present).toBe(true);
    expect(ELEMENTS.filter((e) => s.elements[e.id].present).map((e) => e.id)).toEqual([
      "floorplan",
    ]);
  });

  it("counts a file the setup names but the folder lacks as missing", () => {
    const folder = bundledFolder("work-week-demo");
    const files = new Map(folder?.files);
    files.delete("task-bank.json");
    const s = summarizeScenario({ id: "x", source: "folder", files });
    expect(s.elements.tasks.present).toBe(false);
    expect(s.elements.tasks.files).toEqual([{ name: "task-bank.json", present: false }]);
    expect(s.elements.people.present).toBe(true);
    expect(isComplete(s)).toBe(false);
  });

  it("does not list presets among the content folders", () => {
    expect(bundledFolders().map((f) => f.id)).not.toContain("presets");
  });
});

describe("opening a scenario folder", () => {
  it("opens the demo with its seven GLBs", () => {
    const folder = bundledFolder("work-week-demo");
    expect(folder?.assets.size).toBe(7);
    const opened = folder && openFolder(folder, STAMP);
    expect(opened?.kind).toBe("scenario");
    if (opened?.kind === "scenario") expect(opened.scenario.world.starts.length).toBe(2);
  });

  it("opens a lone floor plan as a building and reports a missing plan", () => {
    const solo = { id: "solo", files: new Map([["office.json", plan()]]), assets: new Map() };
    expect(openFolder(solo, STAMP).kind).toBe("building");
    const empty = { id: "none", files: new Map([["a.json", {}]]), assets: new Map() };
    expect(openFolder(empty, STAMP)).toMatchObject({ kind: "failed" });
  });
});

describe("choosing a folder", () => {
  it("reads each directory with JSON files as a scenario and ignores bad JSON", async () => {
    const file = (path: string, text: string): File =>
      Object.defineProperty(new File([text], path.split("/").pop() ?? path), "webkitRelativePath", {
        value: path,
      });
    const found = await readFolders([
      file("mine/office/office.json", JSON.stringify(plan())),
      file("mine/office/broken.json", "{nope"),
      file("mine/other/notes.txt", "hi"),
    ]);
    expect(found.map((f) => f.id)).toEqual(["folder:mine/office"]);
    expect([...(found[0]?.files.keys() ?? [])]).toEqual(["office.json"]);
    expect(chosenFolder("folder:mine/office")).toBe(found[0]);
  });
});

describe("remembered folders and the two-floor example", () => {
  it("keeps the content copy of the two-floor example identical to the docs copy", () => {
    expect(readFileSync("content/two-floor-example/floorplan.json", "utf8")).toBe(
      readFileSync("docs/floorplan-spec/example-two-floor.json", "utf8"),
    );
    const row = bundledSummaries().find((s) => s.id === "two-floor-example");
    expect(row?.floors).toBe(2);
    expect(row && presentCount(row)).toBe(1);
  });

  it("persists a chosen folder, restores it and forgets it", async () => {
    const storage = new MemoryStorage();
    const demo = bundledFolder("work-week-demo");
    if (!demo) throw new Error("demo missing");
    const folder = { ...demo, id: "folder:copy" };
    await persistFolders(storage, [folder]);
    await restoreFolders(storage);
    expect(chosenFolder("folder:copy")?.assets.size).toBe(7);
    await forgetFolder(storage, "folder:copy");
    expect(chosenFolder("folder:copy")).toBeUndefined();
  });
});
