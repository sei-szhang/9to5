/**
 * What the audio player of the World Editor lists (SCR-2150): the world's clips, the built-in ones
 * and the game's own sounds, each with where the world plays it.
 */
import { BUILTIN_CLIPS, dirOf, type AudioClip, type ClipKind, type SoundCue } from "../../workweek";
import { CUE_LABEL } from "./sound-list";

/** A sound to hear: its bytes, or in the web build the URL of a built-in song (SCR-1280). */
export type Sound = Uint8Array | string;

/** The headings of the list, in order. */
export const SHELVES = [
  ["world-music", "World music"],
  ["world-sounds", "World sounds"],
  ["music", "Built-in music"],
  ["effects", "Built-in effects"],
  ["greetings", "Built-in greetings"],
  ["game", "Game sounds"],
] as const;
/** A heading of the list. */
export type Shelf = (typeof SHELVES)[number][0];

/** One sound of the list. */
export interface Track {
  /** Unique in the list; a world clip may share its id with a built-in one. */
  readonly key: string;
  readonly id: string;
  readonly label: string;
  readonly file: string;
  readonly kind: ClipKind;
  readonly shelf: Shelf;
  readonly credit?: string | undefined;
  /** Where the world plays it: floors, scenarios, events, voices. */
  readonly uses: readonly string[];
  /** Undefined when the file is missing. */
  readonly sound: Sound | undefined;
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.filter(isObject) : []);
const object = (v: unknown): Json => (isObject(v) ? v : {});
const str = (v: unknown): string => (typeof v === "string" ? v : "");

function parse(text: string | undefined): Json {
  try {
    return object(JSON.parse(text ?? "null"));
  } catch {
    return {};
  }
}

/** The clips of an audio bank's text; none when it does not parse. */
export function clipsOf(text: string | undefined): readonly AudioClip[] {
  return list(parse(text).clips).filter(
    (c) => typeof c.file === "string",
  ) as unknown as AudioClip[];
}

/** Id to name, for the floors, scenarios and people a layout names. */
function names(entries: Json[], name: (e: Json) => string): Map<string, string> {
  return new Map(entries.map((e) => [str(e.id), name(e) || str(e.id)]));
}

type Note = (clipId: unknown, use: string) => void;

/** The music of the layout, or of one scenario's part of it. */
function musicUses(music: Json, floors: Map<string, string>, of: string, note: Note): void {
  note(music.default, of === "" ? "Every floor" : of);
  for (const f of list(music.floors)) {
    const floor = floors.get(str(f.floorId)) ?? str(f.floorId);
    note(f.clipId, of === "" ? floor : `${of}, ${floor}`);
  }
}

/** Where the world plays each clip, by clip id. */
export function clipUses(files: ReadonlyMap<string, string>): Map<string, string[]> {
  const docs = [...files.values()].map(parse);
  const doc = (format: string): Json => docs.find((d) => d.format === format) ?? {};
  const layout = doc("9to5-sound-layout");
  const floors = names(list(doc("9to5-blueprint").floors), (f) => str(f.label));
  const scenarios = names(
    list(doc("9to5-scenarios").scenarios),
    (s) => str(s.episode) || str(s.title),
  );
  const people = names(list(doc("9to5-people-bank").people), (p) => str(object(p.person).name));
  const out = new Map<string, string[]>();
  const note: Note = (id, use) => {
    if (typeof id !== "string") return;
    const uses = out.get(id) ?? [];
    if (!uses.includes(use)) out.set(id, [...uses, use]);
  };
  musicUses(object(layout.music), floors, "", note);
  for (const [id, part] of Object.entries(object(layout.scenarios))) {
    musicUses(object(object(part).music), floors, scenarios.get(id) ?? id, note);
  }
  for (const e of list(layout.effects)) {
    const label = CUE_LABEL[str(e.cue) as SoundCue];
    for (const id of Array.isArray(e.clipIds) ? e.clipIds : []) note(id, label);
  }
  const greetings = object(layout.greetings);
  for (const id of Array.isArray(greetings.voices) ? greetings.voices : []) {
    note(id, "NPC greetings");
  }
  for (const p of list(greetings.people)) {
    note(p.clipId, people.get(str(p.personId)) ?? str(p.personId));
  }
  return out;
}

const BUILTIN_SHELF: Readonly<Record<ClipKind, Shelf>> = {
  music: "music",
  effect: "effects",
  voice: "greetings",
};

/** What the list is made from. */
export interface LibraryInput {
  readonly bankPath: string;
  readonly files: ReadonlyMap<string, string>;
  readonly assets: ReadonlyMap<string, Uint8Array>;
  /** The sound of a built-in clip or game sound, by id. */
  readonly builtin: (id: string) => Sound | undefined;
  /** The names of the game's own sounds (`ui-key`, `pickup`). */
  readonly gameSounds: readonly string[];
}

/** Every sound that can be heard here, in the order of {@link SHELVES}. */
export function libraryOf(from: LibraryInput): Track[] {
  const uses = clipUses(from.files);
  const track = (shelf: Shelf, c: AudioClip, sound: Sound | undefined): Track => ({
    key: `${shelf}:${c.id}`,
    id: c.id,
    label: c.label,
    file: c.file,
    kind: c.kind,
    shelf,
    credit: c.credit,
    uses: uses.get(c.id) ?? [],
    sound,
  });
  const own = clipsOf(from.files.get(from.bankPath)).map((c) =>
    track(
      c.kind === "music" ? "world-music" : "world-sounds",
      c,
      from.assets.get(`${dirOf(from.bankPath)}${c.file}`),
    ),
  );
  const builtin = BUILTIN_CLIPS.map((c) => track(BUILTIN_SHELF[c.kind], c, from.builtin(c.id)));
  const game = from.gameSounds.map((name) => {
    const id = `game-${name}`;
    const label = name.replace("-", " ").replace(/^./, (c) => c.toUpperCase());
    return track("game", { id, label, kind: "effect", file: `sfx-${name}.mp3` }, from.builtin(id));
  });
  const all = [...own, ...builtin, ...game];
  return SHELVES.flatMap(([shelf]) => all.filter((t) => t.shelf === shelf));
}

/** The kinds the list can be cut down to. */
export const KINDS = [
  ["all", "All"],
  ["music", "Music"],
  ["effect", "Effects"],
  ["voice", "Greetings"],
] as const;
/** A kind picked above the list. */
export type KindFilter = (typeof KINDS)[number][0];

/** The tracks of a kind whose title, maker, file or use holds the searched words. */
export function shownTracks(tracks: readonly Track[], kind: KindFilter, search: string): Track[] {
  const wanted = search.trim().toLowerCase();
  return tracks.filter(
    (t) =>
      (kind === "all" || t.kind === kind) &&
      [t.label, t.credit, t.id, t.file, ...t.uses].join(" ").toLowerCase().includes(wanted),
  );
}

/**
 * The track before or after `key` among those that have a file, going round. `random` (0 to 1)
 * picks any other one instead, for shuffle.
 */
export function neighbour(
  tracks: readonly Track[],
  key: string | undefined,
  step: 1 | -1,
  random?: number,
): Track | undefined {
  const there = tracks.filter((t) => t.sound !== undefined);
  const n = there.length;
  const at = there.findIndex((t) => t.key === key);
  if (at < 0) return there[step === 1 ? 0 : n - 1];
  const move = random === undefined || n < 2 ? step : 1 + Math.floor(random * (n - 1));
  return there[(at + move + n) % n];
}
