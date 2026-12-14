import {
  StorageError,
  parseBuilding,
  parseProfile,
  parseSaveGame,
  parseSettings,
  type BuildingSpec,
  type ImportProfile,
  type SaveGame,
  type Settings,
  type StoredPack,
} from "../core";

/** Validates a building read from or written to storage (FR-BLD-03). */
export function checkedBuilding(data: unknown, id: string): BuildingSpec {
  const parsed = parseBuilding(data);
  if (!parsed.ok) {
    const detail = parsed.error.issues[0]?.message ?? "";
    throw new StorageError(
      "INVALID",
      `Building ${id} is invalid: ${parsed.error.message} ${detail}`.trim(),
    );
  }
  return parsed.value;
}

/** Validates an import profile. */
export function checkedProfile(data: unknown): ImportProfile {
  const parsed = parseProfile(data);
  if (!parsed.ok)
    throw new StorageError("INVALID", `Import profile is invalid: ${parsed.error.message}`);
  return parsed.value;
}

/** Validates a save game. */
export function checkedSave(data: unknown): SaveGame {
  const parsed = parseSaveGame(data);
  if (!parsed.ok) throw new StorageError("INVALID", `Save is invalid: ${parsed.error.message}`);
  return parsed.value;
}

/** Validates settings. */
export function checkedSettings(data: unknown): Settings {
  const parsed = parseSettings(data);
  if (!parsed.ok) throw new StorageError("INVALID", parsed.error.message);
  return parsed.value;
}

/** Checks the storage envelope of a pack; the pack itself was validated by `content` (D-021). */
export function checkedPack(pack: StoredPack): StoredPack {
  const fields = [pack.id, pack.version, pack.title, pack.importedAt];
  if (
    fields.some((f) => typeof f !== "string" || f === "") ||
    typeof pack.data !== "object" ||
    pack.data === null
  ) {
    throw new StorageError("INVALID", "Content pack record is incomplete.");
  }
  return pack;
}
