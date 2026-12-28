import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pickRandomPlay } from "../../src/app/play/random-play";
import { bundledFolders, filterRows, summarizeFolder } from "../../src/app/worlds";
import { loadPackage } from "../../src/workweek";

const FOCUSED = [
  "tutorial-challenge",
  "tutorial-characters",
  "tutorial-endings",
  "tutorial-epics",
  "tutorial-fetch-tasks",
  "tutorial-going-home",
  "tutorial-locked-doors",
  "tutorial-locked-floors",
  "tutorial-meetings",
  "tutorial-minigames",
  "tutorial-npc-floors",
  "tutorial-npc-greetings",
  "tutorial-npc-walking",
  "tutorial-objectives",
  "tutorial-personality-types",
  "tutorial-reputation",
  "tutorial-minimum-reputation",
  "tutorial-social-capital",
  "tutorial-task-chains",
  "tutorial-task-places",
];
const dir = (id: string): string => `content/tutorial/${id}/`;

describe("focused test presets (round-3c)", () => {
  it.each(FOCUSED)("%s loads cleanly on the Full World Test building", (id) => {
    const load = loadPackage(
      (n) => JSON.parse(readFileSync(dir(id) + n, "utf8")) as unknown,
      `${id}.world`,
      {
        asset: (p) => new Uint8Array(readFileSync(dir(id) + p)),
        now: "2000-01-01T00:00:00.000Z",
        appVersion: "test",
      },
    );
    expect(load.problems).toEqual([]);
    expect(load.world).toBeDefined();
    // The same building; a world that needs no upper floor keeps the ground floor alone.
    const plan = (of: string) =>
      JSON.parse(readFileSync(dir(of) + "bp/blueprint.json", "utf8")) as {
        floors: { id: string; walls: unknown; spaces: unknown }[];
      };
    const full = plan("full-world-test").floors;
    for (const floor of plan(id).floors) {
      const same = full.find((f) => f.id === floor.id);
      expect([floor.walls, floor.spaces]).toEqual([same?.walls, same?.spaces]);
    }
  });

  it("lock the start room's door where everything happens in that room (SCR-1683)", () => {
    const open = [
      "tutorial-challenge",
      "tutorial-locked-doors",
      "tutorial-locked-floors",
      "tutorial-meetings",
      "tutorial-npc-floors",
      "tutorial-npc-greetings",
      "tutorial-npc-walking",
    ];
    for (const id of FOCUSED.filter((w) => !open.includes(w))) {
      const read = (n: string) => JSON.parse(readFileSync(dir(id) + n, "utf8")) as unknown;
      const { scenarios } = read("cfg/scenarios.json") as {
        scenarios: { startRoom: { spaceId: string } }[];
      };
      const { doors } = read("cfg/access.json") as {
        doors: { connectionId: string; access: string }[];
      };
      for (const s of scenarios) {
        const door = s.startRoom.spaceId.replace("f1-", "f1-door-");
        expect(doors.find((d) => d.connectionId === door)?.access, id).toBe("locked");
      }
    }
  });

  it("each is listed as a preset whose name and description state its scope", () => {
    const rows = bundledFolders().map(summarizeFolder);
    for (const id of FOCUSED) {
      const r = rows.find((x) => x.id === `preset/${id}`);
      expect(r?.name).toMatch(/^Tutorial: /);
      expect(r?.description.length).toBeGreaterThan(20);
      expect(r?.meta.modified).toMatch(/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?$/);
    }
  });

  it("lists content/tutorial/ under Tutorial and content/story/ under Story; User starts empty", () => {
    const rows = bundledFolders().map(summarizeFolder);
    expect(filterRows(rows, "user")).toHaveLength(0);
    expect(filterRows(rows, "story").map((r) => r.id)).toEqual([
      "preset/bitmap-basement",
      "preset/capeside",
      "preset/harbor-gazette",
      "preset/little-museum",
      "preset/millwheel-bakery",
      "preset/skyport-nine",
      "preset/topple-and-co",
      "preset/two-names",
    ]);
    expect(filterRows(rows, "challenge").map((r) => r.id)).toEqual([
      "preset/cinema-1",
      "preset/culinary-1",
      "preset/minigames-1",
      "preset/sports-1",
      "preset/video-game-trivia",
    ]);
    expect(filterRows(rows, "tutorial")).toHaveLength(rows.length - 13);
    expect(pickRandomPlay(filterRows(rows, "user"))).toBeUndefined();
    const ids = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      const pick = pickRandomPlay(filterRows(rows, "tutorial"), () => i / 40);
      expect(pick?.row.source).toBe("preset");
      ids.add(pick?.row.id ?? "");
    }
    expect(ids.size).toBeGreaterThan(1);
  });
});
