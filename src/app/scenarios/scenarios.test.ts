import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ELEMENTS, isComplete, isEditable, presentCount, summarizeScenario } from "./analyze";
import { bundledFolder, bundledFolders, bundledSummaries, sourceOf } from "./bundled";
import { openFolder } from "./open";

const STAMP = { now: "2026-12-19T00:00:00.000Z", appVersion: "test" };
const DEMO_ID = "preset/work-week-demo";
const DEMO = "content/preset/work-week-demo/";
const plan = (): unknown => JSON.parse(readFileSync(`${DEMO}example-floor.9to5.json`, "utf8"));

describe("scenario summaries (SCR-036, SCR-042)", () => {
  it("shows the Work Week Demo as a complete preset, named by its metadata", () => {
    const demo = bundledSummaries().find((s) => s.id === DEMO_ID);
    expect(demo).toBeDefined();
    expect(demo && isComplete(demo)).toBe(true);
    expect(demo?.source).toBe("preset");
    expect(demo?.name).toBe("Work Week Demo");
    expect(demo?.meta.author).toBe("9to5 project");
    expect(demo?.metaProblems).toEqual([]);
    expect(demo?.floors).toBe(1);
    expect(demo && isEditable(demo)).toBe(false);
  });

  it("lists the building presets as read-only lone floor plans", () => {
    const rows = bundledSummaries().filter((s) => s.files.includes("building.json"));
    expect(rows.map((r) => r.id)).toEqual(["preset/demo-office", "preset/loop-office"]);
    for (const p of rows) {
      expect(p.source).toBe("preset");
      expect(p.elements.floorplan.present).toBe(true);
      expect(presentCount(p)).toBe(1);
      expect(isEditable(p)).toBe(false);
    }
  });

  it("has no single-floor presets any more (human feedback 19)", () => {
    const ids = bundledSummaries().map((s) => s.id);
    expect(ids.some((i) => /floor-[12]/.test(i))).toBe(false);
  });

  it("marks a floor plan without a setup as having only a floor plan", () => {
    const s = summarizeScenario({
      id: "user/solo",
      source: "user",
      files: new Map([["office.json", plan()]]),
    });
    expect(s.hasSetup).toBe(false);
    expect(s.name).toBe("Solo");
    expect(s.elements.floorplan.present).toBe(true);
    expect(ELEMENTS.filter((e) => s.elements[e.id].present).map((e) => e.id)).toEqual([
      "floorplan",
    ]);
  });

  it("counts a file the setup names but the folder lacks as missing", () => {
    const folder = bundledFolder(DEMO_ID);
    const files = new Map(folder?.files);
    files.delete("task-bank.json");
    const s = summarizeScenario({ id: "user/x", source: "user", files });
    expect(s.elements.tasks.present).toBe(false);
    expect(s.elements.tasks.files).toEqual([{ name: "task-bank.json", present: false }]);
    expect(s.elements.people.present).toBe(true);
    expect(isComplete(s)).toBe(false);
  });

  it("reports problems in a bad metadata file and still names the scenario", () => {
    const s = summarizeScenario({
      id: "user/odd-one",
      source: "user",
      files: new Map([["scenario.json", { format: "nope", version: 2 }]]),
    });
    expect(s.metaProblems.length).toBeGreaterThanOrEqual(3);
    expect(s.name).toBe("Odd One");
  });
});

describe("the content folder layout (SCR-042)", () => {
  it("has only preset/ and user/ under content/", () => {
    const dirs = readdirSync("content", { withFileTypes: true }).filter((e) => e.isDirectory());
    expect(dirs.map((d) => d.name).sort()).toEqual(["preset", "user"]);
  });

  it("holds one folder per scenario, each with a valid scenario.json", () => {
    const folders = bundledFolders();
    expect(folders.length).toBeGreaterThanOrEqual(4);
    for (const f of folders) {
      expect(sourceOf(f.id), f.id).toBeDefined();
      const s = summarizeScenario({ id: f.id, source: "preset", files: f.files });
      expect(f.files.has("scenario.json"), `${f.id} has scenario.json`).toBe(true);
      expect(s.metaProblems, f.id).toEqual([]);
    }
    for (const entry of readdirSync("content/preset", { withFileTypes: true })) {
      expect(entry.isDirectory(), entry.name).toBe(true);
    }
  });

  it("keeps the content copy of the two-floor example identical to the docs copy", () => {
    expect(readFileSync("content/preset/two-floor-example/floorplan.json", "utf8")).toBe(
      readFileSync("docs/floorplan-spec/example-two-floor.json", "utf8"),
    );
    const row = bundledSummaries().find((s) => s.id === "preset/two-floor-example");
    expect(row?.floors).toBe(2);
    expect(row && presentCount(row)).toBe(1);
  });
});

describe("opening a scenario folder", () => {
  it("opens the demo with its seven GLBs", () => {
    const folder = bundledFolder(DEMO_ID);
    expect(folder?.assets.size).toBe(7);
    const opened = folder && openFolder(folder, STAMP);
    expect(opened?.kind).toBe("scenario");
    if (opened?.kind === "scenario") expect(opened.scenario.world.starts.length).toBe(2);
  });

  it("opens a preset building folder and a lone floor plan, and reports a missing plan", () => {
    const loop = bundledFolder("preset/loop-office");
    expect(loop && openFolder(loop, STAMP).kind).toBe("building");
    const solo = { id: "user/solo", files: new Map([["office.json", plan()]]), assets: new Map() };
    expect(openFolder(solo, STAMP).kind).toBe("building");
    const empty = { id: "user/none", files: new Map([["a.json", {}]]), assets: new Map() };
    expect(openFolder(empty, STAMP)).toMatchObject({ kind: "failed" });
  });
});
