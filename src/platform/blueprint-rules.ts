/** File name extensions accepted as floor plan screenshots (doc 06 step 1). */
export const BLUEPRINT_EXTENSIONS: readonly string[] = [".png", ".webp", ".jpg", ".jpeg"];

/** True when a file name looks like a screenshot the importer accepts. Hidden files are skipped. */
export function isBlueprintImageName(name: string): boolean {
  if (name.startsWith(".")) return false;
  const lower = name.toLowerCase();
  return BLUEPRINT_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/** Natural, case-insensitive name order, so "floor2" sorts before "floor10". */
export function compareBlueprintNames(a: string, b: string): number {
  return a.localeCompare(b, "en", { numeric: true, sensitivity: "base" });
}
