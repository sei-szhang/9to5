import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { pickJustPlay } from "../../src/app/play/just-play";
import { bundledFolders, filterRows, summarizeFolder } from "../../src/app/scenarios";
import { loadPackage } from "../../src/workweek";

vi.setConfig({ testTimeout: 60_000 });

const FOCUSED = [
  "test-minigames",
  "test-social-reputation",
  "test-npc-behaviours",
  "test-meetings",
  "test-access",
  "test-epics",
  "test-objectives",
  "test-day-features",
];
const dir = (id: string): string => `content/preset/${id}/`;

describe("focused test presets (round-3c)", () => {
  it.each(FOCUSED)("%s loads cleanly and reuses the Full Scenario Test blueprint", (id) => {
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
    expect(readFileSync(dir(id) + "bp/blueprint.json", "utf8")).toBe(
      readFileSync(dir("full-scenario-test") + "bp/blueprint.json", "utf8"),
    );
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

  it("every built-in scenario is under Test, so Premade and User are empty for now", () => {
    const rows = bundledFolders().map(summarizeFolder);
    expect(filterRows(rows, "user")).toHaveLength(0);
    expect(filterRows(rows, "premade")).toHaveLength(0);
    expect(filterRows(rows, "test")).toHaveLength(rows.length);
    expect(pickJustPlay(filterRows(rows, "user"))).toBeUndefined();
    const ids = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      const pick = pickJustPlay(filterRows(rows, "test"), () => i / 40);
      expect(pick?.row.source).toBe("preset");
      ids.add(pick?.row.id ?? "");
    }
    expect(ids.size).toBeGreaterThan(1);
  });
});
