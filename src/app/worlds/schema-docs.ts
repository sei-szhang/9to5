import { moduleSchemaName } from "../../workweek";
import floorSchemaText from "../../../docs/blueprint-spec/9to5-blueprint.v2.schema.json?raw";
import { bundledSchemas } from "../../workweek";
import { currentVersion } from "./versions";

/** One JSON Schema file as the editor shows it and an AI receives it. */
export interface SchemaDoc {
  /** The file name, such as `setup.v3.schema.json`. */
  readonly name: string;
  readonly text: string;
}

/** The schema of a format, at its current version unless told; undefined for an unknown format. */
export function schemaDoc(format: string, version = currentVersion(format)): SchemaDoc | undefined {
  if (format === "9to5-blueprint")
    return { name: "9to5-blueprint.v2.schema.json", text: floorSchemaText };
  const found = bundledSchemas().find((s) => s.format === format && s.version === version);
  if (!found) return undefined;
  return {
    name: `${format.replace(/^9to5-/, "")}.v${String(found.version)}.schema.json`,
    text: JSON.stringify(found.doc, null, 2),
  };
}

/**
 * Every schema a file must match: its format's, and for a puzzle bank also its game's schema
 * (the world loader checks both).
 */
export function schemaDocsFor(format: string, doc: unknown): readonly SchemaDoc[] {
  // A version 1 characters file still loads, so it is checked against its own schema (SCR-851).
  const own = (doc as { version?: unknown } | null)?.version;
  const main = schemaDoc(format, format === "9to5-characters" && own === 1 ? 1 : undefined);
  if (!main) return [];
  const game = (doc as { gameType?: unknown } | null)?.gameType;
  if (format !== "9to5-puzzle-bank" || typeof game !== "string") return [main];
  const name = moduleSchemaName(game);
  const extra = name === undefined ? undefined : schemaDoc(`9to5-${name}`);
  return extra ? [main, extra] : [main];
}
