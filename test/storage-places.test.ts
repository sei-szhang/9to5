import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resetEverything } from "../src/app/worlds/data";
import { clearPageData } from "../src/platform/local-data";
import { MemoryStorage } from "../src/platform/storage-memory";

/**
 * Where the game may keep something in the browser, and what "Reset everything" does about it
 * (SCR-2441). A file that starts keeping something fails here until the reset covers it.
 */
const PLACES: Readonly<Record<string, string>> = {
  "platform/idb.ts": "the app database: every store is emptied",
  "platform/storage-idb.ts": "the app database: every store is emptied",
  "platform/page-record.ts": "a 9to5 key of localStorage: removed",
  "platform/local-data.ts": "the removing itself",
  "platform/capabilities.ts": "a probe database that it deletes at once",
  "app/worlds/user-folder.ts": "the remembered folder: forgotten",
  "app/diagnostics/spikes/sp2-storage.ts": "SPIKES_DB: deleted",
};

const USES =
  /indexedDB\s*\.\s*open|openDatabase\(|localStorage|sessionStorage|document\.cookie|caches\.open/;

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return sources(path);
    return /\.tsx?$/.test(e.name) && !e.name.endsWith(".test.ts") ? [path] : [];
  });
}

/** The code of a file without its comments. */
const code = (path: string): string =>
  readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");

class FakeStore {
  constructor(private readonly items: Map<string, string>) {}
  get length(): number {
    return this.items.size;
  }
  key(i: number): string | null {
    return [...this.items.keys()][i] ?? null;
  }
  removeItem(key: string): void {
    this.items.delete(key);
  }
}

describe("Reset everything leaves nothing (SCR-2441)", () => {
  it("knows every place that keeps something", () => {
    const found = sources("src")
      .filter((path) => USES.test(code(path)))
      .map((path) => path.replaceAll("\\", "/").replace(/^src\//, ""));
    expect(found.filter((path) => !(path in PLACES))).toEqual([]);
  });

  it("empties the database whatever the keys are called, and forgets the folder", async () => {
    const storage = new MemoryStorage();
    await storage.putImage("some:key-added-later", new Blob(["1"]));
    await storage.putImage("progress:preset/a", new Blob(['{"version":1,"controlsSeen":true}']));
    let forgot = 0;
    let cleared = 0;
    await resetEverything(storage, {
      forgetFolder: () => Promise.resolve(void (forgot += 1)),
      clearPage: () => (cleared += 1),
    });
    expect(await storage.listImageKeys()).toEqual([]);
    expect([forgot, cleared]).toEqual([1, 1]);
  });

  it("removes only the game's own keys from the page's store", () => {
    const items = new Map([
      ["9to5-last-page", "{}"],
      ["9to5-later", "x"],
      ["another-app", "y"],
    ]);
    clearPageData([new FakeStore(items) as unknown as Storage]);
    expect([...items.keys()]).toEqual(["another-app"]);
  });
});
