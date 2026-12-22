import { describe, expect, it } from "vitest";
import { Logger, defaultSettings } from "../core";
import { MemoryStorage } from "../platform";
import { SettingsController } from "./settings-controller";

describe("SettingsController (FR-PLT-01)", () => {
  it("loads, saves and redacts the API key from logs", async () => {
    const logger = new Logger({ now: () => 0 }, 20);
    const controller = new SettingsController(new MemoryStorage(), logger);
    await controller.load();
    expect(controller.settings.value).toEqual(defaultSettings());

    const next = defaultSettings();
    next.llm.apiKey = "sk-super-secret";
    await controller.save(next);
    next.llm.apiKey = "mutated";
    expect(controller.settings.value.llm.apiKey).toBe("sk-super-secret");

    logger.warn("llm", "request with sk-super-secret failed");
    expect(logger.exportText()).not.toContain("sk-super-secret");
  });

  it("shows a previewed draft without storing it", async () => {
    const storage = new MemoryStorage();
    const controller = new SettingsController(storage, new Logger({ now: () => 0 }, 20));
    const draft = defaultSettings();
    draft.graphics.lowWalls = true;
    controller.preview(draft);
    expect(controller.shown.value.graphics.lowWalls).toBe(true);
    expect(controller.settings.value.graphics.lowWalls).toBe(false);
    expect((await storage.getSettings()).graphics.lowWalls).toBe(false);
    controller.preview(undefined);
    expect(controller.shown.value).toEqual(defaultSettings());
  });
});
