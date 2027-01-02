import { describe, expect, it } from "vitest";
import { worldClips } from "../worlds";
import { BUILT_IN, shelvesFrom, studioShelves, type StudioWorld } from "./studio-library";

const files = new Map<string, unknown>([
  [
    "lib/audio-bank.json",
    {
      format: "9to5-audio-bank",
      clips: [
        { id: "theme", label: "Theme", kind: "music", file: "audio/theme.mp3", credit: "Gemini" },
        { id: "creak", label: "Creak", kind: "effect", file: "audio/creak.mp3" },
      ],
    },
  ],
  ["cfg/sounds.json", { format: "9to5-sound-layout", music: { default: "theme" } }],
]);
const theme = new Uint8Array([1]);

const inPage: StudioWorld = {
  id: "preset/b",
  name: "Beta",
  folder: {
    id: "preset/b",
    shelf: "story",
    files,
    assets: new Map([["lib/audio/theme.mp3", theme]]),
  },
};
const hosted: StudioWorld = {
  id: "preset/h",
  name: "Alpha",
  folder: {
    id: "preset/h",
    shelf: "story",
    files: new Map(),
    assets: new Map(),
    catalog: {
      summary: {} as never,
      maxPp: {},
      sounds: worldClips(files).map((c) => ({ ...c, url: `./assets/${c.id}.mp3#1` })),
    },
  },
};
const tutorial: StudioWorld = {
  id: "preset/t",
  name: "Aardvark",
  folder: { ...inPage.folder, id: "preset/t", shelf: "tutorial" },
};
const silent: StudioWorld = {
  id: "preset/s",
  name: "Silent",
  folder: { id: "preset/s", files: new Map(), assets: new Map() },
};

const shelves = studioShelves([tutorial, inPage, silent, hosted], () => "./clip.mp3#1", [
  "perk-equip",
]);

describe("the Studio's list (SCR-2611)", () => {
  it("has a heading per world with sounds, test worlds last, then the built-in ones", () => {
    expect(shelves.map((s) => s.title)).toEqual([
      "Alpha",
      "Beta",
      "Aardvark",
      "Built-in music",
      "Built-in effects",
      "Built-in greetings",
      "Game sounds",
    ]);
  });

  it("credits each sound's world and says where the world plays it", () => {
    const [track] = shelves[1]?.tracks ?? [];
    expect(track).toMatchObject({ world: "Beta", credit: "Gemini", uses: ["Every floor"] });
    expect(shelves.at(-1)?.tracks.map((t) => [t.label, t.world])).toEqual([
      ["Perk equip", "Built in"],
    ]);
  });

  it("holds the bytes the page has, or the address in the hosted version", () => {
    expect(shelves[1]?.tracks.map((t) => t.sound)).toEqual([theme, undefined]);
    expect(shelves[0]?.tracks.map((t) => t.sound)).toEqual([
      "./assets/theme.mp3#1",
      "./assets/creak.mp3#1",
    ]);
  });

  it("can be cut down to one world or to the built-in sounds", () => {
    expect(shelvesFrom(shelves, "preset/b").map((s) => s.title)).toEqual(["Beta"]);
    expect(shelvesFrom(shelves, BUILT_IN).every((s) => s.worldId === undefined)).toBe(true);
    expect(shelvesFrom(shelves, "")).toHaveLength(shelves.length);
  });
});
