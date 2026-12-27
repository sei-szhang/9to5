import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ELEMENTS, summarizeWorld } from "./analyze";
import { bundledFolder, bundledFolders, bundledSummaries, sourceOf } from "./bundled";
import { openFolder } from "./open";

const STAMP = { now: "2026-12-19T00:00:00.000Z", appVersion: "test" };
const DEMO_ID = "preset/full-world-test";
const DEMO = "content/test/full-world-test/";
const plan = (): unknown => JSON.parse(readFileSync(`${DEMO}bp/blueprint.json`, "utf8"));
/** A `.world` with a blueprint only. */
const soloPackage = (name: string, blueprint = "office.json"): unknown => ({
  format: "9to5-world",
  version: 3,
  simplename: "Package",
  name,
  blueprint,
});

describe("world summaries (SCR-036, SCR-042)", () => {
  it("shows the Full World Test as a complete preset, named by its metadata", () => {
    const demo = bundledSummaries().find((s) => s.id === DEMO_ID);
    expect(demo).toBeDefined();
    expect(ELEMENTS.filter((e) => !demo?.elements[e.id].present)).toEqual([]);
    expect(demo?.source).toBe("preset");
    expect(demo?.name).toBe("Full World Test");
    expect(demo?.meta.author).toBe("9to5 project");
    expect(demo?.metaProblems).toEqual([]);
    expect(demo?.floors).toBe(3);
  });

  it("bundles the blueprint schema example, the full world test and the focused test presets", () => {
    const ids = bundledSummaries()
      .filter((s) => s.source === "preset")
      .map((s) => s.id);
    expect(ids.sort()).toEqual([
      "preset/blueprint-schema",
      "preset/cinema-1",
      "preset/culinary-1",
      "preset/full-world-test",
      "preset/sports-1",
      "preset/test-challenge",
      "preset/test-characters",
      "preset/test-collectibles",
      "preset/test-endings",
      "preset/test-epics",
      "preset/test-fetch-tasks",
      "preset/test-going-home",
      "preset/test-locked-doors",
      "preset/test-locked-floors",
      "preset/test-meetings",
      "preset/test-minigames",
      "preset/test-minimum-reputation",
      "preset/test-npc-floors",
      "preset/test-npc-greetings",
      "preset/test-npc-walking",
      "preset/test-object-games",
      "preset/test-objectives",
      "preset/test-perks",
      "preset/test-personality-types",
      "preset/test-reputation",
      "preset/test-social-capital",
      "preset/test-style-gallery",
      "preset/test-task-chains",
      "preset/test-task-places",
      "preset/topple-and-co",
      "preset/video-game-trivia",
    ]);
  });

  it("has no single-floor presets any more (human feedback 19)", () => {
    const ids = bundledSummaries().map((s) => s.id);
    expect(ids.some((i) => /floor-[12]/.test(i))).toBe(false);
  });

  it("marks a floor plan without a setup as having only a floor plan", () => {
    const s = summarizeWorld({
      id: "user/solo",
      source: "user",
      files: new Map([
        ["solo.world", soloPackage("Solo")],
        ["office.json", plan()],
      ]),
    });
    expect(s.hasSetup).toBe(false);
    expect(s.scenarios).toEqual([]);
    expect(s.name).toBe("Solo");
    expect(s.elements.blueprint.present).toBe(true);
    expect(ELEMENTS.filter((e) => s.elements[e.id].present).map((e) => e.id)).toEqual([
      "blueprint",
    ]);
  });

  it("lists the scenarios of the Full World Test", () => {
    const demo = bundledSummaries().find((s) => s.id === DEMO_ID);
    expect(demo?.scenarios).toEqual([
      { id: "alice", name: "Ep. 1: The Analyst" },
      { id: "bob", name: "Coordinator" },
    ]);
  });

  it("counts a file the .world names but the folder lacks as missing", () => {
    const folder = bundledFolder(DEMO_ID);
    const files = new Map(folder?.files);
    files.delete("lib/task-bank.json");
    const s = summarizeWorld({ id: DEMO_ID, source: "user", files });
    expect(s.elements.tasks.present).toBe(false);
    expect(s.elements.tasks.files).toEqual([{ name: "lib/task-bank.json", present: false }]);
    expect(s.elements.people.present).toBe(true);
  });

  it("reports problems in a bad metadata file and still names the world", () => {
    const s = summarizeWorld({
      id: "user/odd-one",
      source: "user",
      files: new Map([["odd-one.world", { format: "nope", version: 1 }]]),
    });
    expect(s.metaProblems.length).toBeGreaterThanOrEqual(3);
    expect(s.name).toBe("Odd One");
  });
});

