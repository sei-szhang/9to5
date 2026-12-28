import type { BuildingSpec, BuildingSummary } from "../schema/building";
import type { Settings } from "../schema/settings";

/** Persists buildings, images and settings (doc 02 §4). */
export interface StoragePort {
  listBuildings(): Promise<BuildingSummary[]>;
  /** Rejects with a {@link StorageError} when missing or invalid. */
  loadBuilding(id: string): Promise<BuildingSpec>;
  saveBuilding(spec: BuildingSpec): Promise<void>;
  deleteBuilding(id: string): Promise<void>;
  putImage(hash: string, blob: Blob): Promise<void>;
  getImage(hash: string): Promise<Blob | undefined>;
  /** Keys of every stored blob (the blob store also keeps world data and progress). */
  listImageKeys(): Promise<string[]>;
  /** Removes a stored blob; nothing happens when the key is unknown. */
  deleteImage(hash: string): Promise<void>;
  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<void>;
  /** Removes everything: every record of every kind, settings included. */
  clear(): Promise<void>;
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
