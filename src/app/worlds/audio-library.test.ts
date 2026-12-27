import { describe, expect, it } from "vitest";
import { libraryOf, neighbour, shownTracks } from "./audio-library";

const json = (format: string, rest: object): string => JSON.stringify({ format, ...rest });

const files = new Map([
  [
    "lib/audio-bank.json",
    json("9to5-audio-bank", {
      clips: [
        { id: "theme", label: "Theme", kind: "music", file: "audio/theme.mp3", credit: "Gemini" },
        { id: "sequel", label: "Sequel", kind: "music", file: "audio/sequel.mp3" },
        { id: "creak", label: "Creak", kind: "effect", file: "audio/creak.mp3" },
      ],
    }),
  ],
  [
    "cfg/sounds.json",
    json("9to5-sound-layout", {
      music: { default: "theme", floors: [{ floorId: "f1", clipId: "game-clock-in" }] },
      scenarios: { three: { music: { default: "sequel" } } },
      effects: [{ cue: "door", clipIds: ["creak"] }],
    }),
  ],
  ["cfg/blueprint.json", json("9to5-blueprint", { floors: [{ id: "f1", label: "Lobby" }] })],
  [
    "cfg/scenarios.json",
    json("9to5-scenarios", { scenarios: [{ id: "three", episode: "Ep. 3" }] }),
  ],
]);

const tracks = libraryOf({
  bankPath: "lib/audio-bank.json",
  files,
  assets: new Map([
    ["lib/audio/theme.mp3", new Uint8Array(1)],
    ["lib/audio/sequel.mp3", new Uint8Array(1)],
  ]),
  builtin: () => new Uint8Array(1),
  gameSounds: ["ui-key"],
});
const byKey = new Map(tracks.map((t) => [t.key, t]));

describe("the audio player's list (SCR-2150)", () => {
  it("puts the world's clips first and the game's own sounds last", () => {
    expect(tracks.slice(0, 3).map((t) => t.key)).toEqual([
      "world-music:theme",
      "world-music:sequel",
      "world-sounds:creak",
    ]);
    expect(tracks.at(-1)).toMatchObject({ key: "game:game-ui-key", label: "Ui key" });
  });

  it("says where the world plays each clip", () => {
    expect(byKey.get("world-music:theme")?.uses).toEqual(["Every floor"]);
    expect(byKey.get("world-music:sequel")?.uses).toEqual(["Ep. 3"]);
    expect(byKey.get("world-sounds:creak")?.uses).toEqual(["Door opens"]);
    expect(byKey.get("music:game-clock-in")?.uses).toEqual(["Lobby"]);
  });

  it("filters by kind and by what is searched", () => {
    expect(shownTracks(tracks, "all", "gemini desk").length).toBe(0);
    expect(shownTracks(tracks, "music", "ep. 3").map((t) => t.id)).toEqual(["sequel"]);
    expect(shownTracks(tracks, "voice", "").every((t) => t.kind === "voice")).toBe(true);
  });

  it("steps round the sounds that have a file", () => {
    const own = tracks.slice(0, 3);
    expect(neighbour(own, undefined, 1)?.id).toBe("theme");
    expect(neighbour(own, "world-music:sequel", 1)?.id).toBe("theme");
    expect(neighbour(own, "world-music:theme", -1)?.id).toBe("sequel");
    expect(neighbour(own, "world-music:theme", 1, 0.99)?.id).toBe("sequel");
    expect(neighbour([], undefined, 1)).toBeUndefined();
  });
});
