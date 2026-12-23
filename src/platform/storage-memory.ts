import {
  StorageError,
  defaultSettings,
  summarizeBuilding,
  type BuildingSpec,
  type BuildingSummary,
  type SaveGame,
  type SaveSlot,
  type SaveSummary,
  type Settings,
  type StoragePort,
} from "../core";
import { checkedBuilding, checkedSave, checkedSettings } from "./storage-validation";

/**
 * In-memory {@link StoragePort}: the test fake and the fallback when IndexedDB is unavailable.
 * Stores copies and validates like the IndexedDB adapter.
 */
export class MemoryStorage implements StoragePort {
  private settings: Settings = defaultSettings();
  private readonly buildings = new Map<string, BuildingSpec>();
  private readonly images = new Map<string, Blob>();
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
