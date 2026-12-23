import { describe, expect, it } from "vitest";
import { directory, searchDirectory } from "../../src/game/people";
import { demoWorld } from "../helpers/demo-world";
import { Playtest } from "../helpers/playtest";

describe("People directory", () => {
  const entries = (g: Playtest) =>
    directory(
      g.run,
      g.scene.decor.colleagues,
      (id) => demoWorld().office.spec.floors.find((f) => f.id === id)?.name ?? id,
    );

  it("lists every placed colleague with room, location and what they offer", () => {
    const g = new Playtest(demoWorld(), { seed: 7 });
    const list = entries(g);
    expect(list.map((e) => e.id).sort()).toEqual(
      demoWorld()
        .files.setup.colleaguePlacements.map((c) => c.id)
        .sort(),
    );
    expect(list.map((e) => e.name)).toEqual(
      [...list.map((e) => e.name)].sort((a, b) => a.localeCompare(b)),
    );
    for (const e of list) {
      expect(e.title).not.toBe("");
      expect(e.location).not.toBe("");
      expect(e.actions.at(-1)).toBe("Chat");
      expect(e.actions.some((a) => a.startsWith("Offers a task"))).toBe(
        g.run.view(e.id)?.offer !== undefined,
      );
    }
  });

  it("follows a walking colleague's current location", () => {
    const g = new Playtest(demoWorld(), { seed: 7 });
    const id = "priya-wanders";
    const home = entries(g).find((e) => e.id === id)!.location;
    const seen = new Set([home]);
    for (let i = 0; i < 60 && seen.size < 2; i += 1) {
      g.wait(5);
      seen.add(entries(g).find((e) => e.id === id)!.location);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("searches names, titles, rooms and actions by every word", () => {
    const g = new Playtest(demoWorld(), { seed: 7 });
    const list = entries(g);
    const first = list[0]!;
    expect(searchDirectory(list, "")).toEqual(list);
    expect(searchDirectory(list, `${first.name.toUpperCase()} chat`)).toContainEqual(first);
    expect(searchDirectory(list, first.title)).toContainEqual(first);
    expect(searchDirectory(list, "zzzz")).toEqual([]);
  });
});
