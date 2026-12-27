import floorSchemaText from "../../../docs/blueprint-spec/9to5-blueprint.v3.schema.json?raw";
import { latestVersion, PACKAGE_FORMAT, PACKAGE_VERSION } from "../../workweek";
import { infoOf, peekFormat } from "./formats";

/** A file whose `format` or `version` does not match the schemas this build knows. */
export interface VersionProblem {
  readonly file: string;
  readonly message: string;
}

/** The format id the blueprint had before it was renamed (SCR-061). */
const LEGACY_BLUEPRINT_FORMAT = "9to5-floorplan";

/** What changed in a format's versions, for files made before the change. */
const UPGRADE_HINTS: Readonly<Record<string, string>> = {
  "9to5-scenarios":
    'Version 3 keeps the characters in their own file: open Characters in the Manifest and press "Move the characters to their own file". ',
  "9to5-blueprint":
    'For a world of yours, press "Upgrade a copy" at the top of the World Editor; the original is not changed. Version 3 gives every floor and space a "label" and an optional "description" in place of "name", and the file a "simplename": set "version" to 3. ',
};

const FIX = "Fix it by hand, or give it to an AI with the zip from its Create from AI tab.";

/** The version of the blueprint schema (`const` in the schema file). */
const FLOOR_VERSION = ((): number => {
  const doc = JSON.parse(floorSchemaText) as { properties?: { version?: { const?: number } } };
  return doc.properties?.version?.const ?? 1;
})();

/** The current schema version of a format, or undefined when the format is unknown. */
export function currentVersion(format: string): number | undefined {
  // The .world has a JSON Schema like every other file; fall back to the code's version.
  if (format === PACKAGE_FORMAT) return latestVersion(format) ?? PACKAGE_VERSION;
  if (format === "9to5-blueprint") return FLOOR_VERSION;
  return latestVersion(format);
}

/** Old versions that load as they are, so they are no problem (SCR-851). */
const stillLoads = (format: string, version: number): boolean =>
  format === "9to5-characters" && version === 1;

/**
 * Checks each file's own `format` and `version` against the current schemas, so a world made
 * for an older (or newer) 9to5 shows a clear message instead of failing later (SCR-054). Files
 * that are not valid JSON are left to Validate JSON.
 */
export function checkVersions(texts: ReadonlyMap<string, string>): VersionProblem[] {
  const out: VersionProblem[] = [];
  for (const [file, text] of texts) {
    const { format, version, parsed } = peekFormat(text);
    if (!parsed) continue;
    if (format === undefined) {
      out.push({
        file,
        message: `${file} has no "format" field, so 9to5 cannot tell what it is. ${FIX}`,
      });
      continue;
    }
    const current = infoOf(format) ? currentVersion(format) : undefined;
    if (format === LEGACY_BLUEPRINT_FORMAT) {
      out.push({
        file,
        message: `${file} uses the old format "${LEGACY_BLUEPRINT_FORMAT}". The floor spec is now called the blueprint: change "format" to "9to5-blueprint" and put the file in bp/. ${FIX}`,
      });
    } else if (current === undefined) {
      out.push({
        file,
        message: `${file} has the format "${format}", which this 9to5 does not know. ${FIX}`,
      });
    } else if (typeof version !== "number") {
      out.push({
        file,
        message: `${file} has no numeric "version"; the current ${format} is version ${String(current)}. ${FIX}`,
      });
    } else if (version < current && !stillLoads(format, version)) {
      out.push({
        file,
        message: `${file} is ${format} version ${String(version)}, but the current schema is version ${String(current)}. ${UPGRADE_HINTS[format] ?? ""}${FIX}`,
      });
    } else if (version > current) {
      out.push({
        file,
        message: `${file} is ${format} version ${String(version)}, newer than this 9to5 supports (version ${String(current)}). Update 9to5, or ${FIX.toLowerCase()}`,
      });
    }
  }
  return out;
}