describe("the content folder layout (SCR-042)", () => {
  it("has only challenge/, story/, test/ and user/ under content/, one per list filter", () => {
    const dirs = readdirSync("content", { withFileTypes: true }).filter((e) => e.isDirectory());
    expect(dirs.map((d) => d.name).sort()).toEqual(["challenge", "story", "test", "user"]);
  });

  it("holds one folder per world, each with a valid <folder>.world", () => {
    const folders = bundledFolders();
    expect(folders.length).toBe(31);
    for (const f of folders) {
      expect(sourceOf(f.id), f.id).toBeDefined();
      const s = summarizeWorld({ id: f.id, source: "preset", files: f.files });
      const worldFile = `${f.id.slice(f.id.indexOf("/") + 1)}.world`;
      expect(f.files.has(worldFile), `${f.id} has ${worldFile}`).toBe(true);
      expect(s.metaProblems, f.id).toEqual([]);
    }
    // Test and story share the `preset/<name>` id, so a name may be used in only one of them.
    const names = ["test", "story", "challenge"].flatMap((list) =>
      readdirSync(`content/${list}`, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name),
    );
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBe(folders.length);
  });

  it("keeps the content copy of the schema example identical to the docs copy", () => {
    expect(readFileSync("content/test/blueprint-schema/bp/blueprint.json", "utf8")).toBe(
      readFileSync("docs/blueprint-spec/schema-example.json", "utf8"),
    );
    const row = bundledSummaries().find((s) => s.id === "preset/blueprint-schema");
    expect(row?.floors).toBe(2);
    expect(ELEMENTS.filter((e) => row?.elements[e.id].present)).toHaveLength(1);
  });
});

describe("opening a world folder", () => {
  it("opens the demo with its GLBs in lib/assets and its picture file, as the bank names them", () => {
    const folder = bundledFolder(DEMO_ID);
    expect(folder?.assets.size).toBe(13);
    expect(folder?.assets.has("lib/images/company-logo.svg")).toBe(true);
    expect(folder?.assets.has("lib/assets/chair.glb")).toBe(true);
    const opened = folder && openFolder(folder, STAMP);
    expect(opened?.kind).toBe("world");
    if (opened?.kind !== "world") return;
    expect(opened.world.office.starts.length).toBe(2);
    expect(opened.assets.has("assets/chair.glb")).toBe(true);
    expect(opened.world.scenario?.player.name).toBe("Alice");
  });

  it("opens the scenario asked for", () => {
    const folder = bundledFolder(DEMO_ID);
    const opened = folder && openFolder(folder, STAMP, false, "bob");
    expect(opened?.kind === "world" && opened.world.scenario?.id).toBe("bob");
  });

  it("opens a lone blueprint, and reports a missing .world or plan", () => {
    const solo = {
      id: "user/solo",
      files: new Map([
        ["solo.world", soloPackage("Solo")],
        ["office.json", plan()],
      ]),
      assets: new Map(),
    };
    expect(openFolder(solo, STAMP).kind).toBe("building");
    const noPkg = { id: "user/none", files: new Map([["office.json", plan()]]), assets: new Map() };
    expect(openFolder(noPkg, STAMP)).toMatchObject({ kind: "failed" });
    const noPlan = {
      id: "user/none",
      files: new Map([["none.world", soloPackage("None")]]),
      assets: new Map(),
    };
    expect(openFolder(noPlan, STAMP)).toMatchObject({ kind: "failed" });
  });

  it("counts Manifest and Library files out of all possible ones (SCR-320)", () => {
    const demo = bundledSummaries().find((s) => s.id === DEMO_ID);
    expect(demo?.counts).toEqual({
      manifest: { have: 13, total: 13, missing: [] },
      library: { have: 11, total: 11, missing: [] },
    });
    const files = new Map(bundledFolder(DEMO_ID)?.files);
    files.delete("lib/task-bank.json");
    files.delete("cfg/access.json");
    const s = summarizeWorld({ id: DEMO_ID, source: "user", files });
    expect(s.counts.manifest).toEqual({ have: 12, total: 13, missing: ["Access"] });
    expect(s.counts.library).toEqual({ have: 10, total: 11, missing: ["Tasks"] });
  });
});
