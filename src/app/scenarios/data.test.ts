import { describe, expect, it, vi } from "vitest";
import { MemoryStorage } from "../../platform/storage-memory";
import { BROWSER_FOLDERS_KEY } from "./browser";
import { DATA_CATEGORIES, describeData, resetData, type DataActions } from "./data";
import { emptyProgress, loadProgress, recordDay, saveProgress, updateProgress } from "./progress";

const CTX = { settingsChanged: true, folderName: "user" };

async function filled(): Promise<MemoryStorage> {
  const s = new MemoryStorage();
  await s.putImage(BROWSER_FOLDERS_KEY, new Blob([JSON.stringify({ "user/a": {}, "user/b": {} })]));
  for (const id of ["user/a", "user/b"]) {
    await updateProgress(s, id, (p) =>
      recordDay(p, { variant: "v", pp: 5, epGain: 4, at: "t", day: 1 }),
    );
  }
  return s;
}

describe("cached data categories (round-3b 19)", () => {
  it("counts each category", async () => {
    const entries = await describeData(await filled(), CTX);
    expect(entries.map((e) => e.id)).toEqual([...DATA_CATEGORIES]);
    expect(entries.map((e) => e.count)).toEqual([2, 2, 1, 1]);
    const none = await describeData(new MemoryStorage(), {
      settingsChanged: false,
      folderName: undefined,
    });
    expect(none.map((e) => e.count)).toEqual([0, 0, 0, 0]);
  });

  it("resets scores without touching anything else", async () => {
    const s = await filled();
    const actions: DataActions = { resetSettings: vi.fn(), forgetFolder: vi.fn() };
    await resetData(s, ["progress"], actions);
    expect(await loadProgress(s, "user/a")).toEqual(emptyProgress());
    expect(await s.listImageKeys()).toEqual([BROWSER_FOLDERS_KEY]);
    expect(actions.resetSettings).not.toHaveBeenCalled();
  });

  it("resets scenarios, settings and the folder grant, and everything at once", async () => {
    const s = await filled();
    const actions: DataActions = { resetSettings: vi.fn(), forgetFolder: vi.fn() };
    await resetData(s, ["scenarios"], actions);
    expect(await s.getImage(BROWSER_FOLDERS_KEY)).toBeUndefined();
    expect((await loadProgress(s, "user/a")).ep).toBe(4);
    await resetData(s, [...DATA_CATEGORIES], actions);
    expect(await s.listImageKeys()).toEqual([]);
    expect(actions.resetSettings).toHaveBeenCalledTimes(1);
    expect(actions.forgetFolder).toHaveBeenCalledTimes(1);
    await saveProgress(s, "user/a", emptyProgress());
  });
});
