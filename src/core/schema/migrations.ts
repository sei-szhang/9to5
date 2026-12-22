import { domainError, err, ok, type Result } from "../result";

/** Upgrades a document from version `n` to `n + 1`. */
export type MigrationStep = (doc: Record<string, unknown>) => Record<string, unknown>;

/** Ordered migrations for one document kind (FR-BLD-03). `steps[n]` migrates n → n + 1. */
export interface MigrationChain {
  readonly kind: string;
  readonly current: number;
  readonly steps: Readonly<Record<number, MigrationStep>>;
}

/** `value` without the keys in `keys`; anything that is not an object is returned as it is. */
function without(value: unknown, ...keys: readonly string[]): unknown {
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(Object.entries(value).filter(([k]) => !keys.includes(k)));
}

/** v2 → v3: rooms lose `restricted`, doors `secure`, floors `restrictedAreas`. */
const dropRestricted: MigrationStep = (doc) => {
  if (!Array.isArray(doc.floors)) return doc;
  const floors = doc.floors.map((raw: unknown) => {
    if (typeof raw !== "object" || raw === null) return raw;
    const f = without(raw, "restrictedAreas") as Record<string, unknown>;
    const strip = (list: unknown, key: string): unknown =>
      Array.isArray(list) ? list.map((x) => without(x, key)) : list;
    return { ...f, rooms: strip(f.rooms, "restricted"), doors: strip(f.doors, "secure") };
  });
  return { ...doc, floors };
};

/**
 * Building migrations. Version 1 is the first released version; v2 adds the optional
 * `worldScale` override (SCR-021), so 1 → 2 changes no data (absent = auto). v3 drops secure doors
 * and restricted rooms and areas: locks come from a scenario's Access config (SCR-200).
 */
export const BUILDING_MIGRATIONS: MigrationChain = {
  kind: "building",
  current: 3,
  steps: { 1: (doc) => doc, 2: dropRestricted },
};
/** Import profile migrations. */
export const PROFILE_MIGRATIONS: MigrationChain = { kind: "profile", current: 1, steps: {} };
/** Save game migrations. */
export const SAVE_MIGRATIONS: MigrationChain = { kind: "save", current: 1, steps: {} };

/**
 * Detects `schemaVersion` and applies migrations in order (doc 03 §7). Documents newer than
 * this app, or without a version, are rejected.
 */
export function migrate(data: unknown, chain: MigrationChain): Result<Record<string, unknown>> {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return err(domainError("MIGRATION_NOT_OBJECT", `The ${chain.kind} is not a JSON object.`));
  }
  let doc = data as Record<string, unknown>;
  const version = doc.schemaVersion;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    return err(
      domainError("MIGRATION_NO_VERSION", `The ${chain.kind} has no valid schemaVersion.`),
    );
  }
  if (version > chain.current) {
    return err(
      domainError(
        "MIGRATION_TOO_NEW",
        `The ${chain.kind} uses schema version ${version}; this app supports up to ${chain.current}. Update 9to5.`,
      ),
    );
  }
  for (let v = version; v < chain.current; v += 1) {
    const step = chain.steps[v];
    if (!step) {
      return err(
        domainError(
          "MIGRATION_MISSING",
          `No migration from ${chain.kind} version ${v} to ${v + 1}.`,
        ),
      );
    }
    doc = { ...step(doc), schemaVersion: v + 1 };
  }
  return ok(doc);
}
