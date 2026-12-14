import { describe, expect, it } from "vitest";
import { defaultSettings } from "../core";
import { MemoryStorage } from "./storage-memory";

describe("MemoryStorage (FR-PLT-03)", () => {
  it("round-trips settings as copies", async () => {
    const storage = new MemoryStorage();
    const settings = defaultSettings();
    settings.graphics.quality = "high";
    await storage.saveSettings(settings);
    settings.graphics.quality = "low";
    expect((await storage.getSettings()).graphics.quality).toBe("high");
  });

  it("FR-BLD-03 rejects invalid settings", async () => {
    const storage = new MemoryStorage();
    const bad = { ...defaultSettings(), ui: { units: "cubits" } } as unknown as ReturnType<
      typeof defaultSettings
    >;
    await expect(storage.saveSettings(bad)).rejects.toThrow("ui.units");
  });
});
