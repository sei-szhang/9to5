import { describe, expect, it } from "vitest";
import { MemoryStorage } from "../../platform";
import { loadPreset } from "../../../test/helpers/presets";
import { loadPlayable } from "./building-catalog";

describe("saved buildings in the Play lobby", () => {
  it("loads a building saved in browser storage", async () => {
    const storage = new MemoryStorage();
    const saved = { ...loadPreset("preset-floor-1"), id: "mine", name: "My office" };
    await storage.saveBuilding(saved);
    expect((await loadPlayable(storage, "mine")).name).toBe("My office");
  });
});
