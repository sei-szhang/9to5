import {
  StorageError,
  parseBuilding,
  parseSaveGame,
  parseSettings,
  type BuildingSpec,
  type SaveGame,
  type Settings,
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
