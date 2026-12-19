import { describe, expect, it } from "vitest";
import { MemoryStorage } from "../../platform";
import { loadPreset } from "../../../test/helpers/presets";
import { listPlayable, loadPlayable } from "./building-catalog";

describe("saved buildings in the Play lobby", () => {
  it("lists buildings saved in browser storage and loads them", async () => {
    const storage = new MemoryStorage();
    expect(await listPlayable(storage)).toEqual([]);
    const saved = { ...loadPreset("preset-floor-1"), id: "mine", name: "My office" };
    await storage.saveBuilding(saved);
    const list = await listPlayable(storage);
    expect(list.map((b) => b.name)).toEqual(["My office"]);
    expect((await loadPlayable(storage, "mine")).name).toBe("My office");
  });
});
