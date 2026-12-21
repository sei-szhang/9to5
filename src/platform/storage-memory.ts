import {
  StorageError,
  defaultSettings,
  summarizeBuilding,
  type BuildingSpec,
  type BuildingSummary,
  type ImportProfile,
  type PackSummary,
  type SaveGame,
  type SaveSlot,
  type SaveSummary,
  type Settings,
  type StoragePort,
  type StoredPack,
} from "../core";
import {
  checkedBuilding,
  checkedPack,
  checkedProfile,
  checkedSave,
  checkedSettings,
} from "./storage-validation";

/**
 * In-memory {@link StoragePort}: the test fake and the fallback when IndexedDB is unavailable.
 * Stores copies and validates like the IndexedDB adapter.
 */
export class MemoryStorage implements StoragePort {
  private settings: Settings = defaultSettings();
  private readonly buildings = new Map<string, BuildingSpec>();
  private readonly profiles = new Map<string, ImportProfile>();
  private readonly images = new Map<string, Blob>();
  private readonly packs = new Map<string, StoredPack>();
  private readonly saves = new Map<SaveSlot, SaveGame>();

  /** Lists stored buildings, newest first. */
  listBuildings(): Promise<BuildingSummary[]> {
    const list = [...this.buildings.values()].map(summarizeBuilding);
    return Promise.resolve(list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  }

  /** Loads a building or rejects with NOT_FOUND. */
  loadBuilding(id: string): Promise<BuildingSpec> {
    const spec = this.buildings.get(id);
    return spec
      ? Promise.resolve(structuredClone(spec))
      : Promise.reject(new StorageError("NOT_FOUND", `Building ${id} was not found.`));
  }

  /** Validates and stores a building. */
  saveBuilding(spec: BuildingSpec): Promise<void> {
    return this.attempt(() => {
      this.buildings.set(spec.id, structuredClone(checkedBuilding(spec, spec.id)));
    });
  }

  /** Removes a building. */
  deleteBuilding(id: string): Promise<void> {
    this.buildings.delete(id);
    return Promise.resolve();
  }

  /** Loads a profile. */
  loadProfile(id: string): Promise<ImportProfile | undefined> {
    const p = this.profiles.get(id);
    return Promise.resolve(p ? structuredClone(p) : undefined);
  }

  /** Validates and stores a profile. */
  saveProfile(profile: ImportProfile): Promise<void> {
    return this.attempt(() => {
      this.profiles.set(profile.id, structuredClone(checkedProfile(profile)));
    });
  }

  /** Stores a source image by hash. */
  putImage(hash: string, blob: Blob): Promise<void> {
    this.images.set(hash, blob);
    return Promise.resolve();
  }

  /** Reads a source image. */
  getImage(hash: string): Promise<Blob | undefined> {
    return Promise.resolve(this.images.get(hash));
  }

  /** Lists the keys of every stored blob. */
  listImageKeys(): Promise<string[]> {
    return Promise.resolve([...this.images.keys()]);
  }

  /** Removes a stored blob. */
  deleteImage(hash: string): Promise<void> {
    this.images.delete(hash);
    return Promise.resolve();
  }

  /** Returns a copy of the settings. */
  getSettings(): Promise<Settings> {
    return Promise.resolve(structuredClone(this.settings));
  }

  /** Validates and stores settings. */
  saveSettings(settings: Settings): Promise<void> {
    return this.attempt(() => {
      this.settings = structuredClone(checkedSettings(settings));
    });
  }

  /** Lists stored (non-bundled) packs. */
  listPacks(): Promise<PackSummary[]> {
    const list = [...this.packs.values()].map((p) => ({
      id: p.id,
      version: p.version,
      title: p.title,
      bundled: false,
    }));
    return Promise.resolve(list.sort((a, b) => a.id.localeCompare(b.id)));
  }

  /** Loads a stored pack or rejects with NOT_FOUND. */
  loadPack(id: string): Promise<StoredPack> {
    const p = this.packs.get(id);
    return p
      ? Promise.resolve(structuredClone(p))
      : Promise.reject(new StorageError("NOT_FOUND", `Content pack ${id} was not found.`));
  }

  /** Stores a validated pack, replacing any pack with the same ID. */
  savePack(pack: StoredPack): Promise<void> {
    return this.attempt(() => {
      this.packs.set(pack.id, structuredClone(checkedPack(pack)));
    });
  }

  /** Removes a stored pack. */
  deletePack(id: string): Promise<void> {
    this.packs.delete(id);
    return Promise.resolve();
  }

  /** Lists saves by slot order. */
  listSaves(): Promise<SaveSummary[]> {
    const list = [...this.saves.values()].map((s) => ({
      slot: s.slot,
      label: s.label,
      savedAt: s.savedAt,
      buildingId: s.buildingId,
    }));
    return Promise.resolve(list.sort((a, b) => a.slot.localeCompare(b.slot)));
  }

  /** Loads a save slot. */
  loadGame(slot: SaveSlot): Promise<SaveGame | undefined> {
    const s = this.saves.get(slot);
    return Promise.resolve(s ? structuredClone(s) : undefined);
  }

  /** Validates and stores a save in its slot. */
  saveGame(save: SaveGame): Promise<void> {
    return this.attempt(() => {
      this.saves.set(save.slot, structuredClone(checkedSave(save)));
    });
  }

  private attempt(action: () => void): Promise<void> {
    try {
      action();
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  }
}
