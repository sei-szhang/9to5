import { checkReferences, formatScenarioProblem, isPackageFile } from "../../workweek";
import { parseJson } from "./bundled";

/**
 * The broken links of a scenario as it would be on disk (SCR-100): the `.scnr` names files that
 * are not there, a config names an id that no bank holds, a room that the blueprint lacks or a
 * GLB that is not in `lib/assets/`. `texts` are the JSON texts by path, `assets` the GLBs. A file
 * that is not valid JSON counts as missing (the editor's own check reports its syntax). Empty
 * when every link holds; a saved scenario must have none.
 */
export function referenceProblems(
  texts: ReadonlyMap<string, string>,
  assets: ReadonlyMap<string, Uint8Array>,
): string[] {
  const pkg = [...texts.keys()].find(isPackageFile);
  if (pkg === undefined) return [];
  const docs = new Map<string, unknown>();
  for (const [name, text] of texts) {
    const doc = parseJson(text);
    if (doc !== undefined) docs.set(name, doc);
  }
  return checkReferences(
    pkg,
    (name) => {
      const doc = docs.get(name);
      return doc === undefined ? undefined : structuredClone(doc);
    },
    (path) => assets.get(path),
  ).map(formatScenarioProblem);
}
