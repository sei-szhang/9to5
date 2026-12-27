/**
 * The sounds of a world, for Create from AI (SCR-820): the starter list an audio bank and sound
 * layout get, and the prompt for each file that any audio AI can follow. Music prompts draw on the
 * world (mood, story, floors); effect prompts only say what the sound is.
 */
import {
  AUDIO_FILE,
  audioFileProblem,
  dirOf,
  SOUND_CUES,
  type AudioClip,
  type SoundCue,
  type SoundLayout,
} from "../../workweek";

/** What the sounds are made from: the world's current texts by path. */
type Files = ReadonlyMap<string, string>;
type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.filter(isObject) : []);
const str = (v: unknown): string => (typeof v === "string" ? v : "");

function parse(text: string | undefined): Json | undefined {
  try {
    const doc = JSON.parse(text ?? "null") as unknown;
    return isObject(doc) ? doc : undefined;
  } catch {
    return undefined;
  }
}

/** The first document of a format among the files, with its path. */
function find(files: Files, format: string): { path: string; doc: Json } | undefined {
  for (const [path, text] of files) {
    const doc = parse(text);
    if (doc?.format === format) return { path, doc };
  }
  return undefined;
}

const BANK = "9to5-audio-bank";
const LAYOUT = "9to5-sound-layout";

interface Floor {
  readonly id: string;
  readonly name: string;
  readonly rooms: readonly string[];
}

interface Info {
  readonly buildingId: string;
  readonly name: string;
  readonly story: string;
  readonly floors: readonly Floor[];
}

const MAX_ROOMS = 6;
const MAX_STORY = 500;

function infoOf(files: Files): Info {
  const plan = find(files, "9to5-blueprint")?.doc;
  const worldFile = find(files, "9to5-world")?.doc;
  const scenarios = list(find(files, "9to5-scenarios")?.doc.scenarios);
  const intro = scenarios.map((v) => v.intro).find(isObject);
  const story = [str(worldFile?.description), str(intro?.background)].filter(Boolean).join(" ");
  return {
    buildingId: str(isObject(plan?.building) ? plan.building.id : "") || "fb-building",
    name: str(worldFile?.name) || "an office",
    story: story.replaceAll("{player}", "the player").slice(0, MAX_STORY),
    floors: list(plan?.floors).map((f) => ({
      id: str(f.id),
      name: str(f.label) || str(f.id),
      rooms: [...new Set(list(f.spaces).map((s) => str(s.description) || str(s.label)))]
        .filter(Boolean)
        .slice(0, MAX_ROOMS),
    })),
  };
}

/** What each cue sounds like, and how long it runs. */
const EFFECTS: Readonly<Record<SoundCue, { label: string; sound: string; seconds: string }>> = {
  door: { label: "Door opens", sound: "an office door opening softly", seconds: "0.4 to 0.8" },
  "door-locked": {
    label: "Locked door",
    sound: "a locked door handle rattling once with a small dull click",
    seconds: "0.4 to 0.8",
  },
  stairs: {
    label: "Stairs",
    sound: "a few quick light footfalls up an indoor stairway, over in a moment",
    seconds: "1 to 1.5",
  },
  elevator: {
    label: "Elevator",
    sound: "an elevator: doors close, a short smooth hum, then a gentle arrival ding",
    seconds: "2 to 3",
  },
  mail: { label: "New mail", sound: "a gentle new-mail chime", seconds: "0.4 to 0.8" },
  "task-done": {
    label: "Task done",
    sound: "a short satisfying two-note confirmation for a finished task",
    seconds: "0.4 to 1",
  },
  points: {
    label: "Points earned",
    sound: "a small bright sparkle for points earned",
    seconds: "0.3 to 0.7",
  },
  "minigame-win": {
    label: "Game won",
    sound: "a cheerful little success flourish for winning a minigame",
    seconds: "1 to 1.5",
  },
  "minigame-miss": {
    label: "Missed",
    sound: "a soft, kind descending tone for a missed attempt, never harsh",
    seconds: "0.5 to 1",
  },
  "meeting-start": {
    label: "Meeting soon",
    sound: "a polite two-tone reminder that a meeting is about to start",
    seconds: "1 to 1.5",
  },
};

/** What an event is called, where a clip's use is shown (SCR-2150). */
export const CUE_LABEL = Object.fromEntries(
  Object.entries(EFFECTS).map(([cue, e]) => [cue, e.label]),
) as Readonly<Record<SoundCue, string>>;

const VOICES = [
  ["hello-low", "Greeting, low voice", "in a relaxed low voice"],
  ["hello-mid", "Greeting, middle voice", "in a warm middle voice"],
  ["hello-high", "Greeting, high voice", "in a bright higher voice"],
] as const;

