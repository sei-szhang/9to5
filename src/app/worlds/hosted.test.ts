import { afterEach, describe, expect, it, vi } from "vitest";
import { minifyJson } from "../../../tools/hosted-build.mjs";
import { bundledFolder, modelKeysOf, summarizeFolder } from "./bundled";
import { catalogEntry } from "./catalog-entry";

const ID = "preset/full-world-test";
const folder = bundledFolder(ID)!;
const texts = Object.fromEntries(
  [...folder.files].map(([name, doc]) => [name, JSON.stringify(doc)]),
);
const entry = catalogEntry(ID, "tutorial", texts, folder.bytes ?? 0);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("the hosted catalog (SCR-2550)", () => {
  it("shows the same row as the single file, before the world is downloaded", () => {
    expect(entry.summary).toEqual(summarizeFolder(folder));
    expect(entry.light).toContain("full-world-test.world");
    expect(Object.keys(entry.maxPp).length).toBeGreaterThan(0);
  });

  it("lists the world's sounds, for the Studio (SCR-2611)", () => {
    expect(entry.sounds.length).toBeGreaterThan(0);
    for (const clip of entry.sounds) expect(folder.assets.has(clip.path)).toBe(true);
  });

  it("minifies JSON and leaves other text alone", () => {
    expect(minifyJson('{\n  "a": [1, 2]\n}')).toBe('{"a":[1,2]}');
    expect(minifyJson("{broken")).toBe("{broken");
  });

  it("names the built-in models a world uses", () => {
    expect([...modelKeysOf(folder)].some((key) => key.startsWith("base-"))).toBe(true);
  });

  it("downloads a world once, when it is opened, and again after a failure", async () => {
    const light = Object.fromEntries(entry.light.map((name) => [name, texts[name]]));
    vi.doMock("virtual:shipped-worlds", () => ({
      default: [{ ...entry, id: ID, shelf: "tutorial", bytes: 5, light, pack: "./pack.json" }],
    }));
    const pack = JSON.stringify({
      files: texts,
      assets: { "lib/a.glb": "./a.glb" },
      songs: { "lib/audio/b.mp3": "./b.mp3#9" },
    });
    let down = true;
    const ask = vi.fn((url: string) =>
      Promise.resolve(
        down
          ? new Response("", { status: 404 })
          : new Response(url === "./pack.json" ? pack : new Uint8Array([7])),
      ),
    );
    vi.stubGlobal("fetch", ask);
    const hosted = await import("./shipped.web");
    const before = hosted.shippedFolders()[0]!;
    expect([...before.files.keys()].sort()).toEqual([...entry.light].sort());

    await expect(hosted.loadShipped(ID)).rejects.toThrow("Download failed");
    down = false;
    ask.mockClear();
    await Promise.all([hosted.loadShipped(ID), hosted.loadShipped(ID)]);
    await hosted.loadShipped("user/mine");
    expect(ask.mock.calls.map(([url]) => url)).toEqual(["./pack.json", "./a.glb"]);
    const after = hosted.shippedFolders()[0]!;
    expect(after.files.size).toBe(folder.files.size);
    expect(after.assets.get("lib/a.glb")).toEqual(new Uint8Array([7]));
    expect(after.songs?.get("lib/audio/b.mp3")).toBe("./b.mp3#9");
  });
});
