import type { z } from "zod";
import { domainError, err, ok, type DomainError, type Result } from "../result";
import { buildingSchema, type BuildingSpec } from "./building";
import { checkBuildingInvariants, type BuildingIssue, type InvariantOptions } from "./invariants";
import {
  BUILDING_MIGRATIONS,
  PROFILE_MIGRATIONS,
  SAVE_MIGRATIONS,
  migrate,
  type MigrationChain,
} from "./migrations";
import { profileSchema, type ImportProfile } from "./profile";
import { saveGameSchema, type SaveGame } from "./save-game";

/** Why a persisted document could not be loaded, with every problem found. */
export interface LoadFailure extends DomainError {
  readonly issues: readonly BuildingIssue[];
}

/** Maximum number of schema issues reported (the first ones are the useful ones). */
const MAX_REPORTED_ISSUES = 50;

/** Runs migrate → schema validation for any persisted document kind (doc 03 §7). */
export function parseDocument<S extends z.ZodType>(
  data: unknown,
  chain: MigrationChain,
  schema: S,
): Result<z.infer<S>, LoadFailure> {
  const migrated = migrate(data, chain);
  if (!migrated.ok) return err({ ...migrated.error, issues: [] });
  const parsed = schema.safeParse(migrated.value);
  if (parsed.success) return ok(parsed.data);
  const issues = parsed.error.issues.slice(0, MAX_REPORTED_ISSUES).map((issue) => ({
    code: "SCHEMA",
    message: `${issue.path.join(".") || chain.kind}: ${issue.message}`,
  }));
  return err({
    ...domainError(
      "SCHEMA_INVALID",
      `The ${chain.kind} does not match the schema (${parsed.error.issues.length} problems).`,
    ),
    issues,
  });
}

/** Loads a building: migrate → validate → check invariants (FR-BLD-03). */
export function parseBuilding(
  data: unknown,
  options: InvariantOptions = {},
): Result<BuildingSpec, LoadFailure> {
  const parsed = parseDocument(data, BUILDING_MIGRATIONS, buildingSchema);
  if (!parsed.ok) return parsed;
  const issues = checkBuildingInvariants(parsed.value, options);
  if (issues.length > 0) {
    return err({
      ...domainError(
        "INVARIANT_VIOLATED",
        `The building has ${issues.length} consistency problems.`,
      ),
      issues,
    });
  }
  return ok(parsed.value);
}

/** Loads an import profile. */
export function parseProfile(data: unknown): Result<ImportProfile, LoadFailure> {
  return parseDocument(data, PROFILE_MIGRATIONS, profileSchema);
}

/** Loads a saved game. */
export function parseSaveGame(data: unknown): Result<SaveGame, LoadFailure> {
  return parseDocument(data, SAVE_MIGRATIONS, saveGameSchema);
}
