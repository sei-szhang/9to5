import { afterEach, describe, expect, it, vi } from "vitest";
import { withSongs, type ScenarioFolder } from "../../app/scenarios/bundled";
import { soundPlan } from "./plan";
import { fetchSong, isSongUrl, songSize, songSource } from "./songs";

const reply = (ok: boolean) => ({
  ok,
  arrayBuffer: () => Promise.resolve(new Uint8Array([1, 2, 3]).buffer),
});

afterEach(() => vi.unstubAllGlobals());

describe("the web version's songs (SCR-1280)", () => {
  it("tells a file beside the page from a data URL, and knows its size", () => {
    expect([isSongUrl("data:audio/mpeg;base64,AA=="), isSongUrl("./audio/a.mp3#12")]).toEqual([
      false,
      true,
    ]);
    expect(songSize("./audio/a.mp3#12")).toBe(12);
  });

  it("downloads once, and tries again after a failure", async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(reply(true));
    vi.stubGlobal("fetch", fetch);
    expect(await fetchSong("./audio/once.mp3#3")).toBeUndefined();
    expect(songSource("./audio/once.mp3#3")).toBe("./audio/once.mp3#3");
    expect(await fetchSong("./audio/once.mp3#3")).toEqual(new Uint8Array([1, 2, 3]));
    await fetchSong("./audio/once.mp3#3");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(songSource("./audio/once.mp3#3")).toMatch(/^blob:/);
  });

  it("plans a scenario's own song as a download", () => {
    const layout = { music: { default: "tune" } } as unknown as Parameters<typeof soundPlan>[0];
    const plan = soundPlan(layout, new Map(), undefined, new Map([["tune", "./audio/tune.mp3#3"]]));
    expect([plan.musicOf("f1"), plan.songOf("tune"), plan.songs]).toEqual([
      "tune",
      "./audio/tune.mp3#3",
      ["./audio/tune.mp3#3"],
    ]);
  });

  it("puts a folder's songs with its files, or fails", async () => {
    const folder: ScenarioFolder = {
      id: "preset/x",
      files: new Map(),
      assets: new Map(),
      songs: new Map([["lib/audio/x.mp3", "./audio/x.mp3#3"]]),
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply(false)));
    await expect(withSongs(folder)).rejects.toThrow("could not be downloaded");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply(true)));
    const full = await withSongs(folder);
    expect([full.songs, full.assets.get("lib/audio/x.mp3")?.length]).toEqual([undefined, 3]);
  });
});
