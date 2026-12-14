import { APP_CONFIG, parseSettings, type Logger, type Settings, type StoragePort } from "../core";
import { IDB_STORES, idbGet, idbPut, openDatabase } from "./idb";

const SETTINGS_KEY = "current";

/** IndexedDB implementation of {@link StoragePort} (FR-BLD-01, FR-PLT-03). */
export class IdbStorage implements StoragePort {
  private dbPromise: Promise<IDBDatabase> | undefined;

  constructor(private readonly logger: Logger) {}

  /** Loads settings; invalid or missing data yields defaults and a warning (FR-BLD-03). */
  async getSettings(): Promise<Settings> {
    const raw = await idbGet(await this.db(), IDB_STORES.settings, SETTINGS_KEY);
    const parsed = parseSettings(raw);
    if (parsed.ok) return parsed.value;
    this.logger.warn(
      "storage",
      `Stored settings were invalid and were reset: ${parsed.error.message}`,
    );
    const fallback = parseSettings({});
    if (!fallback.ok) throw new Error("Default settings failed validation");
    return fallback.value;
  }

  /** Validates and stores settings. */
  async saveSettings(settings: Settings): Promise<void> {
    const parsed = parseSettings(settings);
    if (!parsed.ok) throw new Error(parsed.error.message);
    await idbPut(await this.db(), IDB_STORES.settings, SETTINGS_KEY, parsed.value);
  }

  private db(): Promise<IDBDatabase> {
    this.dbPromise ??= openDatabase(APP_CONFIG.dbName, APP_CONFIG.dbVersion, (db) => {
      if (!db.objectStoreNames.contains(IDB_STORES.settings)) {
        db.createObjectStore(IDB_STORES.settings);
      }
    });
    return this.dbPromise;
  }
}
