import {
  APP_CONFIG,
  StorageError,
  parseSettings,
  summarizeBuilding,
  type BuildingSpec,
  type BuildingSummary,
  type ImportProfile,
  type Logger,
  type PackSummary,
  type SaveGame,
  type SaveSlot,
  type SaveSummary,
  type Settings,
  type StoragePort,
  type StoredPack,
} from "../core";
import { IDB_STORES, requestToPromise, idbGet, idbGetAll, idbWrite, openDatabase } from "./idb";
import {
  checkedBuilding,
  checkedPack,
  checkedProfile,
  checkedSave,
  checkedSettings,
} from "./storage-validation";

const SETTINGS_KEY = "current";

/** IndexedDB implementation of {@link StoragePort} (FR-BLD-01, FR-PLT-03). Validates on read and write. */
export class IdbStorage implements StoragePort {
  private dbPromise: Promise<IDBDatabase> | undefined;

  constructor(private readonly logger: Logger) {}

  /** Lists buildings, newest first. Invalid records are skipped with a warning. */
  async listBuildings(): Promise<BuildingSummary[]> {
    const list: BuildingSummary[] = [];
    for (const raw of await idbGetAll(await this.db(), IDB_STORES.buildings)) {
      try {
        list.push(summarizeBuilding(checkedBuilding(raw, "?")));
      } catch (error) {
        this.logger.warn("storage", `Skipped an invalid building: ${String(error)}`);
      }
    }
    return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  /** Loads and validates a building. */
  async loadBuilding(id: string): Promise<BuildingSpec> {
    const raw = await idbGet(await this.db(), IDB_STORES.buildings, id);
    if (raw === undefined) throw new StorageError("NOT_FOUND", `Building ${id} was not found.`);
    return checkedBuilding(raw, id);
  }

  /** Validates and stores a building. */
  async saveBuilding(spec: BuildingSpec): Promise<void> {
    const checked = checkedBuilding(spec, spec.id);
    await idbWrite(await this.db(), IDB_STORES.buildings, (s) => s.put(checked, checked.id));
  }

  /** Removes a building. */
  async deleteBuilding(id: string): Promise<void> {
    await idbWrite(await this.db(), IDB_STORES.buildings, (s) => s.delete(id));
  }

  /** Loads a profile. */
  async loadProfile(id: string): Promise<ImportProfile | undefined> {
    const raw = await idbGet(await this.db(), IDB_STORES.profiles, id);
    return raw === undefined ? undefined : checkedProfile(raw);
  }

  /** Validates and stores a profile. */
  async saveProfile(profile: ImportProfile): Promise<void> {
    const checked = checkedProfile(profile);
    await idbWrite(await this.db(), IDB_STORES.profiles, (s) => s.put(checked, checked.id));
  }

  /** Stores a source image (kept only on this machine, doc 12). */
  async putImage(hash: string, blob: Blob): Promise<void> {
    await idbWrite(await this.db(), IDB_STORES.images, (s) => s.put(blob, hash));
  }

  /** Reads a source image. */
  async getImage(hash: string): Promise<Blob | undefined> {
    const raw = await idbGet(await this.db(), IDB_STORES.images, hash);
    return raw instanceof Blob ? raw : undefined;
  }

  /** Lists the keys of every stored blob. */
  async listImageKeys(): Promise<string[]> {
    const db = await this.db();
    const keys = await requestToPromise(
      db.transaction(IDB_STORES.images, "readonly").objectStore(IDB_STORES.images).getAllKeys(),
    );
    return keys.map(String);
  }

  /** Removes a stored blob. */
  async deleteImage(hash: string): Promise<void> {
    await idbWrite(await this.db(), IDB_STORES.images, (s) => s.delete(hash));
  }

  /** Loads settings; invalid or missing data yields defaults and a warning (FR-BLD-03). */
  async getSettings(): Promise<Settings> {
    const raw = await idbGet(await this.db(), IDB_STORES.settings, SETTINGS_KEY);
    const parsed = parseSettings(raw);
    if (parsed.ok) return parsed.value;
    this.logger.warn(
      "storage",
      `Stored settings were invalid and were reset: ${parsed.error.message}`,
    );
    return checkedSettings({});
  }

  /** Validates and stores settings. */
  async saveSettings(settings: Settings): Promise<void> {
    const checked = checkedSettings(settings);
    await idbWrite(await this.db(), IDB_STORES.settings, (s) => s.put(checked, SETTINGS_KEY));
  }

  /** Lists stored packs. */
  async listPacks(): Promise<PackSummary[]> {
    const raw = (await idbGetAll(await this.db(), IDB_STORES.packs)) as StoredPack[];
    return raw
      .map((p) => ({ id: p.id, version: p.version, title: p.title, bundled: false }))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  /** Loads a stored pack. */
  async loadPack(id: string): Promise<StoredPack> {
    const raw = (await idbGet(await this.db(), IDB_STORES.packs, id)) as StoredPack | undefined;
    if (!raw) throw new StorageError("NOT_FOUND", `Content pack ${id} was not found.`);
    return checkedPack(raw);
  }

  /** Stores a pack validated by `content`. */
  async savePack(pack: StoredPack): Promise<void> {
    const checked = checkedPack(pack);
    await idbWrite(await this.db(), IDB_STORES.packs, (s) => s.put(checked, checked.id));
  }

  /** Removes a stored pack. */
  async deletePack(id: string): Promise<void> {
    await idbWrite(await this.db(), IDB_STORES.packs, (s) => s.delete(id));
  }

  /** Lists saves by slot. */
  async listSaves(): Promise<SaveSummary[]> {
    const raw = (await idbGetAll(await this.db(), IDB_STORES.saves)) as SaveGame[];
    return raw
      .map((s) => ({ slot: s.slot, label: s.label, savedAt: s.savedAt, buildingId: s.buildingId }))
      .sort((a, b) => a.slot.localeCompare(b.slot));
  }

  /** Loads a save slot. */
  async loadGame(slot: SaveSlot): Promise<SaveGame | undefined> {
    const raw = await idbGet(await this.db(), IDB_STORES.saves, slot);
    return raw === undefined ? undefined : checkedSave(raw);
  }

  /** Validates and stores a save. */
  async saveGame(save: SaveGame): Promise<void> {
    const checked = checkedSave(save);
    await idbWrite(await this.db(), IDB_STORES.saves, (s) => s.put(checked, checked.slot));
  }

  /** Opens the database, creating any store added since the stored version (M1 had settings only). */
  private db(): Promise<IDBDatabase> {
    this.dbPromise ??= openDatabase(APP_CONFIG.dbName, APP_CONFIG.dbVersion, (db, oldVersion) => {
      for (const store of Object.values(IDB_STORES)) {
        if (!db.objectStoreNames.contains(store)) db.createObjectStore(store);
      }
      if (oldVersion > 0)
        this.logger.info("storage", `Upgraded the database from version ${oldVersion}.`);
    });
    return this.dbPromise;
  }
}
