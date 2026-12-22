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

/** The schema of a format at its current version; undefined for an unknown format. */
export function schemaDoc(format: string): SchemaDoc | undefined {
  if (format === "9to5-blueprint")
    return { name: "9to5-blueprint.v2.schema.json", text: floorSchemaText };
  const version = currentVersion(format);
  const found = bundledSchemas().find((s) => s.format === format && s.version === version);
  if (!found) return undefined;
  return {
    name: `${format.replace(/^9to5-/, "")}.v${String(found.version)}.schema.json`,
    text: JSON.stringify(found.doc, null, 2),
  };
}

/**
 * Every schema a file must match: its format's, and for a puzzle bank also its game's schema
 * (the scenario loader checks both).
 */
export function schemaDocsFor(format: string, doc: unknown): readonly SchemaDoc[] {
  const main = schemaDoc(format);
  if (!main) return [];
  const game = (doc as { gameType?: unknown } | null)?.gameType;
  if (format !== "9to5-puzzle-bank" || typeof game !== "string") return [main];
  const name = moduleSchemaName(game);
  const extra = name === undefined ? undefined : schemaDoc(`9to5-${name}`);
  return extra ? [main, extra] : [main];
}
