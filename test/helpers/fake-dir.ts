import type { DirEntry, FileEntry } from "../../src/app/scenarios/user-folder";

/** An in-memory folder with the parts of the File System Access API the game uses. */
export class FakeDir implements DirEntry {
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

export class FakeFile implements FileEntry {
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

export const enc = (t: string): Uint8Array => new TextEncoder().encode(t);