/** Cues that play often enough to deserve two takes. */
const VARIED: readonly SoundCue[] = ["door"];

const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const clip = (id: string, label: string, kind: AudioClip["kind"], mood?: string): AudioClip => ({
  id,
  label: label.slice(0, 80),
  kind,
  file: `audio/${id}.mp3`,
  ...(mood === undefined ? {} : { mood }),
});

type Layout = {
  -readonly [K in keyof SoundLayout]: SoundLayout[K];
};

/** Where a new audio bank goes. */
const BANK_PATH = "lib/audio-bank.json";
/** Where a new sound layout goes. */
const LAYOUT_PATH = "cfg/sounds.json";

/** The file a new clip gets, or undefined to leave the clip out. */
type Locate = (clip: AudioClip) => string | undefined;

/** Adds a clip and answers its id; undefined when it was left out. */
type Add = (clip: AudioClip) => string | undefined;

/** The bank's clips as they are, and a way to add one unless its id is there. */
function clipList(doc: Json | undefined, locate: Locate) {
  const clips = list(doc?.clips) as unknown as AudioClip[];
  const ids = new Set(clips.map((c) => c.id));
  return {
    clips,
    add: (c: AudioClip): string | undefined => {
      if (ids.has(c.id)) return c.id;
      const file = locate(c);
      if (file === undefined) return undefined;
      clips.push({ ...c, file });
      ids.add(c.id);
      return c.id;
    },
  };
}

const present = (ids: readonly (string | undefined)[]): string[] =>
  ids.filter((id): id is string => id !== undefined);

/** Music for every floor that has none yet. */
function musicFor(layout: Layout, info: Info, add: Add) {
  const floors = [...(layout.music?.floors ?? [])];
  for (const f of info.floors) {
    if (floors.some((x) => x.floorId === f.id)) continue;
    const id = add(clip(`music-${slug(f.id)}`, `Music: ${f.name}`, "music"));
    if (id !== undefined) floors.push({ floorId: f.id, clipId: id });
  }
  const fallback = layout.music?.default ?? floors[0]?.clipId;
  return { ...(fallback === undefined ? {} : { default: fallback }), floors };
}

/** A sound for every cue that has none yet. */
function effectsFor(layout: Layout, add: Add) {
  const effects = [...(layout.effects ?? [])];
  for (const cue of SOUND_CUES) {
    if (effects.some((e) => e.cue === cue)) continue;
    const takes = VARIED.includes(cue) ? [cue, `${cue}-2`] : [cue];
    const clipIds = present(takes.map((id) => add(clip(id, EFFECTS[cue].label, "effect"))));
    if (clipIds.length > 0) effects.push({ cue, clipIds });
  }
  return effects;
}

/**
 * The audio bank and sound layout with every sound the world can use: what is there stays, and
 * floors, cues and voices that have nothing yet get a clip to make. `locate` leaves out the clips
 * without a file. Returns the changed files, none when no clip was added.
 */
export function withSoundList(files: Files, locate: Locate = (c) => c.file): Map<string, string> {
  const info = infoOf(files);
  const bank = find(files, BANK);
  const found = find(files, LAYOUT);
  const { clips, add } = clipList(bank?.doc, locate);
  const had = clips.length;
  const layout = {
    format: LAYOUT,
    version: 1,
    simplename: "Sounds",
    id: "sounds",
    buildingId: info.buildingId,
    ...found?.doc,
  } as Layout;
  const music = musicFor(layout, info, add);
  if (music.floors.length > 0 || music.default !== undefined) layout.music = music;
  layout.effects = effectsFor(layout, add);
  if (layout.greetings === undefined) {
    const voices = present(VOICES.map(([id, label]) => add(clip(id, label, "voice"))));
    if (voices.length > 0) layout.greetings = { voices };
  }
  if (clips.length === had) return new Map();
  const pretty = (doc: object): string => JSON.stringify(doc, null, 2);
  return new Map([
    [
      bank?.path ?? BANK_PATH,
      pretty({
        format: BANK,
        version: 1,
        simplename: "Audio",
        id: "audio-bank",
        ...bank?.doc,
        clips,
      }),
    ],
    [found?.path ?? LAYOUT_PATH, pretty(layout)],
  ]);
}

const sentence = (text: string): string => {
  const t = text.trim();
  return t === "" || /[.!?]$/.test(t) ? t : `${t}.`;
};

const join = (...parts: string[]): string => parts.filter(Boolean).join(" ");

