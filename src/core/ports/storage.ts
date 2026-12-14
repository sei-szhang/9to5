import type { BuildingSpec, BuildingSummary } from "../schema/building";
import type { PackSummary, StoredPack } from "../schema/packs";
import type { ImportProfile } from "../schema/profile";
import type { SaveGame, SaveSlot, SaveSummary } from "../schema/save-game";
import type { Settings } from "../schema/settings";

/** Persists buildings, profiles, images, settings, content packs and saves (doc 02 §4, FR-EXT-06). */
export interface StoragePort {
  listBuildings(): Promise<BuildingSummary[]>;
  /** Rejects with a {@link StorageError} when missing or invalid. */
  loadBuilding(id: string): Promise<BuildingSpec>;
  saveBuilding(spec: BuildingSpec): Promise<void>;
  deleteBuilding(id: string): Promise<void>;
  loadProfile(id: string): Promise<ImportProfile | undefined>;
  saveProfile(profile: ImportProfile): Promise<void>;
  putImage(hash: string, blob: Blob): Promise<void>;
  getImage(hash: string): Promise<Blob | undefined>;
  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<void>;
  listPacks(): Promise<PackSummary[]>;
  /** Rejects with a {@link StorageError} when missing. */
  loadPack(id: string): Promise<StoredPack>;
  savePack(pack: StoredPack): Promise<void>;
  deletePack(id: string): Promise<void>;
  listSaves(): Promise<SaveSummary[]>;
  loadGame(slot: SaveSlot): Promise<SaveGame | undefined>;
  saveGame(save: SaveGame): Promise<void>;
}

/** Expected storage failure (missing or invalid record). */
export class StorageError extends Error {
  constructor(
    readonly code: "NOT_FOUND" | "INVALID",
    message: string,
  ) {
    super(message);
    this.name = "StorageError";
  }
}
