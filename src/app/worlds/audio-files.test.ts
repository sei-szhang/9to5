import { describe, expect, it } from "vitest";
import { dirOf } from "../../workweek";
import { bundledFolders } from "./bundled";

describe("shipped worlds' audio", () => {
  it("has a file for every clip an audio bank lists (SCR-1734)", () => {
    const missing: string[] = [];
    let checked = 0;
    for (const folder of bundledFolders()) {
      for (const [path, doc] of folder.files) {
        if (!path.endsWith(".world")) continue;
        const bank = (doc as { library?: { audioBank?: string } }).library?.audioBank;
        if (bank === undefined) continue;
        const { clips } = folder.files.get(bank) as { clips: { file: string }[] };
        for (const clip of clips) {
          const file = dirOf(bank) + clip.file;
          checked += 1;
          if (!folder.assets.has(file) && !folder.songs?.has(file))
            missing.push(`${folder.id}: ${file}`);
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  });
});
