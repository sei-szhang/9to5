/**
 * Refresh of one scenario in the editor (SCR-101): the files saved now (the disk, or browser
 * storage) are read again and merged with what the editor holds. Three texts are compared per file:
 * the **baseline** (what was saved when it was loaded), the **disk** (what is saved now) and the
 * editor's own **text**.
 */
type Texts = ReadonlyMap<string, string>;

/** The files with edits in the editor that the disk changed too: they need a decision. */
export function refreshConflicts(baseline: Texts, texts: Texts, disk: Texts): string[] {
  const names = new Set([...baseline.keys(), ...texts.keys(), ...disk.keys()]);
  return [...names]
    .filter((n) => texts.get(n) !== baseline.get(n) && disk.get(n) !== baseline.get(n))
    .filter((n) => texts.get(n) !== disk.get(n))
    .sort();
}

/** Files the editor holds that the disk no longer has: saving writes them again. */
export function missingOnDisk(texts: Texts, disk: Texts): string[] {
  return [...texts.keys()].filter((n) => !disk.has(n)).sort();
}

/** What the editor holds after a refresh. */
export interface Refreshed {
  readonly baseline: Map<string, string>;
  readonly texts: Map<string, string>;
}

/**
 * Applies the disk to the editor. The disk becomes the baseline. A file with no edits takes the
 * disk's text; one the disk no longer has stays in the editor as an unsaved file, so Save writes
 * it again; a file with edits and a changed disk keeps the editor's text on `mine` and takes the
 * disk's on `disk`.
 */
export function applyRefresh(
  baseline: Texts,
  texts: Texts,
  disk: Texts,
  choice: "mine" | "disk",
): Refreshed {
  const conflicts = new Set(refreshConflicts(baseline, texts, disk));
  const out = new Map<string, string>();
  for (const n of new Set([...texts.keys(), ...disk.keys()])) {
    const mine = texts.get(n);
    const theirs = disk.get(n);
    const edited = mine !== baseline.get(n);
    const pick = conflicts.has(n) ? choice === "mine" : edited;
    const text = pick ? (mine ?? theirs) : (theirs ?? mine);
    if (text !== undefined) out.set(n, text);
  }
  return { baseline: new Map(disk), texts: out };
}
