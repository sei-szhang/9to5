import { describe, expect, it } from "vitest";
import {
  readTree,
  readUserFolders,
  removeScenarioDir,
  safePath,
  storageLabel,
  userDirOf,
  writeScenarioFiles,
  type DirEntry,
  type FileEntry,
} from "./user-folder";
import { scenarioInTree, withPackageName } from "./store";
import { makeZip, readZip } from "./zip";

/** An in-memory folder with the parts of the File System Access API the game uses. */
class FakeDir implements DirEntry {
  readonly kind = "directory" as const;
  readonly children = new Map<string, FakeDir | FakeFile>();
  constructor(readonly name: string) {}
  async *entries(): AsyncIterable<[string, FakeDir | FakeFile]> {
    await Promise.resolve();
    for (const e of [...this.children]) yield e;
  }
  getDirectoryHandle(name: string, o?: { create?: boolean }): Promise<FakeDir> {
    const e = this.children.get(name);
    if (e instanceof FakeDir) return Promise.resolve(e);
    if (e || !o?.create) return Promise.reject(new DOMException("missing", "NotFoundError"));
    const d = new FakeDir(name);
    this.children.set(name, d);
    return Promise.resolve(d);
  }
  getFileHandle(name: string, o?: { create?: boolean }): Promise<FakeFile> {
    const e = this.children.get(name);
    if (e instanceof FakeFile) return Promise.resolve(e);
    if (e || !o?.create) return Promise.reject(new DOMException("missing", "NotFoundError"));
    const f = new FakeFile(name, new Uint8Array());
    this.children.set(name, f);
    return Promise.resolve(f);
  }
  removeEntry(name: string): Promise<void> {
    this.children.delete(name);
    return Promise.resolve();
  }
  /** Adds a file at a path, making folders. */
  put(path: string, data: string | Uint8Array): this {
    const [head = "", ...rest] = path.split("/");
    if (rest.length === 0) {
      this.children.set(head, new FakeFile(head, typeof data === "string" ? enc(data) : data));
      return this;
    }
    const next = this.children.get(head);
    const dir = next instanceof FakeDir ? next : new FakeDir(head);
    this.children.set(head, dir);
    dir.put(rest.join("/"), data);
    return this;
  }
}

class FakeFile implements FileEntry {
  readonly kind = "file" as const;
  constructor(
    readonly name: string,
    public data: Uint8Array,
  ) {}
  getFile(): Promise<{ text(): Promise<string>; arrayBuffer(): Promise<ArrayBuffer> }> {
    const bytes = this.data;
    return Promise.resolve({
      text: () => Promise.resolve(new TextDecoder().decode(bytes)),
      arrayBuffer: () => Promise.resolve(bytes.slice().buffer),
    });
  }
  createWritable(): Promise<{
    write(d: string | Uint8Array): Promise<void>;
    close(): Promise<void>;
  }> {
    return Promise.resolve({
      write: (d: string | Uint8Array) => {
        this.data = typeof d === "string" ? enc(d) : d;
        return Promise.resolve();
      },
      close: () => Promise.resolve(),
    });
  }
}

const enc = (t: string): Uint8Array => new TextEncoder().encode(t);

