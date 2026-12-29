import { describe, expect, it } from "vitest";
import { directory, searchDirectory } from "../../src/game/people";
import { MET_EP } from "../../src/workweek";
import { demoWorld } from "../helpers/demo-world";
import { Playtest } from "../helpers/playtest";

describe("Directory", () => {
  const entries = (g: Playtest) =>
    directory(
      g.run,
      g.scene.decor.npcs,
      (id) => demoWorld().office.spec.floors.find((f) => f.id === id)?.name ?? id,
    );

  /** A run that has talked with everyone. */
  const metAll = () => {
    const g = new Playtest(demoWorld(), { seed: 7 });
    for (const c of g.run.files.setup.npcPlacements) g.run.meet(c.id);
    return g;
  };

  it("lists only the people met, and pays for each first talk", () => {
    const g = new Playtest(demoWorld(), { seed: 7 });
    expect(entries(g)).toEqual([]);
    const id = g.run.files.setup.npcPlacements[0]!.id;
    g.walkToNpc(id);
    const ep = g.run.ep;
    g.talkTo(id);
    g.talkTo(id);
    expect(entries(g).map((e) => e.id)).toEqual([id]);
    expect(g.run.ep).toBe(ep + MET_EP);
    expect(g.notifications.filter((n) => n.text.startsWith("Met "))).toHaveLength(1);
    const snapshot = g.run.snapshot();
    g.run.meet(g.run.files.setup.npcPlacements[1]!.id);
    g.run.restore(snapshot);
    expect(entries(g).map((e) => e.id)).toEqual([id]);
  });

  it("lists every NPC met with room, location and what they offer", () => {
    const g = metAll();
    const list = entries(g);
    expect(list.map((e) => e.id).sort()).toEqual(
      demoWorld()
        .files.setup.npcPlacements.map((c) => c.id)
        .sort(),
    );
    expect(list.map((e) => e.name)).toEqual(
      [...list.map((e) => e.name)].sort((a, b) => a.localeCompare(b)),
    );
    for (const e of list) {
      expect(e.title).not.toBe("");
      expect(e.location).not.toBe("");
      expect(e.actions.at(-1)).toBe("Chat");
      expect(e.actions.some((a) => a.startsWith("Task offer"))).toBe(
        g.run.view(e.id)?.offer !== undefined ||
          g.run.view(e.id)?.favor !== undefined ||
          g.run.requirements(e.id).some((r) => r.what === "task" && !r.met),
      );
    }
  });

  it("follows a walking NPC's current location", () => {
    const g = metAll();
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
    const g = metAll();
    const list = entries(g);
    const first = list[0]!;
    expect(searchDirectory(list, "")).toEqual(list);
    expect(searchDirectory(list, `${first.name.toUpperCase()} chat`)).toContainEqual(first);
    expect(searchDirectory(list, first.title)).toContainEqual(first);
    expect(searchDirectory(list, "zzzz")).toEqual([]);
  });
});
