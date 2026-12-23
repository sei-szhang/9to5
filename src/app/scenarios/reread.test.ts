/**
 * The Play and Inspector lists ask for the folders many times per row. Decoding and checking them
 * again each time made the Play list take seconds (SCR-1400), so this counts the work instead of
 * timing it.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryStorage } from "../../platform";
import { loadBrowserFolders, putBrowserFolder, type StoredFolder } from "./browser";
import { packageOf } from "./open";
import { allFolders, folderById, listScenarios } from "./useScenarios";

const folder = (title: string): StoredFolder => ({
  files: { "note.json": JSON.stringify({ title }) },
  assets: { "lib/assets/a.glb": btoa(title) },
});

const asset = (): string =>
  new TextDecoder().decode(folderById("user/mine")?.assets.get("lib/assets/a.glb"));

describe("scenario folders are read once", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("decodes and checks a stored folder once, however often it is listed", async () => {
    const storage = new MemoryStorage();
    await putBrowserFolder(storage, "user/mine", folder("one"));
    const rows = await listScenarios(storage);
    const decode = vi.spyOn(globalThis, "atob");
    const first = folderById("user/mine");
    expect(first).toBeDefined();
    for (let visit = 0; visit < 3; visit += 1) {
      const again = await listScenarios(storage);
      expect(again.every((row, i) => row.name === rows[i]?.name)).toBe(true);
    }
    expect(folderById("user/mine")).toBe(first);
    for (const f of allFolders()) expect(packageOf(f)).toBe(packageOf(f));
    expect(decode).toHaveBeenCalledTimes(0);
  });

  it("shows a save, and a change made by another tab, at once", async () => {
    const storage = new MemoryStorage();
    await putBrowserFolder(storage, "user/mine", folder("one"));
    expect(asset()).toBe("one");
    await putBrowserFolder(storage, "user/mine", folder("two"));
    expect(asset()).toBe("two");
    // Another tab writes the storage itself.
    await storage.putImage(
      "scenarios:browser",
      new Blob([JSON.stringify({ "user/mine": folder("three") })]),
    );
    await loadBrowserFolders(storage);
    expect(asset()).toBe("three");
  });
});