describe("the content/user folder (SCR-050)", () => {
  it("reads each scenario folder with its lib/ and cfg/ files and GLBs", async () => {
    const root = new FakeDir("user")
      .put("mine/mine.scnr", '{"format":"9to5-scenario"}')
      .put("mine/bp/blueprint.json", "{}")
      .put("mine/lib/people-bank.json", '{"a":1}')
      .put("mine/lib/assets/chair.glb", new Uint8Array([1, 2]))
      .put("mine/cfg/setup.json", "not json")
      .put("mine/.DS_Store", "x")
      .put("mine/notes.txt", "x")
      .put("README.md", "x");
    const [folder, ...rest] = await readUserFolders(root);
    expect(rest).toEqual([]);
    expect(folder?.id).toBe("user/mine");
    expect([...(folder?.files.keys() ?? [])].sort()).toEqual([
      "bp/blueprint.json",
      "lib/people-bank.json",
      "mine.scnr",
    ]);
    expect(folder?.assets.get("lib/assets/chair.glb")).toEqual(new Uint8Array([1, 2]));
  });

  it("writes files into sub-folders, refuses unsafe paths, and deletes a whole folder", async () => {
    const root = new FakeDir("user");
    await writeScenarioFiles(
      root,
      "new-one",
      new Map([
        ["new-one.scnr", "{}"],
        ["cfg/setup.json", '{"b":2}'],
        ["../escape.json", "{}"],
      ]),
      new Map([["lib/assets/x.glb", new Uint8Array([7])]]),
    );
    const tree = await readTree(await root.getDirectoryHandle("new-one"));
    expect([...tree.texts.keys()].sort()).toEqual(["cfg/setup.json", "new-one.scnr"]);
    expect(tree.binaries.get("lib/assets/x.glb")).toEqual(new Uint8Array([7]));
    expect(root.children.has("escape.json")).toBe(false);
    await removeScenarioDir(root, "new-one");
    expect(await readUserFolders(root)).toEqual([]);
    expect(safePath("a/b.json")).toBe(true);
    expect(safePath("a/../b.json")).toBe(false);
    expect(safePath("/b.json")).toBe(false);
  });

  it("uses content/user when the player picks the content folder or the repository", async () => {
    const repo = new FakeDir("9to5")
      .put("content/preset/x/x.scnr", "{}")
      .put("content/user/a/a.scnr", "{}");
    expect((await userDirOf(repo)).name).toBe("user");
    const content = await repo.getDirectoryHandle("content");
    expect((await userDirOf(content)).name).toBe("user");
    const other = new FakeDir("somewhere");
    expect(await userDirOf(other)).toBe(other);
  });

  it("says where scenarios are saved", () => {
    expect(storageLabel({ kind: "folder", name: "user" })).toBe(
      'Saving to content/user (folder "user")',
    );
    expect(storageLabel({ kind: "browser", canConnect: false })).toBe("Saving in this browser");
  });
});

describe("importing a .scnr (SCR-050)", () => {
  it("finds the scenario folder in a tree and renames the .scnr to its new folder", () => {
    const texts = new Map([
      ["office/office.scnr", "{}"],
      ["office/lib/people-bank.json", "{}"],
      ["other.json", "{}"],
    ]);
    const found = scenarioInTree(texts, new Map([["office/lib/assets/a.glb", new Uint8Array()]]));
    expect(found?.name).toBe("office");
    expect([...(found?.texts.keys() ?? [])]).toEqual(["office.scnr", "lib/people-bank.json"]);
    expect([...(found?.assets.keys() ?? [])]).toEqual(["lib/assets/a.glb"]);
    expect(scenarioInTree(texts, new Map(), "nope.scnr")).toBeUndefined();
    expect([...withPackageName(found?.texts ?? new Map(), "office-2").keys()]).toContain(
      "office-2.scnr",
    );
  });

  it("reads back a zip made by Export zip", async () => {
    const zip = makeZip([
      { path: "mine/mine.scnr", data: enc("{}") },
      { path: "mine/lib/a.glb", data: new Uint8Array([1, 2, 3]) },
    ]);
    const entries = await readZip(zip);
    expect(entries.map((e) => e.path)).toEqual(["mine/mine.scnr", "mine/lib/a.glb"]);
    expect(entries[1]?.data).toEqual(new Uint8Array([1, 2, 3]));
    await expect(readZip(enc("not a zip"))).rejects.toThrow(/not a zip/);
  });

  it("reads deflated zip entries", async () => {
    const raw = enc('{"hello":"world","hello2":"world","hello3":"world"}');
    const deflated = new Uint8Array(
      await new Response(
        new Blob([raw as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw")),
      ).arrayBuffer(),
    );
    // A stored zip, then the one entry switched to method 8 with the deflated bytes.
    const name = enc("a/a.scnr");
    const local = new Uint8Array(30 + name.length + deflated.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(8, 8, true);
    lv.setUint32(18, deflated.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(deflated, 30 + name.length);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(10, 8, true);
    cv.setUint32(20, deflated.length, true);
    cv.setUint32(24, raw.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, 0, true);
    central.set(name, 46);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, 1, true);
    ev.setUint16(10, 1, true);
    ev.setUint32(12, central.length, true);
    ev.setUint32(16, local.length, true);
    const zip = new Uint8Array([...local, ...central, ...end]);
    const [entry] = await readZip(zip);
    expect(new TextDecoder().decode(entry?.data)).toBe(new TextDecoder().decode(raw));
  });
});
