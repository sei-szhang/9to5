import { checkReferences, formatScenarioProblem, isError, isPackageFile } from "../../workweek";
import { parseJson } from "./bundled";
import { jsonSizeProblems } from "./limits";

/** What the check of a whole scenario found, one line each. */
export interface ReferenceCheck {
  readonly problems: readonly string[];
  /** Places locks keep the player from (SCR-332). */
  readonly warnings: readonly string[];
}

/**
 * The broken links of a scenario as it would be on disk (SCR-100): the `.scnr` names files that
 * are not there, a Manifest element names an id that no bank holds, a room that the blueprint lacks or a
 * GLB that is not in `lib/assets/`. `texts` are the JSON texts by path, `assets` the GLBs. A file
 * that is not valid JSON counts as missing (the editor's own check reports its syntax). `problems`
 * is empty when every link holds; a saved scenario must have none. `warnings` do not stop a save.
 */
export function referenceCheck(
  texts: ReadonlyMap<string, string>,
  assets: ReadonlyMap<string, Uint8Array>,
): ReferenceCheck {
  const pkg = [...texts.keys()].find(isPackageFile);
  if (pkg === undefined) return { problems: [], warnings: [] };
  const docs = new Map<string, unknown>();
  for (const [name, text] of texts) {
    const doc = parseJson(text);
    if (doc !== undefined) docs.set(name, doc);
  }
  const links = checkReferences(
    pkg,
    (name) => {
      const doc = docs.get(name);
      return doc === undefined ? undefined : structuredClone(doc);
    },
    (path) => assets.get(path),
  );
  const found = [...jsonSizeProblems(docs), ...links];
  return {
    problems: found.filter(isError).map(formatScenarioProblem),
    warnings: found.filter((p) => !isError(p)).map(formatScenarioProblem),
  };
}
