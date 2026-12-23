import { beforeEach, describe, expect, it } from "vitest";
import { FakeDir, FakeFile } from "../../../test/helpers/fake-dir";
import { MemoryStorage } from "../../platform";
import { putBrowserFolder } from "./browser";
import { moveAllToFolder, moveToFolder } from "./move";
import { loadProgress, saveProgress } from "./progress";
import { saveFolder } from "./store";
import { disconnectUserFolder, useUserFolder } from "./user-folder";
import { listWorlds } from "./useWorlds";

const WORLD_FILE = JSON.stringify({ name: "Mine" });
const stored = { files: { "mine.world": WORLD_FILE }, assets: { "lib/assets/a.glb": btoa("abc") } };
const records = { version: 1 as const, ep: 7, best: {} };

async function setUp(): Promise<{ storage: MemoryStorage; root: FakeDir }> {
  const storage = new MemoryStorage();
  await listWorlds(storage);
  await putBrowserFolder(storage, "user/mine", stored);
  await saveProgress(storage, "user/mine", records);
  const root = new FakeDir("user");
  await useUserFolder(root, false);
  return { storage, root };
}

const userRows = async (storage: MemoryStorage) =>
  (await listWorlds(storage)).filter((r) => r.source === "user");

describe("moving a world from the browser to content/user", () => {
  beforeEach(async () => {
    await disconnectUserFolder();
  });

  it("moves the files and the records, and drops the browser copy", async () => {
    const { storage } = await setUp();
    expect(await moveToFolder(storage, "user/mine")).toEqual({ moved: true, id: "user/mine" });
    expect(await userRows(storage)).toMatchObject([{ id: "user/mine", location: "disk" }]);
    expect((await loadProgress(storage, "user/mine")).ep).toBe(7);
    expect(await storage.getImage("progress:user/mine")).toBeUndefined();
    await disconnectUserFolder();
    expect(await userRows(storage)).toEqual([]);
  });

  it("never writes into a folder that exists", async () => {
    const { storage, root } = await setUp();
    root.put("mine/mine.world", "theirs");
    const out = await moveToFolder(storage, "user/mine");
    expect(out).toEqual({ moved: true, id: "user/mine-2" });
    const theirs = await (await root.getDirectoryHandle("mine")).getFileHandle("mine.world");
    expect(await (await theirs.getFile()).text()).toBe("theirs");
    const moved = await root.getDirectoryHandle("mine-2");
    expect([...moved.children.keys()].sort()).toEqual([".progress.json", "lib", "mine-2.world"]);
    expect((await loadProgress(storage, "user/mine-2")).ep).toBe(7);
  });

  it("keeps the browser copy when a file does not read back", async () => {
    const { storage, root } = await setUp();
    const broken = new FakeFile("mine.world", new Uint8Array());
    broken.createWritable = () =>
      Promise.resolve({ write: () => Promise.resolve(), close: () => Promise.resolve() });
    const make = root.getDirectoryHandle.bind(root);
    root.getDirectoryHandle = async (name, o) => {
      const dir = await make(name, o);
      if (o?.create) dir.children.set("mine.world", broken);
      return dir;
    };
    expect(await moveAllToFolder(storage)).toMatch(/Moved 0 worlds.*stayed in the browser/);
    expect(root.children.size).toBe(0);
    expect((await loadProgress(storage, "user/mine")).ep).toBe(7);
    await disconnectUserFolder();
    expect(await userRows(storage)).toMatchObject([{ id: "user/mine", location: "browser" }]);
  });

  it("leaves a browser world in the browser when it is saved", async () => {
    const { storage, root } = await setUp();
    const where = await saveFolder(storage, "user/mine", new Map([["mine.world", WORLD_FILE]]));
    expect(where).toBe("browser");
    expect(root.children.size).toBe(0);
  });
});
