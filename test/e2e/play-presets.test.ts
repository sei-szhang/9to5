import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pickRandomPlay } from "../../src/app/play/random-play";
import { bundledFolders, filterRows, summarizeFolder } from "../../src/app/scenarios";
import { loadPackage } from "../../src/workweek";

const FOCUSED = [
  "test-avatars",
  "test-endings",
  "test-epics",
  "test-fetch-tasks",
  "test-going-home",
  "test-locked-doors",
  "test-locked-floors",
  "test-meetings",
  "test-minigames",
  "test-npc-floors",
  "test-npc-greetings",
  "test-npc-walking",
  "test-object-games",
  "test-objectives",
  "test-personality-types",
  "test-reputation",
  "test-minimum-reputation",
  "test-social-capital",
  "test-task-chains",
  "test-task-places",
];
const dir = (id: string): string => `content/test/${id}/`;

describe("focused test presets (round-3c)", () => {
  it.each(FOCUSED)("%s loads cleanly on the Full Scenario Test building", (id) => {
    const load = loadPackage(
      (n) => JSON.parse(readFileSync(dir(id) + n, "utf8")) as unknown,
      `${id}.scnr`,
      {
        asset: (p) => new Uint8Array(readFileSync(dir(id) + p)),
        now: "2000-01-01T00:00:00.000Z",
        appVersion: "test",
      },
    );
    expect(load.problems).toEqual([]);
    expect(load.scenario).toBeDefined();
    // The same building; a scenario that needs no upper floor keeps the ground floor alone.
    const plan = (of: string) =>
      JSON.parse(readFileSync(dir(of) + "bp/blueprint.json", "utf8")) as {
        floors: { id: string; walls: unknown; spaces: unknown }[];
      };
    const full = plan("full-scenario-test").floors;
    for (const floor of plan(id).floors) {
      const same = full.find((f) => f.id === floor.id);
      expect([floor.walls, floor.spaces]).toEqual([same?.walls, same?.spaces]);
    }
  });

  it("each is listed as a preset whose name and description state its scope", () => {
    const rows = bundledFolders().map(summarizeFolder);
    for (const id of FOCUSED) {
      const r = rows.find((x) => x.id === `preset/${id}`);
      expect(r?.name).toMatch(/^Test: /);
      expect(r?.description.length).toBeGreaterThan(40);
      expect(r?.meta.modified).toMatch(/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?$/);
    }
  });

  it("lists content/test/ under Test and content/premade/ under Premade; User starts empty", () => {
    const rows = bundledFolders().map(summarizeFolder);
    expect(filterRows(rows, "user")).toHaveLength(0);
    expect(filterRows(rows, "premade").map((r) => r.id)).toEqual(["preset/launch-week"]);
    expect(filterRows(rows, "test")).toHaveLength(rows.length - 1);
    expect(pickRandomPlay(filterRows(rows, "user"))).toBeUndefined();
    const ids = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      const pick = pickRandomPlay(filterRows(rows, "test"), () => i / 40);
      expect(pick?.row.source).toBe("preset");
      ids.add(pick?.row.id ?? "");
    }
    expect(ids.size).toBeGreaterThan(1);
  });
});