/** A music track's prompt: the world's mood and story, and the floors it plays on. */
function musicPrompt(c: AudioClip, layout: Json | undefined, info: Info): [string, string] {
  const uses = list(isObject(layout?.music) ? layout.music.floors : []);
  const floors = info.floors.filter((f) =>
    uses.some((u) => u.clipId === c.id && u.floorId === f.id),
  );
  const places = floors.map((f) =>
    sentence(`${f.name}${f.rooms.length > 0 ? `, with ${f.rooms.join(", ")}` : ""}`),
  );
  const overall = sentence(str(layout?.mood));
  return [
    "45 to 60 seconds, loops seamlessly",
    join(
      "Quiet instrumental background music for a video game, calm enough to read over. No vocals.",
      sentence(str(c.mood)),
      overall && `Overall mood: ${overall}`,
      `The game is ${sentence(info.name)}`,
      info.story && `Story: ${sentence(info.story)}`,
      places.length > 0 ? `This track plays on: ${places.join(" ")}` : "",
    ),
  ];
}

/** A greeting's prompt: a wordless interjection. */
function voicePrompt(c: AudioClip): [string, string] {
  const how = VOICES.find(([id]) => id === c.id)?.[2] ?? "in a natural voice";
  return [
    "0.3 to 0.8 seconds",
    join(
      `A friendly wordless greeting such as "hm!" or "hey", ${how}.`,
      "No words or sentences, no music.",
      sentence(str(c.mood)),
    ),
  ];
}

/** An effect's prompt: only what the sound is. */
function effectPrompt(c: AudioClip, layout: Json | undefined): [string, string] {
  const use = list(layout?.effects).find(
    (e) => Array.isArray(e.clipIds) && e.clipIds.includes(c.id),
  );
  const known = EFFECTS[str(use?.cue) as SoundCue] as (typeof EFFECTS)[SoundCue] | undefined;
  return [
    `${known?.seconds ?? "0.3 to 2"} seconds`,
    join(
      `Short, soft video game sound effect: ${sentence(known?.sound ?? c.label)}`,
      "No music, no voice.",
      sentence(str(c.mood)),
    ),
  ];
}

/** How long one clip should be, and its prompt. */
function promptOf(c: AudioClip, layout: Json | undefined, info: Info): [string, string] {
  if (c.kind === "music") return musicPrompt(c, layout, info);
  return c.kind === "voice" ? voicePrompt(c) : effectPrompt(c, layout);
}

/**
 * What each kind of file must be. The game ships as one HTML file that holds every sound, so the
 * bit rates and sizes are kept small.
 */
const SPECS = [
  "Technical requirements (the game ships as one file, so keep sizes small):",
  "- All files: MP3, 44.1 kHz, constant bit rate, no ID3 artwork, peaks below -1 dBFS. OGG, WAV and M4A work too, but WAV is many times larger.",
  "- Music: stereo, 96 kbps, about -20 LUFS, under 750 KB each. No fade-in, fade-out, final chord or silence at either end, so it loops without a seam.",
  "- Sound effects: mono, 96 kbps, about -16 LUFS, under 40 KB each. Start at once (under 20 ms of silence) and end with a very short fade, no long reverb tail.",
  "- Greetings: mono, 96 kbps, about -16 LUFS, under 15 KB each. Dry voice, no reverb or background noise.",
];

/**
 * The sounds listed for files that are there (`lib/audio/<clip id>.mp3`, `.ogg`, `.wav` or
 * `.m4a`), since a world cannot name a missing one (SCR-1790). Returns the changed files.
 */
export function withFoundSounds(
  files: Files,
  assets: ReadonlyMap<string, Uint8Array>,
): Map<string, string> {
  const dir = dirOf(find(files, BANK)?.path ?? BANK_PATH);
  return withSoundList(files, (c) =>
    ["mp3", "ogg", "wav", "m4a"]
      .map((ext) => c.file.replace(AUDIO_FILE, `.${ext}`))
      .find((file) => {
        const bytes = assets.get(`${dir}${file}`);
        return bytes !== undefined && audioFileProblem(file, bytes) === undefined;
      }),
  );
}

/**
 * The instructions for an audio AI: every file the world can use with its name, length and prompt.
 */
export function soundPrompts(world: Files): string {
  const files = new Map([...world, ...withSoundList(world)]);
  const info = infoOf(files);
  const bank = find(files, BANK)?.doc;
  const layout = find(files, LAYOUT)?.doc;
  const clips = list(bank?.clips) as unknown as AudioClip[];
  return [
    "Make the sound files of a video game about a work week in an office.",
    "Make one file per entry, in this order, and name each exactly as shown.",
    "Keep them gentle and at a similar loudness. If you cannot make one, skip it: the game stays silent there.",
    "",
    ...SPECS,
    "",
    ...clips.flatMap((c, i) => {
      const [seconds, prompt] = promptOf(c, layout, info);
      const name = c.file.slice(c.file.lastIndexOf("/") + 1);
      return [`${String(i + 1)}. ${name} (${seconds})`, `   ${prompt}`];
    }),
    "",
  ].join("\n");
}
