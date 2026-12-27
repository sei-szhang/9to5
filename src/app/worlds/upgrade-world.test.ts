import { describe, expect, it } from "vitest";
import { MemoryStorage } from "../../platform";
import { upgradeWorldFiles } from "../../workweek";
import { loadBrowserFolders, putBrowserFolder, storedFolder } from "./browser";
import { bundledFolders } from "./bundled";
import { newMeta } from "./meta";
import { openFolder } from "./open";
import { loadProgress, saveProgress } from "./progress";
import { textsOfFolder } from "./store";
import { newBlueprintText } from "./template";
import { needsUpgrade, upgradeWorldCopy } from "./upgrade-world";
import { folderById } from "./useWorlds";

type Doc = Record<string, unknown>;
const text = (doc: unknown): string => JSON.stringify(doc);
const read = (texts: ReadonlyMap<string, string>, path: string): Doc =>
  JSON.parse(texts.get(path) ?? "null") as Doc;

/** A new world's files as they were before blueprint version 3. */
function oldWorld(): Record<string, string> {
  const blueprint = JSON.parse(newBlueprintText("old office")) as {
    version: number;
    simplename?: string;
    floors: { label?: string; description?: string; name?: string; spaces: Doc[] }[];
  };
  blueprint.version = 2;
  delete blueprint.simplename;
  for (const floor of blueprint.floors) {
    delete floor.label;
    delete floor.description;
    floor.name = "Floor 1: welcome and making";
    for (const space of floor.spaces) {
      space.name = space.label;
      delete space.label;
      delete space.description;
    }
  }
  const meta = newMeta("Old Office", "2026-12-20");
  delete meta.simplename;
  return { "old.world": text(meta), "bp/blueprint.json": text(blueprint) };
}

const stamp = { now: "2026-12-26T00:00:00.000Z", appVersion: "test" };

describe("upgrading a world of the older format", () => {
  it("is not offered for any shipped world", () => {
    expect(bundledFolders().filter((f) => needsUpgrade(textsOfFolder(f)))).toEqual([]);
  });

  it("makes an upgraded copy with the records, and leaves the original as it was", async () => {
    const storage = new MemoryStorage();
    await loadBrowserFolders(storage);
    const files = oldWorld();
    await putBrowserFolder(storage, "user/old", { files, assets: {} });
    const records = { version: 1 as const, ep: 12, best: {} };
    await saveProgress(storage, "user/old", records);
    const before = folderById("user/old");
    if (!before) throw new Error("not stored");
    expect(needsUpgrade(textsOfFolder(before))).toBe(true);
    expect(openFolder(before, stamp).kind).toBe("failed");

    const made = await upgradeWorldCopy(storage, { id: "user/old", name: "Old Office" });
    expect(made.title).toBe("Old Office (upgraded)");
    const after = folderById(made.id);
    if (!after) throw new Error("not made");
    expect(openFolder(after, stamp).kind).toBe("building");
    expect(needsUpgrade(textsOfFolder(after))).toBe(false);
    expect((await loadProgress(storage, made.id)).ep).toBe(12);
    expect(storedFolder("user/old")?.files).toEqual(files);
  });

  // SCR-1960: the version message showed, but no button, for a folder with no package.
  it.each([
    ["no .world file", {}],
    ["an old package file", { "old.scnr": text({ format: "9to5-scenario", version: 3 }) }],
  ])("upgrades the blueprint of a world with %s", async (_, extra) => {
    const storage = new MemoryStorage();
    await loadBrowserFolders(storage);
    const files = { "bp/blueprint.json": oldWorld()["bp/blueprint.json"] ?? "", ...extra };
    await putBrowserFolder(storage, "user/bare", { files, assets: {} });
    const folder = folderById("user/bare");
    if (!folder) throw new Error("not stored");
    expect(needsUpgrade(textsOfFolder(folder))).toBe(true);
    const made = await upgradeWorldCopy(storage, { id: "user/bare", name: "Bare" });
    const after = folderById(made.id);
    if (!after) throw new Error("not made");
    expect(read(textsOfFolder(after), "bp/blueprint.json").version).toBe(3);
    expect(needsUpgrade(textsOfFolder(after))).toBe(false);
  });

  it("writes nothing when a file is broken, and says which", async () => {
    const storage = new MemoryStorage();
    await loadBrowserFolders(storage);
    const files = { ...oldWorld(), "bp/blueprint.json": "{" };
    await putBrowserFolder(storage, "user/broken", { files, assets: {} });
    const folder = folderById("user/broken");
    if (!folder) throw new Error("not stored");
    expect(needsUpgrade(textsOfFolder(folder))).toBe(true);
    await expect(
      upgradeWorldCopy(storage, { id: "user/broken", name: "Old Office" }),
    ).rejects.toThrow("bp/blueprint.json is not valid JSON");
    expect(folderById("user/old-office-upgraded")).toBeUndefined();
    expect(storedFolder("user/broken")?.files).toEqual(files);
  });

  it("merges the files that a world now has one of", () => {
    const texts = new Map(
      Object.entries({
        "w.world": {
          format: "9to5-world",
          version: 1,
          blueprint: "bp.json",
          scenarios: "scenarios.json",
          library: { dialogueBank: "lib/dialogue.json", socialQuestionBank: "lib/social.json" },
        },
        "scenarios.json": {
          format: "9to5-scenarios",
          version: 3,
          scenarios: [
            { id: "a", config: { access: "access.json" } },
            { id: "b", config: { access: "access-b.json" } },
          ],
        },
        "access.json": { format: "9to5-access", version: 1, doors: ["one"] },
        "access-b.json": { format: "9to5-access", version: 1, doors: ["two"] },
        "lib/dialogue.json": { format: "9to5-dialogue-bank", version: 1, prompts: ["hello"] },
        "lib/social.json": { format: "9to5-social-question-bank", version: 1, questions: ["why"] },
      }).map(([path, doc]) => [path, text(doc)]),
    );
    const { changed, removed } = upgradeWorldFiles("w.world", texts);
    expect([...removed].sort()).toEqual(["access-b.json", "lib/social.json"]);
    expect(read(changed, "access.json").scenarios).toEqual({ b: { doors: ["two"] } });
    expect(read(changed, "lib/question-bank.json")).toMatchObject({
      reputation: ["hello"],
      social: ["why"],
    });
    expect(read(changed, "lib/dialogue.json")).not.toHaveProperty("prompts");
    expect(read(changed, "w.world").library).toMatchObject({
      questionBank: "lib/question-bank.json",
    });
  });
});
