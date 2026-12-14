import { defaultSettings, parseSettings, type Settings, type StoragePort } from "../core";

/** In-memory {@link StoragePort}: the test fake and the fallback when IndexedDB is unavailable. */
export class MemoryStorage implements StoragePort {
  private settings: Settings = defaultSettings();

  /** Returns a copy of the stored settings. */
  getSettings(): Promise<Settings> {
    return Promise.resolve(structuredClone(this.settings));
  }

  /** Validates and stores a copy of the settings. */
  saveSettings(settings: Settings): Promise<void> {
    const parsed = parseSettings(settings);
    if (!parsed.ok) return Promise.reject(new Error(parsed.error.message));
    this.settings = structuredClone(parsed.value);
    return Promise.resolve();
  }
}
