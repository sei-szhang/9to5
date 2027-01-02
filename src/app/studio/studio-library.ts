/**
 * What the Studio lists (SCR-2611): each world's own sounds, then the built-in ones and the game's
 * own. Listing loads no sound file: a track holds the file's bytes only where the page already has
 * them, and else its address.
 */
import { BUILTIN_CLIPS, type ClipKind } from "../../workweek";
import { gameSoundLabel, worldClips, type Sound, type Track, type WorldFolder } from "../worlds";

/** A world that may have sounds. */
export interface StudioWorld {
  readonly id: string;
  readonly name: string;
  readonly folder: WorldFolder;
}

/** One heading of the list: a world, or a kind of the game's own sounds. */
export interface StudioShelf {
  readonly id: string;
  readonly title: string;
  /** The world the sounds are from, for its link; absent for the game's own. */
  readonly worldId?: string;
  readonly tracks: readonly Track[];
}

/** The credit of a sound that belongs to no world. */
const GAME = "Built in";

const BUILTIN_SHELVES: readonly (readonly [ClipKind, string])[] = [
  ["music", "Built-in music"],
  ["effect", "Built-in effects"],
  ["voice", "Built-in greetings"],
];

/** A world's own sounds: from the hosted catalog, or from the files in the page. */
function worldShelf({ id, name, folder }: StudioWorld): StudioShelf {
  const known = folder.catalog?.sounds;
  const clips = known ?? worldClips(folder.files);
  const tracks = clips.map((c, i): Track => {
    const sound = known ? known[i]?.url : (folder.assets.get(c.path) ?? folder.songs?.get(c.path));
    return {
      key: `${id}:${c.id}`,
      id: c.id,
      label: c.label,
      file: c.path,
      kind: c.kind,
      shelf: c.kind === "music" ? "world-music" : "world-sounds",
      credit: c.credit,
      uses: c.uses,
      sound,
      world: name,
    };
  });
  return { id, title: name, worldId: id, tracks };
}

/** The clips and game sounds that every world can use. */
function gameShelves(
  builtin: (id: string) => Sound | undefined,
  gameSounds: readonly string[],
): StudioShelf[] {
  const clips = BUILTIN_SHELVES.map(([kind, title]) => ({
    id: `built-in-${kind}`,
    title,
    tracks: BUILTIN_CLIPS.filter((c) => c.kind === kind).map((c): Track => ({
      key: c.id,
      id: c.id,
      label: c.label,
      file: c.file,
      kind: c.kind,
      shelf: "music",
      credit: c.credit,
      uses: [],
      sound: builtin(c.id),
      world: GAME,
    })),
  }));
  const game = gameSounds.map((name): Track => {
    const id = `game-${name}`;
    return {
      key: id,
      id,
      label: gameSoundLabel(name),
      file: `sfx-${name}.mp3`,
      kind: "effect",
      shelf: "game",
      uses: [],
      sound: builtin(id),
      world: GAME,
    };
  });
  return [...clips, { id: "built-in-game", title: "Game sounds", tracks: game }];
}

/** Every heading with sounds: the worlds by name, test worlds last, then the built-in ones. */
export function studioShelves(
  worlds: readonly StudioWorld[],
  builtin: (id: string) => Sound | undefined,
  gameSounds: readonly string[],
): StudioShelf[] {
  const test = (w: StudioWorld): number => (w.folder.shelf === "tutorial" ? 1 : 0);
  const own = [...worlds]
    .sort((a, b) => test(a) - test(b) || a.name.localeCompare(b.name))
    .map(worldShelf);
  return [...own, ...gameShelves(builtin, gameSounds)].filter((s) => s.tracks.length > 0);
}

/** The picker's choice for everything that belongs to no world. */
export const BUILT_IN = "built-in";

/** The shelves of one world, of the built-in sounds, or ("") all of them. */
export function shelvesFrom(shelves: readonly StudioShelf[], from: string): StudioShelf[] {
  return shelves.filter(
    (s) => from === "" || (from === BUILT_IN ? s.worldId === undefined : s.worldId === from),
  );
}
