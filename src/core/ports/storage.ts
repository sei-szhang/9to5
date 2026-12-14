import type { Settings } from "../schema/settings";

/**
 * Persists app data (doc 02 §4). M1 provides settings; buildings, profiles, images,
 * packs and saves are added in M2.
 */
export interface StoragePort {
  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<void>;
}
